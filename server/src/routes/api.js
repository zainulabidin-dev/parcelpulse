import {Router} from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import QRCode from 'qrcode';
import {z} from 'zod';
import {db,id,audit,notify,persist,mode} from '../services/store.js';
import {auth,requirePerm,can,publicUser,SECRET} from '../middleware/auth.js';
import {calculatePrice} from '../services/pricing.js';
import {estimateEta,distanceKm} from '../services/eta.js';
import {transition,canTransition} from '../services/lifecycle.js';
import {computeInsights,riskAlerts} from '../services/insights.js';
import {STATUSES,TRANSITIONS,PERMISSIONS} from '../../../shared/constants/index.js';

const r=Router();
const branch=idv=>db.branches.find(b=>b.id===idv);
const shipmentByTracking=t=>db.shipments.find(s=>s.trackingId.toLowerCase()===String(t).toLowerCase());
function etaFor(s){return estimateEta({createdAt:s.createdAt,category:s.category,priority:s.priority,status:s.status,delayed:s.status==='delayed',distanceKm:distanceKm(branch(s.originBranchId),branch(s.destinationBranchId))})}
function publicShipment(s){
  const events=db.events.filter(e=>e.shipmentId===s.id).sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
  const pod=db.pods.find(p=>p.shipmentId===s.id);
  return {trackingId:s.trackingId,category:s.category,priority:s.priority,status:s.status,
    origin:branch(s.originBranchId)?.city,destination:branch(s.destinationBranchId)?.city,
    originBranch:branch(s.originBranchId)?.name,destinationBranch:branch(s.destinationBranchId)?.name,
    lastLocation:events.at(-1)?.location||branch(s.originBranchId)?.name,
    eta:etaFor(s),packages:s.packages.map(p=>({type:p.type,weight:p.weight,dimensions:`${p.length}x${p.width}x${p.height} cm`,handling:p.handling})),
    receiverFirstName:(s.receiver.name||'').split(' ')[0],createdAt:s.createdAt,promisedAt:s.promisedAt,demo:!!s.demo,
    timeline:events.map(e=>({status:e.toStatus,location:e.location,note:e.note,at:e.createdAt})),
    route:{origin:branch(s.originBranchId)&&{name:branch(s.originBranchId).name,lat:branch(s.originBranchId).lat,lng:branch(s.originBranchId).lng},
      destination:branch(s.destinationBranchId)&&{name:branch(s.destinationBranchId).name,lat:branch(s.destinationBranchId).lat,lng:branch(s.destinationBranchId).lng},
      note:'Planned route and last scanned hub. No live GPS is shown.'},
    pod:pod?{receiverName:pod.receiverName,deliveredAt:pod.deliveredAt,hasSignature:!!pod.signature,hasPhoto:!!pod.photo}:null};
}
function ownScope(req,rows){
  if(['customer','merchant'].includes(req.user.role))return rows.filter(s=>s.ownerId===req.user.id||s.merchantId===req.user.id);
  if(req.user.role==='rider'){const rider=db.riders.find(x=>x.userId===req.user.id);return rows.filter(s=>s.riderId===rider?.id)}
  if(req.user.role==='branch_manager'&&req.user.branchId)return rows.filter(s=>s.originBranchId===req.user.branchId||s.destinationBranchId===req.user.branchId);
  return rows;
}
function paginate(req,rows){
  const page=Math.max(1,+req.query.page||1),limit=Math.min(100,+req.query.limit||50);
  return {items:rows.slice((page-1)*limit,page*limit),total:rows.length,page,limit};
}
const csvEscape=v=>`"${String(v??'').replaceAll('"','""')}"`;
function sendCsv(res,name,headers,rows){
  res.setHeader('Content-Type','text/csv');res.setHeader('Content-Disposition',`attachment; filename="${name}"`);
  res.send([headers.join(','),...rows.map(row=>row.map(csvEscape).join(','))].join('\n'));
}

// ---------- public ----------
r.get('/health',(req,res)=>res.json({status:'ok',service:'ParcelPulse API',version:'1.0.0',mode:mode(),demo:mode()!=='mongodb',message:mode()==='mongodb'?'MongoDB connected':'In-memory seeded demo store (labelled demo, data may reset). Set MONGODB_URI for persistent MongoDB.'}));
r.get('/public/stats',(req,res)=>{
  const s=db.shipments;
  res.json({demo:mode()!=='mongodb',label:mode()==='mongodb'?'Live store data':'Demo store data (seeded, labelled)',totalShipments:s.length,delivered:s.filter(x=>x.status==='delivered').length,branches:db.branches.length,riders:db.riders.length,cities:db.branches.map(b=>b.city)});
});
r.get('/tracking/:trackingId',async(req,res)=>{
  const s=shipmentByTracking(req.params.trackingId);
  if(!s)return res.status(404).json({error:'Tracking ID not found. Check the ID and try again.'});
  const qr=await QRCode.toDataURL(`parcelpulse:${s.trackingId}`).catch(()=>null);
  res.json({...publicShipment(s),qr,barcode:s.trackingId});
});
r.get('/tracking/:trackingId/receipt',(req,res)=>{
  const s=shipmentByTracking(req.params.trackingId);
  if(!s)return res.status(404).json({error:'Tracking ID not found'});
  const p=publicShipment(s);
  res.setHeader('Content-Type','text/html');
  res.send(`<!doctype html><title>ParcelPulse Receipt ${p.trackingId}</title><body style="font-family:Arial;padding:32px"><h1>ParcelPulse Tracking Receipt</h1><p><b>Tracking:</b> ${p.trackingId}</p><p><b>Status:</b> ${p.status}</p><p><b>Route:</b> ${p.origin} to ${p.destination}</p><p><b>ETA:</b> ${new Date(p.eta.eta).toLocaleString()} (${p.eta.basis})</p><button onclick="print()">Print / Save PDF</button></body>`);
});
r.post('/pricing/quote',(req,res)=>{
  const schema=z.object({packages:z.array(z.object({weight:z.coerce.number().positive(),length:z.coerce.number().nonnegative().default(0),width:z.coerce.number().nonnegative().default(0),height:z.coerce.number().nonnegative().default(0)})).min(1),category:z.string().default('Standard'),priority:z.string().default('Normal'),zone:z.string().default('intercity'),codAmount:z.coerce.number().nonnegative().default(0),insurance:z.coerce.number().nonnegative().default(0)});
  const parsed=schema.safeParse(req.body);
  if(!parsed.success)return res.status(400).json({error:'Invalid pricing input',details:parsed.error.issues.map(i=>i.message)});
  res.json(calculatePrice({...parsed.data,rules:db.pricingRules.find(x=>x.active)||{}}));
});

