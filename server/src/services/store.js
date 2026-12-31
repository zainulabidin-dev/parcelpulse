import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

// Runtime store. With MONGODB_URI set, state is loaded from and mirrored to
// MongoDB (collection parcelpulse_state) and Mongoose models in models/ define
// the canonical schemas. Without it, a clearly-labelled in-memory seeded demo
// store runs so the app works locally; demo data may reset on restart.
export const DEMO_PASSWORD='Demo@1234';
let seq=1000;
export const id=(p='id')=>`${p}_${(++seq).toString(36)}${Math.random().toString(36).slice(2,7)}`;
const now=Date.now(), day=864e5;
const iso=(t)=>new Date(t).toISOString();

function seed(){
  const hash=bcrypt.hashSync(DEMO_PASSWORD,10);
  const branches=[
    {id:'br_lhr',code:'LHR-01',name:'Lahore Central Hub',city:'Lahore',address:'Demo address, Kot Lakhpat Industrial Area, Lahore',lat:31.4705,lng:74.3146,manager:'Ayesha Khan',phone:'+92-300-0000001',hours:'08:00-22:00',active:true,demo:true},
    {id:'br_khi',code:'KHI-01',name:'Karachi Port Hub',city:'Karachi',address:'Demo address, Korangi Industrial Area, Karachi',lat:24.8456,lng:67.1353,manager:'Bilal Ahmed',phone:'+92-300-0000002',hours:'08:00-22:00',active:true,demo:true},
    {id:'br_isb',code:'ISB-01',name:'Islamabad North Hub',city:'Islamabad',address:'Demo address, I-9 Industrial Area, Islamabad',lat:33.6554,lng:73.0876,manager:'Fatima Noor',phone:'+92-300-0000003',hours:'08:00-22:00',active:true,demo:true},
    {id:'br_fsd',code:'FSD-01',name:'Faisalabad Hub',city:'Faisalabad',address:'Demo address, Susan Road, Faisalabad',lat:31.418,lng:73.079,manager:'Usman Tariq',phone:'+92-300-0000004',hours:'08:00-20:00',active:true,demo:true}
  ];
  const users=[
    ['u_admin','Zain Admin (Demo)','admin@parcelpulse.demo','super_admin',null],
    ['u_manager','Ayesha Khan (Demo)','manager@parcelpulse.demo','branch_manager','br_lhr'],
    ['u_ops','Hamza Ops (Demo)','ops@parcelpulse.demo','operations','br_lhr'],
    ['u_rider','Ali Rider (Demo)','rider@parcelpulse.demo','rider','br_lhr'],
    ['u_support','Sara Support (Demo)','support@parcelpulse.demo','support',null],
    ['u_customer','Mina Customer (Demo)','customer@parcelpulse.demo','customer',null],
    ['u_merchant','Noor Merchant (Demo)','merchant@parcelpulse.demo','merchant',null]
  ].map(([uid,name,email,role,branchId])=>({id:uid,name,email,role,branchId,passwordHash:hash,active:true,demo:true,createdAt:iso(now-90*day)}));
  const riders=[
    {id:'rd_ali',userId:'u_rider',name:'Ali Rider (Demo)',branchId:'br_lhr',phone:'+92-300-0000011',vehicle:'Motorbike LEA-1234',capacity:25,available:true,zone:'Lahore South',rating:4.8,demo:true},
    {id:'rd_omar',name:'Omar Farooq (Demo)',branchId:'br_lhr',phone:'+92-300-0000012',vehicle:'Motorbike LEA-5678',capacity:20,available:true,zone:'Lahore North',rating:4.6,demo:true},
    {id:'rd_kamran',name:'Kamran Shah (Demo)',branchId:'br_khi',phone:'+92-300-0000013',vehicle:'Van KHI-9012',capacity:60,available:true,zone:'Karachi East',rating:4.7,demo:true},
    {id:'rd_sana',name:'Sana Iqbal (Demo)',branchId:'br_isb',phone:'+92-300-0000014',vehicle:'Motorbike ISB-3456',capacity:18,available:false,zone:'Islamabad Central',rating:4.9,demo:true},
    {id:'rd_waqar',name:'Waqar Ali (Demo)',branchId:'br_fsd',phone:'+92-300-0000015',vehicle:'Motorbike FSD-7890',capacity:22,available:true,zone:'Faisalabad City',rating:4.5,demo:true}
  ];
  const statuses=['created','pickup_scheduled','picked_up','arrived_origin_hub','departed_origin_hub','in_transit','in_transit','arrived_destination_hub','out_for_delivery','out_for_delivery','delivered','delivered','delivered','delivered','delayed','delivery_failed','held_at_hub','returned_to_sender','cancelled','in_transit','out_for_delivery','delivered','arrived_destination_hub','created'];
  const names=['Ahmad Raza','Hira Shahid','Danish Ali','Mahnoor Fatima','Shahzaib Khan','Iqra Bibi','Talha Mehmood','Zainab Tariq'];
  const shipments=statuses.map((status,i)=>{
    const origin=branches[i%4], dest=branches[(i+1)%4];
    const created=now-(i%10)*day-3600e3*(i%7);
    const cod=i%3===0?2500+i*350:0;
    const weight=+(0.6+(i%6)*0.7).toFixed(1);
    const total=650+(i%8)*220;
    return {id:`sh_${i+1}`,trackingId:`PP${String(260100+i)}PK`,ownerId:i%4===0?'u_customer':i%4===1?'u_merchant':'u_ops',merchantId:i%4===1?'u_merchant':null,
      sender:{name:i%4===1?'Noor Store (Demo)':'Mina Customer (Demo)',phone:'+92-300-0000100',address:`Demo sender address ${i+1}, ${origin.city}`,city:origin.city},
      receiver:{name:names[i%names.length]+' (Demo)',phone:'+92-300-00002'+String(10+i),address:`Demo receiver address ${i+1}, ${dest.city}`,city:dest.city},
      originBranchId:origin.id,destinationBranchId:dest.id,category:['Standard','Express','Fragile','Document'][i%4],priority:['Normal','High','Normal','Urgent'][i%4],
      status,packages:[{id:`pkg_${i+1}a`,type:'Box',weight,length:30+(i%4)*8,width:22,height:14,status,handling:i%4===2?'Fragile - handle with care':'Standard'}],
      codAmount:cod,price:{currency:'PKR',total,subtotal:Math.round(total/1.05),tax:total-Math.round(total/1.05),billableWeight:weight},
      riderId:['out_for_delivery','delivered','delivery_failed'].includes(status)?riders[i%riders.length].id:null,
      instructions:i%5===0?'Call before delivery (demo instruction)':'',attempts:status==='delivery_failed'?2:status==='delivered'?1:0,
      createdAt:iso(created),updatedAt:iso(created+3600e3*5),promisedAt:iso(created+(2+(i%9))*day),demo:true};
  });
  const flow=['created','pickup_scheduled','picked_up','arrived_origin_hub','departed_origin_hub','in_transit','arrived_destination_hub','out_for_delivery','delivered'];
  const events=[];
  shipments.forEach((s,i)=>{
    const idx=flow.indexOf(s.status);
    const upto=idx>=0?idx:3;
    for(let k=0;k<=upto;k++) events.push({id:`ev_${s.id}_${k}`,shipmentId:s.id,trackingId:s.trackingId,fromStatus:k?flow[k-1]:null,toStatus:flow[k],location:k<3?branches.find(b=>b.id===s.originBranchId).name:branches.find(b=>b.id===s.destinationBranchId).name,note:k===0?'Shipment created (demo seed)':'',actor:'Demo system',createdAt:iso(new Date(s.createdAt).getTime()+k*3600e3*4)});
    if(idx<0) events.push({id:`ev_${s.id}_x`,shipmentId:s.id,trackingId:s.trackingId,fromStatus:flow[upto],toStatus:s.status,location:branches.find(b=>b.id===s.destinationBranchId).name,note:'Exception recorded (demo seed)',actor:'Demo system',createdAt:iso(new Date(s.createdAt).getTime()+(upto+1)*3600e3*4)});
  });
  const invoices=shipments.filter((_,i)=>i%2===0).map((s,i)=>({id:`inv_${i+1}`,number:`INV-${2601+i}`,shipmentId:s.id,trackingId:s.trackingId,customerId:s.ownerId,amount:s.price.total,tax:s.price.tax,status:i%3===0?'paid':i%3===1?'unpaid':'partial',createdAt:s.createdAt,demo:true}));
  const codTransactions=shipments.filter(s=>s.codAmount&&s.status==='delivered').map((s,i)=>({id:`cod_${i+1}`,shipmentId:s.id,trackingId:s.trackingId,merchantId:s.merchantId||'u_merchant',riderId:s.riderId,amount:s.codAmount,status:i===0?'settled':i===1?'reconciled':'collected',collectedAt:s.updatedAt,demo:true}));
  return {
    users,branches,
    hubs:branches.map((b,i)=>({id:`hub_${i+1}`,name:b.name.replace('Hub','Sorting Hub'),branchId:b.id,code:b.code+'-H',capacity:4000+i*1000,active:true,demo:true})),
    warehouses:branches.map((b,i)=>({id:`wh_${i+1}`,name:b.city+' Warehouse',branchId:b.id,code:b.code+'-W',zones:['A','B','C'],demo:true})),
    riders,shipments,events,
    scans:events.slice(0,18).map((e,i)=>({id:`scan_${i+1}`,shipmentId:e.shipmentId,trackingId:e.trackingId,scanType:e.toStatus,location:e.location,method:'manual-entry',actor:e.actor,createdAt:e.createdAt,demo:true})),
    transfers:[{id:'tr_1',fromBranchId:'br_lhr',toBranchId:'br_isb',shipmentIds:['sh_6','sh_7'],status:'in_transit',createdAt:iso(now-day),demo:true}],
    manifests:[{id:'mf_1',code:'MAN-LHR-2601',branchId:'br_lhr',shipmentIds:['sh_9','sh_10'],riderId:'rd_ali',status:'dispatched',createdAt:iso(now-3600e3*6),demo:true}],
    pickups:[{id:'pk_1',customerId:'u_customer',address:'Demo pickup address, Lahore',date:iso(now+day),slot:'10:00-12:00',status:'scheduled',demo:true}],
    addresses:[{id:'ad_1',userId:'u_customer',label:'Home (Demo)',address:'Demo home address, Lahore',city:'Lahore',phone:'+92-300-0000100'},{id:'ad_2',userId:'u_merchant',label:'Store (Demo)',address:'Demo store address, Karachi',city:'Karachi',phone:'+92-300-0000101'}],
    exceptions:shipments.filter(s=>['delayed','delivery_failed','held_at_hub'].includes(s.status)).map((s,i)=>({id:`ex_${i+1}`,shipmentId:s.id,trackingId:s.trackingId,type:s.status,severity:i===0?'high':'medium',status:'open',assignedTo:'u_ops',notes:[{text:'Investigation opened (demo)',at:iso(now-3600e3*3),by:'Demo system'}],createdAt:iso(now-3600e3*8),demo:true})),
    tickets:[{id:'tk_1',customerId:'u_customer',trackingId:shipments[14].trackingId,category:'Delay',priority:'High',status:'open',subject:'Parcel delayed (demo ticket)',assignedTo:'u_support',messages:[{from:'customer',text:'Please check my delayed parcel. (demo)',at:iso(now-3600e3*5)}],createdAt:iso(now-3600e3*5),demo:true}],
    invoices,codTransactions,
    settlements:[{id:'st_1',merchantId:'u_merchant',amount:codTransactions[0]?.amount||0,codIds:codTransactions[0]?[codTransactions[0].id]:[],status:'completed',createdAt:iso(now-day),demo:true}],
    refunds:[{id:'rf_1',shipmentId:'sh_19',trackingId:shipments[18].trackingId,amount:650,status:'approved',reason:'Cancelled before pickup (demo)',createdAt:iso(now-2*day),demo:true}],
    payments:invoices.filter(i=>i.status==='paid').map((inv,i)=>({id:`pay_${i+1}`,invoiceId:inv.id,amount:inv.amount,method:'demo-transfer',status:'completed',createdAt:inv.createdAt,demo:true})),
    notifications:[{id:'nt_1',userId:'u_admin',title:'Demo mode active',body:'Seeded demo data is labelled demo. Connect MongoDB Atlas for persistent production data.',read:false,createdAt:iso(now-3600e3),channel:'in-app'}],
    auditLogs:[{id:'au_1',actor:'Demo system',action:'seed.loaded',entity:'system',details:'Demo seed loaded',createdAt:iso(now-3600e3)}],
    pricingRules:[{id:'pr_1',name:'Standard intercity (demo config)',base:450,perKg:180,taxRate:0.05,active:true}],
    slaConfigs:[{id:'sla_1',category:'Express',hours:24},{id:'sla_2',category:'Standard',hours:72},{id:'sla_3',category:'Fragile',hours:72},{id:'sla_4',category:'Document',hours:48}],
    apiKeys:[],webhooks:[],webhookEvents:[],integrations:[
      {id:'int_shopify',name:'Shopify',status:'configuration-required',note:'Add store domain and access token in environment to enable.'},
      {id:'int_woo',name:'WooCommerce',status:'configuration-required',note:'Add store URL and consumer keys in environment to enable.'},
      {id:'int_sms',name:'SMS provider',status:'configuration-required',note:'Set SMS_PROVIDER_API_KEY to enable real SMS. In-app notifications work now.'},
      {id:'int_whatsapp',name:'WhatsApp Business API',status:'configuration-required',note:'Set WHATSAPP_TOKEN and WHATSAPP_PHONE_ID to enable.'},
      {id:'int_smtp',name:'SMTP email',status:'configuration-required',note:'Set SMTP_HOST/USER/PASS to enable real email.'},
      {id:'int_cloudinary',name:'Cloudinary uploads',status:'configuration-required',note:'POD photos are stored locally as data URLs until Cloudinary is configured.'},
      {id:'int_ai',name:'AI provider',status:'configuration-required',note:'Rule-based analytics run now. Set AI_PROVIDER_API_KEY for provider-backed insights.'}
    ],
    pods:shipments.filter(s=>s.status==='delivered').slice(0,3).map((s,i)=>({id:`pod_${i+1}`,shipmentId:s.id,trackingId:s.trackingId,receiverName:s.receiver.name.replace(' (Demo)',''),signature:null,photo:null,notes:'Delivered (demo POD)',riderId:s.riderId,deliveredAt:s.updatedAt,demo:true})),
    routePlans:[],deliveryTasks:[],reportJobs:[],aiInsights:[],
    settings:{company:'ParcelPulse',currency:'PKR',podRequired:true,demoMode:true},
    counters:{tracking:260200}
  };
}

