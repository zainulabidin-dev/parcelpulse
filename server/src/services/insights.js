import {db} from './store.js';
// Rule-based operational analytics computed from real store records.
// Labelled rule-based everywhere; an external AI provider is configuration-required.
export function computeInsights(){
  const s=db.shipments, delivered=s.filter(x=>x.status==='delivered');
  const delayed=s.filter(x=>x.status==='delayed'||(x.status!=='delivered'&&x.status!=='cancelled'&&new Date(x.promisedAt)<new Date()));
  const failed=s.filter(x=>['delivery_failed','customer_unavailable','address_issue'].includes(x.status));
  const returned=s.filter(x=>x.status==='returned_to_sender');
  const byBranch=db.branches.map(b=>{
    const rows=s.filter(x=>x.originBranchId===b.id||x.destinationBranchId===b.id);
    return {branch:b.name,city:b.city,shipments:rows.length,delivered:rows.filter(x=>x.status==='delivered').length,delayed:rows.filter(x=>x.status==='delayed').length};
  });
  const riderLoad=db.riders.map(r=>({rider:r.name,branchId:r.branchId,available:r.available,active:s.filter(x=>x.riderId===r.id&&!['delivered','cancelled'].includes(x.status)).length,capacity:r.capacity}));
  const codPending=db.codTransactions.filter(c=>['collected','reconciled'].includes(c.status)).reduce((a,c)=>a+c.amount,0);
  const insights=[];
  if(delayed.length)insights.push({type:'delay-risk',severity:'high',title:`${delayed.length} shipment(s) delayed or past promise`,evidence:delayed.map(x=>x.trackingId),recommendation:'Review exception center and reassign or notify customers.'});
  if(failed.length)insights.push({type:'delivery-failure',severity:'medium',title:`${failed.length} failed/unavailable delivery attempt(s)`,evidence:failed.map(x=>x.trackingId),recommendation:'Confirm addresses and offer rescheduling slots.'});
  const overloaded=riderLoad.filter(r=>r.active>r.capacity*0.8);
  if(overloaded.length)insights.push({type:'rider-load',severity:'medium',title:'Rider workload near capacity',evidence:overloaded.map(r=>`${r.rider}: ${r.active}/${r.capacity}`),recommendation:'Rebalance dispatch queue to available riders.'});
  if(codPending)insights.push({type:'cod',severity:'low',title:`PKR ${codPending.toLocaleString()} COD awaiting settlement`,evidence:db.codTransactions.filter(c=>c.status!=='settled').map(c=>c.trackingId),recommendation:'Reconcile collections and generate merchant settlement.'});
  return {label:'Rule-based analytics from live store records. AI provider not configured.',generatedAt:new Date().toISOString(),
    metrics:{total:s.length,delivered:delivered.length,successRate:Math.round(delivered.length/Math.max(1,delivered.length+failed.length+returned.length)*100),delayed:delayed.length,failed:failed.length,returned:returned.length,codPending},
    byBranch,riderLoad,insights};
}
export function riskAlerts(){
  const alerts=[];
  for(const s of db.shipments){
    if(!['delivered','cancelled','returned_to_sender'].includes(s.status)&&new Date(s.promisedAt)<new Date())
      alerts.push({id:'risk_'+s.id,type:'sla-breach',severity:'high',trackingId:s.trackingId,message:`Past promised time, status ${s.status}`});
    if(s.attempts>=2)alerts.push({id:'risk_att_'+s.id,type:'repeated-failure',severity:'medium',trackingId:s.trackingId,message:`${s.attempts} delivery attempts`});
    if(s.codAmount>20000)alerts.push({id:'risk_cod_'+s.id,type:'suspicious-cod',severity:'medium',trackingId:s.trackingId,message:`High COD PKR ${s.codAmount.toLocaleString()}`});
  }
  for(const e of db.exceptions.filter(e=>e.status==='open'))
    alerts.push({id:'risk_ex_'+e.id,type:'open-exception',severity:e.severity,trackingId:e.trackingId,message:`Open exception: ${e.type}`});
  return alerts;
}