// ---------- auth ----------
const loginAttempts=new Map();
r.post('/auth/register',async(req,res)=>{
  const {name,email,password,role='customer'}=req.body||{};
  if(!name||!email||!password||password.length<8)return res.status(400).json({error:'Name, email and password (8+ chars) required'});
  if(!['customer','merchant'].includes(role))return res.status(403).json({error:'Self-registration is for customer/merchant accounts only'});
  if(db.users.some(u=>u.email.toLowerCase()===email.toLowerCase()))return res.status(409).json({error:'Email already registered'});
  const user={id:id('u'),name,email,role,branchId:null,passwordHash:await bcrypt.hash(password,10),active:true,demo:false,createdAt:new Date().toISOString()};
  db.users.push(user);audit(email,'auth.register','user',role);persist();
  res.status(201).json({user:publicUser(user),message:'Registered. Please login.'});
});
r.post('/auth/login',async(req,res)=>{
  const {email,password}=req.body||{};
  const key=String(email||'').toLowerCase(),attempts=loginAttempts.get(key)||{count:0,until:0};
  if(attempts.until>Date.now())return res.status(429).json({error:'Too many attempts. Try again in a few minutes.'});
  const user=db.users.find(u=>u.email.toLowerCase()===key&&u.active);
  if(!user||!(await bcrypt.compare(password||'',user.passwordHash))){
    attempts.count++;if(attempts.count>=8){attempts.until=Date.now()+5*60e3;attempts.count=0}
    loginAttempts.set(key,attempts);
    return res.status(401).json({error:'Invalid email or password'});
  }
  loginAttempts.delete(key);
  const token=jwt.sign({sub:user.id,role:user.role},SECRET(),{expiresIn:'12h'});
  res.cookie('pp_token',token,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:12*3600e3});
  audit(user.email,'auth.login','user',user.role);
  res.json({user:publicUser(user)});
});
r.post('/auth/logout',(req,res)=>{res.clearCookie('pp_token');res.json({ok:true})});
r.get('/auth/me',auth,(req,res)=>res.json({user:publicUser(req.user),mode:mode(),demo:mode()!=='mongodb'}));
r.post('/auth/forgot-password',(req,res)=>{
  const user=db.users.find(u=>u.email.toLowerCase()===String(req.body?.email||'').toLowerCase());
  // No SMTP configured by default: return a demo reset token only for demo accounts, documented.
  if(user&&user.demo)return res.json({message:'Demo account: use this reset token (SMTP not configured).',resetToken:jwt.sign({sub:user.id,purpose:'reset'},SECRET(),{expiresIn:'30m'})});
  res.json({message:'If the account exists, reset instructions are sent when SMTP is configured.'});
});
r.post('/auth/reset-password',async(req,res)=>{
  try{
    const payload=jwt.verify(req.body?.token||'',SECRET());
    if(payload.purpose!=='reset')throw new Error('bad purpose');
    if(!req.body.password||req.body.password.length<8)return res.status(400).json({error:'Password must be 8+ chars'});
    const user=db.users.find(u=>u.id===payload.sub);
    user.passwordHash=await bcrypt.hash(req.body.password,10);persist();
    res.json({ok:true,message:'Password updated'});
  }catch{res.status(400).json({error:'Invalid or expired reset token'})}
});

// everything below requires login
r.use(auth);

// ---------- dashboard / analytics ----------
r.get('/dashboard',(req,res)=>{
  let rows=ownScope(req,db.shipments);
  if(req.query.branchId)rows=rows.filter(s=>s.originBranchId===req.query.branchId||s.destinationBranchId===req.query.branchId);
  if(req.query.status)rows=rows.filter(s=>s.status===req.query.status);
  const today=new Date().toDateString();
  const delivered=rows.filter(s=>s.status==='delivered');
  const revenue=db.invoices.reduce((a,i)=>a+i.amount,0);
  const byDay={};rows.forEach(s=>{const d=s.createdAt.slice(0,10);byDay[d]=(byDay[d]||0)+1});
  const byStatus={};rows.forEach(s=>byStatus[s.status]=(byStatus[s.status]||0)+1);
  res.json({demo:mode()!=='mongodb',kpis:{
    total:rows.length,today:rows.filter(s=>new Date(s.createdAt).toDateString()===today).length,
    inTransit:rows.filter(s=>s.status==='in_transit').length,outForDelivery:rows.filter(s=>s.status==='out_for_delivery').length,
    delivered:delivered.length,delayed:rows.filter(s=>s.status==='delayed').length,
    failed:rows.filter(s=>['delivery_failed','customer_unavailable','address_issue'].includes(s.status)).length,
    returned:rows.filter(s=>s.status==='returned_to_sender').length,
    successRate:Math.round(delivered.length/Math.max(1,delivered.length+rows.filter(s=>['delivery_failed','returned_to_sender'].includes(s.status)).length)*100),
    revenue,codPending:db.codTransactions.filter(c=>c.status!=='settled').reduce((a,c)=>a+c.amount,0)},
    charts:{byDay:Object.entries(byDay).sort().map(([date,count])=>({date,count})),byStatus:Object.entries(byStatus).map(([status,count])=>({status,count}))},
    recentActivity:db.events.slice(-12).reverse(),alerts:riskAlerts().slice(0,8),
    riderAvailability:db.riders.map(x=>({name:x.name,available:x.available,zone:x.zone,active:db.shipments.filter(s=>s.riderId===x.id&&!['delivered','cancelled'].includes(s.status)).length,capacity:x.capacity})),
    branchActivity:db.branches.map(b=>({branch:b.name,shipments:rows.filter(s=>s.originBranchId===b.id||s.destinationBranchId===b.id).length}))});
});
r.get('/analytics/insights',requirePerm('reports:read'),(req,res)=>res.json(computeInsights()));
r.get('/analytics/risk-alerts',(req,res)=>res.json({label:'Rule-based alerts',alerts:riskAlerts()}));
r.get('/reports/shipments.csv',requirePerm('reports:read'),(req,res)=>{
  let rows=ownScope(req,db.shipments);
  if(req.query.status)rows=rows.filter(s=>s.status===req.query.status);
  if(req.query.branchId)rows=rows.filter(s=>s.originBranchId===req.query.branchId||s.destinationBranchId===req.query.branchId);
  sendCsv(res,'parcelpulse-shipments.csv',['Tracking','Status','Category','Origin','Destination','COD','Price','Created'],rows.map(s=>[s.trackingId,s.status,s.category,branch(s.originBranchId)?.city,branch(s.destinationBranchId)?.city,s.codAmount,s.price.total,s.createdAt]));
});
r.get('/reports/summary',(req,res)=>res.json(computeInsights()));

