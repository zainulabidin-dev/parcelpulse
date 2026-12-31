const base=process.env.BASE_URL||'http://127.0.0.1:4100';
const health=await fetch(base+'/api/v1/health').then(r=>r.json());
console.log('health',health);
const tracking=await fetch(base+'/api/v1/tracking/PP260109PK').then(r=>r.json());
console.log('tracking',tracking.trackingId,tracking.status);
if(health.status!=='ok'||!tracking.trackingId)process.exit(1);
console.log('verification passed');