export const db=seed();
export const mode=()=>process.env.MONGODB_URI?'mongodb':'in-memory-demo';
let saveTimer=null;
export function persist(){
  if(!process.env.MONGODB_URI||mongoose.connection.readyState!==1)return;
  clearTimeout(saveTimer);
  saveTimer=setTimeout(async()=>{
    try{await mongoose.connection.collection('parcelpulse_state').updateOne({_id:'main'},{$set:{state:db,updatedAt:new Date()}},{upsert:true})}catch(e){console.error('Mongo persist failed',e.message)}
  },400);
}
export async function initDb(){
  if(!process.env.MONGODB_URI)return {mode:'in-memory-demo'};
  await mongoose.connect(process.env.MONGODB_URI);
  const saved=await mongoose.connection.collection('parcelpulse_state').findOne({_id:'main'});
  if(saved?.state){Object.assign(db,saved.state);db.settings.demoMode=false;return {mode:'mongodb',loaded:true}}
  persist();return {mode:'mongodb',loaded:false};
}
export function audit(actor,action,entity,details){db.auditLogs.unshift({id:id('au'),actor,action,entity,details,createdAt:new Date().toISOString()});persist()}
export function notify(userId,title,body){if(!userId)return;db.notifications.unshift({id:id('nt'),userId,title,body,read:false,createdAt:new Date().toISOString(),channel:'in-app'});persist()}