// ---------- shipments ----------
r.get('/shipments',(req,res)=>{
  let rows=ownScope(req,[...db.shipments].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)));
  const q=(req.query.q||'').toLowerCase();
  if(q)rows=rows.filter(s=>(s.trackingId+s.receiver.name+s.sender.name+s.receiver.city).toLowerCase().includes(q));
  if(req.query.status)rows=rows.filter(s=>s.status===req.query.status);
  if(req.query.branchId)rows=rows.filter(s=>s.originBranchId===req.query.branchId||s.destinationBranchId===req.query.branchId);
  res.json(paginate(req,rows.map(s=>({...s,eta:etaFor(s)}))));
});
r.get('/shipments/:id',(req,res)=>{
  const s=db.shipments.find(x=>x.id===req.params.id||x.trackingId===req.params.id);
  if(!s)return res.status(404).json({error:'Shipment not found'});
  if(!ownScope(req,[s]).length&&!can(req.user,'shipments:read'))return res.status(403).json({error:'Not your shipment'});
  res.json({...s,eta:etaFor(s),timeline:db.events.filter(e=>e.shipmentId===s.id),pod:db.pods.find(p=>p.shipmentId===s.id)||null,allowedTransitions:TRANSITIONS[s.status]||[]});
});
const shipmentSchema=z.object({
  sender:z.object({name:z.string().min(2),phone:z.string().min(7),address:z.string().min(5),city:z.string().min(2)}),
  receiver:z.object({name:z.string().min(2),phone:z.string().min(7),address:z.string().min(5),city:z.string().min(2)}),
  originBranchId:z.string(),destinationBranchId:z.string(),category:z.string().default('Standard'),priority:z.string().default('Normal'),
  packages:z.array(z.object({type:z.string().default('Box'),weight:z.coerce.number().positive(),length:z.coerce.number().nonnegative().default(0),width:z.coerce.number().nonnegative().default(0),height:z.coerce.number().nonnegative().default(0),handling:z.string().default('Standard')})).min(1),
  codAmount:z.coerce.number().nonnegative().default(0),insurance:z.coerce.number().nonnegative().default(0),instructions:z.string().default(''),pickupDate:z.string().optional()
});
function createShipment(req,data){
  const origin=branch(data.originBranchId),dest=branch(data.destinationBranchId);
  if(!origin||!dest)throw Object.assign(new Error('Origin/destination branch not found'),{status:400});
  const zone=origin.city===dest.city?'local':'intercity';
  const price=calculatePrice({...data,zone,rules:db.pricingRules.find(x=>x.active)||{}});
  const trackingId=`PP${++db.counters.tracking}PK`;
  const s={id:id('sh'),trackingId,ownerId:req.user.id,merchantId:req.user.role==='merchant'?req.user.id:null,...data,
    packages:data.packages.map((p,i)=>({id:id('pkg'),...p,status:'created'})),
    status:'created',price,riderId:null,attempts:0,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),
    promisedAt:estimateEta({category:data.category,priority:data.priority,distanceKm:distanceKm(origin,dest)}).promisedAt,demo:mode()!=='mongodb'};
  db.shipments.unshift(s);
  db.events.push({id:id('ev'),shipmentId:s.id,trackingId,fromStatus:null,toStatus:'created',location:origin.name,note:'Shipment created',actor:req.user.name,createdAt:s.createdAt});
  const invoice={id:id('inv'),number:`INV-${2600+db.invoices.length+1}`,shipmentId:s.id,trackingId,customerId:req.user.id,amount:price.total,tax:price.tax,status:'unpaid',createdAt:s.createdAt,demo:s.demo};
  db.invoices.unshift(invoice);
  if(data.pickupDate)db.pickups.unshift({id:id('pk'),customerId:req.user.id,shipmentId:s.id,address:data.sender.address,date:data.pickupDate,slot:'10:00-12:00',status:'scheduled'});
  audit(req.user.email,'shipment.create',trackingId,`${origin.city} -> ${dest.city}`);
  notify(req.user.id,'Shipment created',`${trackingId} created. Invoice ${invoice.number} PKR ${price.total.toLocaleString()}.`);
  persist();
  return {...s,invoice,eta:etaFor(s)};
}
r.post('/shipments',(req,res)=>{
  if(!can(req.user,'shipments:write')&&!can(req.user,'shipments:own'))return res.status(403).json({error:'Permission denied'});
  const parsed=shipmentSchema.safeParse(req.body);
  if(!parsed.success)return res.status(400).json({error:'Invalid shipment',details:parsed.error.issues.map(i=>`${i.path.join('.')}: ${i.message}`)});
  try{res.status(201).json(createShipment(req,parsed.data))}catch(e){res.status(e.status||500).json({error:e.message})}
});
r.patch('/shipments/:id',(req,res)=>{
  const s=db.shipments.find(x=>x.id===req.params.id);
  if(!s)return res.status(404).json({error:'Shipment not found'});
  if(s.status==='delivered')return res.status(422).json({error:'Delivered shipments cannot be edited'});
  if(!can(req.user,'shipments:write')&&s.ownerId!==req.user.id)return res.status(403).json({error:'Permission denied'});
  for(const k of ['instructions','priority','category'])if(req.body[k]!==undefined)s[k]=req.body[k];
  if(req.body.receiver)s.receiver={...s.receiver,...req.body.receiver};
  s.updatedAt=new Date().toISOString();audit(req.user.email,'shipment.edit',s.trackingId,'');persist();res.json(s);
});
r.post('/shipments/:id/status',requirePerm('shipments:status'),(req,res)=>{
  const s=db.shipments.find(x=>x.id===req.params.id||x.trackingId===req.params.id);
  if(!s)return res.status(404).json({error:'Shipment not found'});
  if(!STATUSES.includes(req.body.status))return res.status(400).json({error:'Unknown status'});
  if(req.user.role==='rider'){const rider=db.riders.find(x=>x.userId===req.user.id);if(s.riderId!==rider?.id)return res.status(403).json({error:'Shipment not assigned to you'})}
  try{
    if(['delivery_failed','customer_unavailable','address_issue'].includes(req.body.status))s.attempts=(s.attempts||0)+1;
    const event=transition(s,req.body.status,{actor:req.user.name,location:req.body.location||'',note:req.body.note||''});
    res.json({shipment:s,event});
  }catch(e){res.status(e.status||500).json({error:e.message,allowed:TRANSITIONS[s.status]||[]})}
});
r.post('/shipments/:id/cancel',(req,res)=>{
  const s=db.shipments.find(x=>x.id===req.params.id);
  if(!s)return res.status(404).json({error:'Shipment not found'});
  if(!can(req.user,'shipments:write')&&s.ownerId!==req.user.id)return res.status(403).json({error:'Permission denied'});
  try{transition(s,'cancelled',{actor:req.user.name,note:req.body.reason||'Cancelled by user'});res.json(s)}catch(e){res.status(422).json({error:e.message})}
});
r.post('/shipments/:id/assign-rider',requirePerm('dispatch:write'),(req,res)=>{
  const s=db.shipments.find(x=>x.id===req.params.id),rider=db.riders.find(x=>x.id===req.body.riderId);
  if(!s||!rider)return res.status(404).json({error:'Shipment or rider not found'});
  if(!rider.available)return res.status(422).json({error:'Rider is unavailable'});
  const load=db.shipments.filter(x=>x.riderId===rider.id&&!['delivered','cancelled'].includes(x.status)).length;
  if(load>=rider.capacity)return res.status(422).json({error:'Rider at capacity'});
  s.riderId=rider.id;s.updatedAt=new Date().toISOString();
  db.deliveryTasks.unshift({id:id('task'),shipmentId:s.id,trackingId:s.trackingId,riderId:rider.id,status:'assigned',createdAt:s.updatedAt});
  audit(req.user.email,'dispatch.assign',s.trackingId,rider.name);notify(rider.userId,'New delivery assigned',s.trackingId);persist();
  res.json({shipment:s,rider,load:load+1});
});
r.get('/shipments/:id/label',async(req,res)=>{
  const s=db.shipments.find(x=>x.id===req.params.id||x.trackingId===req.params.id);
  if(!s)return res.status(404).json({error:'Shipment not found'});
  const qr=await QRCode.toDataURL(`parcelpulse:${s.trackingId}`).catch(()=>null);
  res.json({trackingId:s.trackingId,barcode:s.trackingId,qr,from:s.sender,to:s.receiver,category:s.category,weight:s.price.billableWeight,codAmount:s.codAmount});
});

