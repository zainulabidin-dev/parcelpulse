import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../../src/app.js';
let server,base;
before(async()=>{server=createApp().listen(0);await new Promise(r=>server.on('listening',r));base=`http://127.0.0.1:${server.address().port}/api/v1`});
after(()=>server.close());
async function login(email){
  const res=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'Demo@1234'})});
  return (res.headers.get('set-cookie')||'').split(';')[0];
}
async function call(path,cookie,opts={}){
  const res=await fetch(base+path,{...opts,headers:{'Content-Type':'application/json',cookie},body:opts.body?JSON.stringify(opts.body):undefined});
  return {status:res.status,data:await res.json().catch(()=>({}))};
}
test('unauthenticated API access is rejected',async()=>{
  const res=await fetch(base+'/shipments');assert.equal(res.status,401);
});
test('wrong password is rejected',async()=>{
  const res=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'admin@parcelpulse.demo',password:'wrong'})});
  assert.equal(res.status,401);
});
test('customer cannot access finance overview',async()=>{
  const cookie=await login('customer@parcelpulse.demo');
  const {status}=await call('/finance/overview',cookie);assert.equal(status,403);
});
test('customer only sees own shipments',async()=>{
  const cookie=await login('customer@parcelpulse.demo');
  const {status,data}=await call('/shipments?limit=100',cookie);
  assert.equal(status,200);assert.ok(data.items.every(s=>s.ownerId==='u_customer'||s.merchantId==='u_customer'));
});
test('rider cannot create branches',async()=>{
  const cookie=await login('rider@parcelpulse.demo');
  const {status}=await call('/branches',cookie,{method:'POST',body:{name:'X',city:'Y',code:'XX-1'}});
  assert.equal(status,403);
});
test('self-registration cannot create admin',async()=>{
  const res=await fetch(base+'/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Evil',email:'evil@example.com',password:'Password123',role:'super_admin'})});
  assert.equal(res.status,403);
});
