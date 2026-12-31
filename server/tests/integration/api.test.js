import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../../src/app.js';

let server, base, cookie='';
before(async()=>{server=createApp().listen(0);await new Promise(r=>server.on('listening',r));base=`http://127.0.0.1:${server.address().port}/api/v1`});
after(()=>server.close());
async function call(path,opts={}){
  const res=await fetch(base+path,{...opts,headers:{'Content-Type':'application/json',cookie},body:opts.body?JSON.stringify(opts.body):undefined});
  const set=res.headers.get('set-cookie');if(set)cookie=set.split(';')[0];
  return {status:res.status,data:await res.json().catch(()=>({}))};
}
test('health reports demo mode honestly',async()=>{
  const {status,data}=await call('/health');assert.equal(status,200);assert.equal(data.demo,true);
});
test('public tracking works without login and hides private data',async()=>{
  const {status,data}=await call('/tracking/PP260109PK');
  assert.equal(status,200);assert.equal(data.trackingId,'PP260109PK');
  assert.equal(JSON.stringify(data).includes('+92-300'),false);
  assert.ok(data.timeline.length>0);assert.ok(data.qr);
});
test('login with demo admin sets cookie session',async()=>{
  const {status,data}=await call('/auth/login',{method:'POST',body:{email:'admin@parcelpulse.demo',password:'Demo@1234'}});
  assert.equal(status,200);assert.equal(data.user.role,'super_admin');assert.ok(cookie.includes('pp_token'));
});
test('shipment creation generates tracking ID, invoice and volumetric price',async()=>{
  const {status,data}=await call('/shipments',{method:'POST',body:{
    sender:{name:'Sender One',phone:'+923000000000',address:'Demo street Lahore',city:'Lahore'},
    receiver:{name:'Receiver One',phone:'+923000000001',address:'Demo street Karachi',city:'Karachi'},
    originBranchId:'br_lhr',destinationBranchId:'br_khi',category:'Standard',priority:'Normal',
    packages:[{type:'Box',weight:1,length:60,width:40,height:40,handling:'Standard'}],codAmount:0}});
  assert.equal(status,201);assert.match(data.trackingId,/^PP\d+PK$/);assert.ok(data.invoice.number);
  assert.equal(data.price.billableWeight,19.2);
  globalThis.__shipment=data;
});
test('invalid lifecycle transition is rejected with allowed list',async()=>{
  const s=globalThis.__shipment;
  const {status,data}=await call(`/shipments/${s.id}/status`,{method:'POST',body:{status:'delivered'}});
  assert.equal(status,422);assert.ok(data.allowed.includes('picked_up'));
});
test('valid lifecycle transition records timeline event',async()=>{
  const s=globalThis.__shipment;
  const {status}=await call(`/shipments/${s.id}/status`,{method:'POST',body:{status:'picked_up',note:'Collected'}});
  assert.equal(status,200);
  const detail=await call('/shipments/'+s.id);
  assert.equal(detail.data.timeline.at(-1).toStatus,'picked_up');
});
test('bulk CSV import creates valid rows and reports invalid rows',async()=>{
  const csv='receiverName,receiverPhone,receiverAddress,receiverCity,originBranchId,destinationBranchId,category,priority,weight,length,width,height,codAmount\nBulk One,+923000000002,Demo addr,Karachi,br_lhr,br_khi,Standard,Normal,1.5,30,22,14,0\nBad,,,,,,,,,,,,';
  const {status,data}=await call('/bulk/import',{method:'POST',body:{csv}});
  assert.equal(status,200);assert.equal(data.created.length,1);assert.equal(data.errors.length,1);
});
test('dashboard KPIs come from store records',async()=>{
  const {status,data}=await call('/dashboard');
  assert.equal(status,200);assert.ok(data.kpis.total>=24);assert.ok(data.charts.byStatus.length>0);
});
test('COD duplicate collection is prevented',async()=>{
  // find an out-for-delivery COD shipment via admin list, deliver with POD twice
  const list=await call('/shipments?limit=100&status=out_for_delivery');
  const target=list.data.items.find(s=>s.codAmount>0)||list.data.items[0];
  assert.ok(target);
  const first=await call('/pod',{method:'POST',body:{shipmentId:target.id,receiverName:'Test Receiver',codCollected:true}});
  assert.ok([201,409].includes(first.status));
  if(first.status===201&&target.codAmount>0){
    const second=await call('/pod',{method:'POST',body:{shipmentId:target.id,receiverName:'Test Receiver',codCollected:true}});
    assert.equal(second.status,409);
  }
});