// ---------- dispatch / riders / branches / warehouse ----------
r.get('/dispatch/queue',requirePerm('dispatch:write'),(req,res)=>{
  const queue=db.shipments.filter(s=>['arrived_destination_hub','arrived_origin_hub','picked_up','created'].includes(s.status));
  const riders=db.riders.map(rider=>({...rider,load:db.shipments.filter(s=>s.riderId===rider.id&&!['delivered','cancelled'].includes(s.status)).length,
    score:(rider.available?50:0)-db.shipments.filter(s=>s.riderId===rider.id&&!['delivered','cancelled'].includes(s.status)).length*4+(rider.rating||4)*5}));
  res.json({label:'Heuristic dispatch suggestion (availability, workload, rating). Manual override always available.',queue,riders:riders.sort((a,b)=>b.score-a.score)});
});
r.post('/dispatch/route-plan',requirePerm('dispatch:write'),(req,res)=>{
  const rider=db.riders.find(x=>x.id===req.body.riderId);
  if(!rider)return res.status(404).json({error:'Rider not found'});
  const stops=db.shipments.filter(s=>s.riderId===rider.id&&s.status==='out_for_delivery')
    .sort((a,b)=>({Urgent:0,High:1,Normal:2}[a.priority]-{Urgent:0,High:1,Normal:2}[b.priority]));
  const plan={id:id('route'),riderId:rider.id,stops:stops.map((s,i)=>({sequence:i+1,trackingId:s.trackingId,city:s.receiver.city,priority:s.priority})),method:'Heuristic: priority then assignment order. No external routing provider configured.',createdAt:new Date().toISOString()};
  db.routePlans.unshift(plan);persist();res.json(plan);
});
r.get('/riders',(req,res)=>res.json(db.riders.map(rider=>{
  const mine=db.shipments.filter(s=>s.riderId===rider.id);
  return {...rider,assigned:mine.length,delivered:mine.filter(s=>s.status==='delivered').length,failed:mine.filter(s=>s.status==='delivery_failed').length,
    active:mine.filter(s=>!['delivered','cancelled'].includes(s.status)).length,
    codCollected:db.codTransactions.filter(c=>c.riderId===rider.id).reduce((a,c)=>a+c.amount,0),
    successRate:mine.length?Math.round(mine.filter(s=>s.status==='delivered').length/mine.length*100):0};
})));
r.post('/riders',requirePerm('riders:write'),(req,res)=>{
  const {name,branchId,phone,vehicle,capacity=20,zone=''}=req.body||{};
  if(!name||!branch(branchId))return res.status(400).json({error:'Name and valid branch required'});
  const rider={id:id('rd'),name,branchId,phone:phone||'',vehicle:vehicle||'',capacity:+capacity,available:true,zone,rating:0,demo:false};
  db.riders.push(rider);audit(req.user.email,'rider.create',rider.id,name);persist();res.status(201).json(rider);
});
r.patch('/riders/:id',(req,res)=>{
  const rider=db.riders.find(x=>x.id===req.params.id);
  if(!rider)return res.status(404).json({error:'Rider not found'});
  if(!can(req.user,'riders:write')&&rider.userId!==req.user.id)return res.status(403).json({error:'Permission denied'});
  for(const k of ['available','vehicle','phone','zone','capacity'])if(req.body[k]!==undefined)rider[k]=req.body[k];
  persist();res.json(rider);
});
r.get('/branches',(req,res)=>res.json(db.branches.map(b=>({...b,shipments:db.shipments.filter(s=>s.originBranchId===b.id||s.destinationBranchId===b.id).length,staff:db.users.filter(u=>u.branchId===b.id).length,riders:db.riders.filter(x=>x.branchId===b.id).length}))));
r.post('/branches',requirePerm('branches:write'),(req,res)=>{
  const {name,city,address,code}=req.body||{};
  if(!name||!city||!code)return res.status(400).json({error:'Name, city and code required'});
  if(db.branches.some(b=>b.code===code))return res.status(409).json({error:'Branch code already exists'});
  const b={id:id('br'),code,name,city,address:address||'',lat:30.3753,lng:69.3451,manager:'',phone:'',hours:'08:00-20:00',active:true,demo:false};
  db.branches.push(b);db.hubs.push({id:id('hub'),name:name+' Sorting Hub',branchId:b.id,code:code+'-H',capacity:2000,active:true});
  audit(req.user.email,'branch.create',code,name);persist();res.status(201).json(b);
});
r.get('/hubs',(req,res)=>res.json(db.hubs.map(h=>({...h,branch:branch(h.branchId)?.name,incoming:db.shipments.filter(s=>s.destinationBranchId===h.branchId&&s.status==='in_transit').length,outgoing:db.shipments.filter(s=>s.originBranchId===h.branchId&&['arrived_origin_hub','departed_origin_hub'].includes(s.status)).length}))));
r.get('/warehouses',(req,res)=>res.json({warehouses:db.warehouses,scans:db.scans.slice(0,50),transfers:db.transfers,manifests:db.manifests}));
r.post('/scanning/scan',requirePerm('shipments:status'),(req,res)=>{
  const {trackingId,scanType,location,method='manual-entry'}=req.body||{};
  const s=shipmentByTracking(trackingId||'');
  if(!s)return res.status(404).json({error:'Tracking ID not found'});
  if(db.scans.some(x=>x.trackingId===s.trackingId&&x.scanType===scanType&&Date.now()-new Date(x.createdAt)<60e3))
    return res.status(409).json({error:'Duplicate scan within 60 seconds blocked'});
  const scan={id:id('scan'),shipmentId:s.id,trackingId:s.trackingId,scanType,location:location||branch(req.user.branchId)?.name||'ParcelPulse hub',method,actor:req.user.name,createdAt:new Date().toISOString()};
  db.scans.unshift(scan);
  let event=null;
  if(STATUSES.includes(scanType)&&canTransition(s.status,scanType))event=transition(s,scanType,{actor:req.user.name,location:scan.location,note:`Scan (${method})`});
  audit(req.user.email,'parcel.scan',s.trackingId,scanType);persist();
  res.status(201).json({scan,shipment:s,event,statusChanged:!!event});
});
r.post('/transfers',requirePerm('dispatch:write'),(req,res)=>{
  const {fromBranchId,toBranchId,shipmentIds=[]}=req.body||{};
  if(!branch(fromBranchId)||!branch(toBranchId)||!shipmentIds.length)return res.status(400).json({error:'From/to branch and shipments required'});
  const transfer={id:id('tr'),fromBranchId,toBranchId,shipmentIds,status:'in_transit',createdAt:new Date().toISOString()};
  db.transfers.unshift(transfer);
  const manifest={id:id('mf'),code:`MAN-${branch(fromBranchId).code}-${2600+db.manifests.length+1}`,branchId:fromBranchId,shipmentIds,status:'dispatched',createdAt:transfer.createdAt};
  db.manifests.unshift(manifest);audit(req.user.email,'transfer.create',manifest.code,`${shipmentIds.length} shipments`);persist();
  res.status(201).json({transfer,manifest});
});

// ---------- POD / COD ----------
r.post('/pod',requirePerm('pod:write'),(req,res)=>{
  const s=db.shipments.find(x=>x.id===req.body.shipmentId||x.trackingId===req.body.trackingId);
  if(!s)return res.status(404).json({error:'Shipment not found'});
  if(db.settings.podRequired&&!req.body.receiverName)return res.status(400).json({error:'Receiver name required for POD'});
  if(req.body.photo&&String(req.body.photo).length>2_500_000)return res.status(413).json({error:'Photo too large (max ~1.8MB)'});
  const pod={id:id('pod'),shipmentId:s.id,trackingId:s.trackingId,receiverName:req.body.receiverName,signature:req.body.signature||null,photo:req.body.photo||null,notes:req.body.notes||'',riderId:s.riderId,deliveredAt:new Date().toISOString()};
  db.pods.unshift(pod);
  if(s.status==='out_for_delivery')transition(s,'delivered',{actor:req.user.name,note:`POD: ${pod.receiverName}`});
  let cod=null;
  if(s.codAmount&&req.body.codCollected){
    if(db.codTransactions.some(c=>c.shipmentId===s.id))return res.status(409).json({error:'COD already collected for this shipment (duplicate prevented)',pod});
    cod={id:id('cod'),shipmentId:s.id,trackingId:s.trackingId,merchantId:s.merchantId||'u_merchant',riderId:s.riderId,amount:s.codAmount,status:'collected',collectedAt:pod.deliveredAt};
    db.codTransactions.unshift(cod);
  }
  audit(req.user.email,'pod.submit',s.trackingId,pod.receiverName);persist();
  res.status(201).json({pod,shipment:s,cod});
});
r.get('/finance/overview',requirePerm('finance:read'),(req,res)=>{
  res.json({invoices:db.invoices,payments:db.payments,cod:db.codTransactions,settlements:db.settlements,refunds:db.refunds,
    totals:{revenue:db.invoices.reduce((a,i)=>a+i.amount,0),paid:db.payments.reduce((a,p)=>a+p.amount,0),
      codCollected:db.codTransactions.reduce((a,c)=>a+c.amount,0),codPending:db.codTransactions.filter(c=>c.status!=='settled').reduce((a,c)=>a+c.amount,0),
      refunds:db.refunds.reduce((a,x)=>a+x.amount,0)}});
});
r.post('/finance/cod/:id/reconcile',requirePerm('finance:read'),(req,res)=>{
  const cod=db.codTransactions.find(c=>c.id===req.params.id);
  if(!cod)return res.status(404).json({error:'COD transaction not found'});
  if(cod.status!=='collected')return res.status(422).json({error:`Cannot reconcile from status ${cod.status}`});
  cod.status='reconciled';audit(req.user.email,'cod.reconcile',cod.trackingId,String(cod.amount));persist();res.json(cod);
});
r.post('/finance/settlements',requirePerm('finance:read'),(req,res)=>{
  const merchantId=req.body.merchantId||'u_merchant';
  const rows=db.codTransactions.filter(c=>c.merchantId===merchantId&&c.status==='reconciled');
  if(!rows.length)return res.status(422).json({error:'No reconciled COD available for settlement'});
  const settlement={id:id('st'),merchantId,amount:rows.reduce((a,c)=>a+c.amount,0),codIds:rows.map(c=>c.id),status:'completed',createdAt:new Date().toISOString()};
  rows.forEach(c=>c.status='settled');db.settlements.unshift(settlement);
  audit(req.user.email,'cod.settlement',settlement.id,String(settlement.amount));notify(merchantId,'COD settlement completed',`PKR ${settlement.amount.toLocaleString()} settled.`);persist();
  res.status(201).json(settlement);
});
r.post('/finance/invoices/:id/pay',(req,res)=>{
  const inv=db.invoices.find(i=>i.id===req.params.id);
  if(!inv)return res.status(404).json({error:'Invoice not found'});
  if(inv.status==='paid')return res.status(409).json({error:'Invoice already paid (duplicate prevented)'});
  if(!can(req.user,'finance:read')&&inv.customerId!==req.user.id)return res.status(403).json({error:'Permission denied'});
  inv.status='paid';
  const payment={id:id('pay'),invoiceId:inv.id,amount:inv.amount,method:req.body.method||'manual-record',status:'completed',createdAt:new Date().toISOString()};
  db.payments.unshift(payment);audit(req.user.email,'invoice.pay',inv.number,String(inv.amount));persist();
  res.json({invoice:inv,payment});
});
r.post('/finance/refunds',requirePerm('finance:read'),(req,res)=>{
  const s=db.shipments.find(x=>x.trackingId===req.body.trackingId);
  if(!s)return res.status(404).json({error:'Shipment not found'});
  const refund={id:id('rf'),shipmentId:s.id,trackingId:s.trackingId,amount:+req.body.amount||s.price.total,status:'approved',reason:req.body.reason||'',createdAt:new Date().toISOString()};
  db.refunds.unshift(refund);audit(req.user.email,'refund.create',s.trackingId,String(refund.amount));persist();res.status(201).json(refund);
});

// ---------- portals: customer / merchant ----------
r.get('/portal/me',(req,res)=>{
  const mine=db.shipments.filter(s=>s.ownerId===req.user.id||s.merchantId===req.user.id);
  res.json({user:publicUser(req.user),shipments:mine,addresses:db.addresses.filter(a=>a.userId===req.user.id),
    pickups:db.pickups.filter(p=>p.customerId===req.user.id),invoices:db.invoices.filter(i=>i.customerId===req.user.id),
    tickets:db.tickets.filter(t=>t.customerId===req.user.id),
    codBalance:db.codTransactions.filter(c=>c.merchantId===req.user.id&&c.status!=='settled').reduce((a,c)=>a+c.amount,0),
    settlements:db.settlements.filter(s=>s.merchantId===req.user.id),
    stats:{total:mine.length,active:mine.filter(s=>!['delivered','cancelled'].includes(s.status)).length,delivered:mine.filter(s=>s.status==='delivered').length}});
});
r.post('/addresses',(req,res)=>{
  const {label,address,city,phone}=req.body||{};
  if(!address||!city)return res.status(400).json({error:'Address and city required'});
  const row={id:id('ad'),userId:req.user.id,label:label||'Address',address,city,phone:phone||''};
  db.addresses.push(row);persist();res.status(201).json(row);
});
r.post('/pickups',(req,res)=>{
  const {address,date,slot}=req.body||{};
  if(!address||!date)return res.status(400).json({error:'Address and date required'});
  const row={id:id('pk'),customerId:req.user.id,address,date,slot:slot||'10:00-12:00',status:'scheduled'};
  db.pickups.unshift(row);notify('u_ops','Pickup requested',`${req.user.name} - ${date}`);persist();res.status(201).json(row);
});
r.post('/shipments/:id/reschedule',(req,res)=>{
  const s=db.shipments.find(x=>x.id===req.params.id);
  if(!s)return res.status(404).json({error:'Shipment not found'});
  if(!['out_for_delivery','delivery_failed','customer_unavailable','arrived_destination_hub'].includes(s.status))
    return res.status(422).json({error:'Shipment is not eligible for rescheduling in its current status'});
  s.reschedule={date:req.body.date,slot:req.body.slot,reason:req.body.reason||'',at:new Date().toISOString()};
  audit(req.user.email,'shipment.reschedule',s.trackingId,`${req.body.date} ${req.body.slot||''}`);
  const rider=db.riders.find(x=>x.id===s.riderId);notify(rider?.userId,'Delivery rescheduled',s.trackingId);persist();
  res.json(s);
});
r.post('/shipments/:id/return',(req,res)=>{
  const s=db.shipments.find(x=>x.id===req.params.id);
  if(!s)return res.status(404).json({error:'Shipment not found'});
  try{transition(s,'returned_to_sender',{actor:req.user.name,note:req.body.reason||'Return to origin requested'});res.json(s)}
  catch(e){res.status(422).json({error:e.message,allowed:TRANSITIONS[s.status]||[]})}
});
r.post('/shipments/:id/rate',(req,res)=>{
  const s=db.shipments.find(x=>x.id===req.params.id);
  if(!s||s.status!=='delivered')return res.status(422).json({error:'Only delivered shipments can be rated'});
  s.rating=Math.min(5,Math.max(1,+req.body.rating||5));s.ratingComment=req.body.comment||'';persist();res.json(s);
});

// bulk CSV import (merchant)
r.get('/bulk/template.csv',(req,res)=>sendCsv(res,'parcelpulse-bulk-template.csv',
  ['receiverName','receiverPhone','receiverAddress','receiverCity','originBranchId','destinationBranchId','category','priority','weight','length','width','height','codAmount'],
  [['Demo Receiver','+92-300-0000000','Demo address','Karachi','br_lhr','br_khi','Standard','Normal','1.5','30','22','14','0']]));
r.post('/bulk/import',(req,res)=>{
  if(!can(req.user,'shipments:write')&&req.user.role!=='merchant')return res.status(403).json({error:'Permission denied'});
  const csv=String(req.body.csv||'');
  const lines=csv.trim().split(/\r?\n/).filter(Boolean);
  if(lines.length<2)return res.status(400).json({error:'CSV with header and at least one row required'});
  const parseLine=line=>{const out=[];let cur='',quoted=false;for(const ch of line){if(ch==='"')quoted=!quoted;else if(ch===','&&!quoted){out.push(cur.trim());cur=''}else cur+=ch}out.push(cur.trim());return out};
  const headers=parseLine(lines[0]);
  const created=[],errors=[];
  lines.slice(1).forEach((line,i)=>{
    const values=parseLine(line),row=Object.fromEntries(headers.map((h,k)=>[h,values[k]||'']));
    const data={sender:{name:req.user.name,phone:'+92-300-0000000',address:'Merchant address on file',city:branch(row.originBranchId)?.city||'Lahore'},
      receiver:{name:row.receiverName,phone:row.receiverPhone,address:row.receiverAddress,city:row.receiverCity},
      originBranchId:row.originBranchId,destinationBranchId:row.destinationBranchId,category:row.category||'Standard',priority:row.priority||'Normal',
      packages:[{type:'Box',weight:+row.weight,length:+row.length||0,width:+row.width||0,height:+row.height||0,handling:'Standard'}],codAmount:+row.codAmount||0,instructions:''};
    const parsed=shipmentSchema.safeParse(data);
    if(!parsed.success){errors.push({row:i+2,error:parsed.error.issues.map(x=>`${x.path.join('.')}: ${x.message}`).join('; ')});return}
    try{const s=createShipment(req,parsed.data);created.push({row:i+2,trackingId:s.trackingId})}catch(e){errors.push({row:i+2,error:e.message})}
  });
  audit(req.user.email,'bulk.import','shipments',`${created.length} created, ${errors.length} rejected`);
  res.json({batchId:id('batch'),created,errors});
});

// ---------- support / exceptions / notifications ----------
r.get('/tickets',(req,res)=>{
  let rows=db.tickets;
  if(['customer','merchant'].includes(req.user.role))rows=rows.filter(t=>t.customerId===req.user.id);
  res.json(rows);
});
r.post('/tickets',(req,res)=>{
  const {subject,category='General',priority='Normal',trackingId='',message}=req.body||{};
  if(!subject||!message)return res.status(400).json({error:'Subject and message required'});
  const ticket={id:id('tk'),customerId:req.user.id,trackingId,category,priority,status:'open',subject,assignedTo:null,
    messages:[{from:req.user.role,text:message,at:new Date().toISOString()}],createdAt:new Date().toISOString()};
  db.tickets.unshift(ticket);notify('u_support','New support ticket',subject);persist();res.status(201).json(ticket);
});
r.post('/tickets/:id/reply',(req,res)=>{
  const t=db.tickets.find(x=>x.id===req.params.id);
  if(!t)return res.status(404).json({error:'Ticket not found'});
  t.messages.push({from:req.user.role,text:req.body.text||'',at:new Date().toISOString()});
  if(req.body.status)t.status=req.body.status;
  if(can(req.user,'support:write'))t.assignedTo=req.user.id;
  persist();res.json(t);
});
r.get('/exceptions',(req,res)=>res.json(db.exceptions));
r.post('/exceptions/:id/resolve',requirePerm('exceptions:write'),(req,res)=>{
  const e=db.exceptions.find(x=>x.id===req.params.id);
  if(!e)return res.status(404).json({error:'Exception not found'});
  e.status=req.body.status||'resolved';
  e.notes.push({text:req.body.note||'Resolved',at:new Date().toISOString(),by:req.user.name});
  audit(req.user.email,'exception.'+e.status,e.trackingId,req.body.note||'');persist();res.json(e);
});
r.get('/notifications',(req,res)=>res.json(db.notifications.filter(n=>n.userId===req.user.id)));
r.post('/notifications/read-all',(req,res)=>{db.notifications.forEach(n=>{if(n.userId===req.user.id)n.read=true});persist();res.json({ok:true})});

// ---------- admin: users, roles, settings, integrations, audit ----------
r.get('/users',requirePerm('users:read'),(req,res)=>res.json(db.users.map(publicUser)));
r.post('/users',requirePerm('users:write'),async(req,res)=>{
  const {name,email,password,role,branchId}=req.body||{};
  if(!name||!email||!password||!role)return res.status(400).json({error:'Name, email, password, role required'});
  if(db.users.some(u=>u.email.toLowerCase()===email.toLowerCase()))return res.status(409).json({error:'Email already exists'});
  const user={id:id('u'),name,email,role,branchId:branchId||null,passwordHash:await bcrypt.hash(password,10),active:true,createdAt:new Date().toISOString()};
  db.users.push(user);audit(req.user.email,'user.create',email,role);persist();res.status(201).json(publicUser(user));
});
r.patch('/users/:id',requirePerm('users:write'),(req,res)=>{
  const user=db.users.find(u=>u.id===req.params.id);
  if(!user)return res.status(404).json({error:'User not found'});
  for(const k of ['role','branchId','active','name'])if(req.body[k]!==undefined)user[k]=req.body[k];
  audit(req.user.email,'user.update',user.email,JSON.stringify(req.body));persist();res.json(publicUser(user));
});
r.get('/roles',(req,res)=>res.json(Object.entries(PERMISSIONS).map(([role,permissions])=>({role,permissions}))));
r.get('/customers',requirePerm('shipments:read'),(req,res)=>res.json(db.users.filter(u=>u.role==='customer').map(u=>({...publicUser(u),shipments:db.shipments.filter(s=>s.ownerId===u.id).length}))));
r.get('/merchants',requirePerm('shipments:read'),(req,res)=>res.json(db.users.filter(u=>u.role==='merchant').map(u=>({...publicUser(u),shipments:db.shipments.filter(s=>s.merchantId===u.id).length,codPending:db.codTransactions.filter(c=>c.merchantId===u.id&&c.status!=='settled').reduce((a,c)=>a+c.amount,0)}))));
r.get('/settings',(req,res)=>res.json({settings:db.settings,pricingRules:db.pricingRules,slaConfigs:db.slaConfigs,integrations:db.integrations,mode:mode()}));
r.patch('/settings',requirePerm('settings:write'),(req,res)=>{
  if(req.body.settings)db.settings={...db.settings,...req.body.settings};
  if(req.body.pricing){const rule=db.pricingRules.find(x=>x.active);Object.assign(rule,req.body.pricing)}
  if(req.body.sla){const row=db.slaConfigs.find(x=>x.category===req.body.sla.category);if(row)row.hours=+req.body.sla.hours}
  audit(req.user.email,'settings.update','settings','');persist();
  res.json({settings:db.settings,pricingRules:db.pricingRules,slaConfigs:db.slaConfigs});
});
r.get('/integrations',(req,res)=>res.json({integrations:db.integrations,apiKeys:db.apiKeys.filter(k=>req.user.role==='super_admin'||k.merchantId===req.user.id).map(k=>({...k,keyHash:undefined})),webhooks:db.webhooks.filter(w=>req.user.role==='super_admin'||w.merchantId===req.user.id)}));
r.post('/integrations/api-keys',(req,res)=>{
  const raw='pp_live_'+crypto.randomBytes(18).toString('hex');
  const key={id:id('key'),merchantId:req.user.id,name:req.body.name||'API key',prefix:raw.slice(0,12),keyHash:crypto.createHash('sha256').update(raw).digest('hex'),permissions:req.body.permissions||['shipments:read'],expiresAt:req.body.expiresAt||null,createdAt:new Date().toISOString(),active:true};
  db.apiKeys.unshift(key);audit(req.user.email,'apikey.create',key.prefix,key.name);persist();
  res.status(201).json({...key,keyHash:undefined,apiKey:raw,warning:'Shown once. Store it securely; only its hash is kept.'});
});
r.post('/integrations/webhooks',(req,res)=>{
  if(!/^https:\/\//.test(req.body.url||''))return res.status(400).json({error:'Webhook URL must be https'});
  const hook={id:id('wh'),merchantId:req.user.id,url:req.body.url,events:req.body.events||['shipment.status'],active:true,createdAt:new Date().toISOString()};
  db.webhooks.unshift(hook);persist();res.status(201).json(hook);
});
r.get('/audit-logs',requirePerm('audit:read'),(req,res)=>res.json(paginate(req,db.auditLogs)));
r.get('/search',(req,res)=>{
  const q=(req.query.q||'').toLowerCase();
  if(!q)return res.json({shipments:[],riders:[],customers:[]});
  res.json({
    shipments:ownScope(req,db.shipments).filter(s=>(s.trackingId+s.receiver.name).toLowerCase().includes(q)).slice(0,8).map(s=>({id:s.id,trackingId:s.trackingId,status:s.status})),
    riders:db.riders.filter(x=>x.name.toLowerCase().includes(q)).slice(0,5).map(x=>({id:x.id,name:x.name})),
    customers:db.users.filter(u=>u.name.toLowerCase().includes(q)).slice(0,5).map(u=>({id:u.id,name:u.name,role:u.role}))
  });
});

export default r;
