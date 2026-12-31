import {TRANSITIONS} from '../../../shared/constants/index.js';
import {db,id,audit,notify,persist} from './store.js';
export function canTransition(from,to){return (TRANSITIONS[from]||[]).includes(to)}
export function transition(shipment,to,{actor='system',location='',note='',force=false}={}){
  if(!force&&!canTransition(shipment.status,to)){
    const err=new Error(`Invalid status transition: ${shipment.status} -> ${to}`);err.status=422;throw err;
  }
  const from=shipment.status;
  shipment.status=to;shipment.updatedAt=new Date().toISOString();
  if(to==='delivered')shipment.deliveredAt=shipment.updatedAt;
  shipment.packages?.forEach(p=>p.status=to);
  const event={id:id('ev'),shipmentId:shipment.id,trackingId:shipment.trackingId,fromStatus:from,toStatus:to,location:location||'ParcelPulse network',note,actor,createdAt:shipment.updatedAt};
  db.events.push(event);
  audit(actor,'shipment.status',shipment.trackingId,`${from} -> ${to}${note?': '+note:''}`);
  notify(shipment.ownerId,`Shipment ${to.replaceAll('_',' ')}`,`${shipment.trackingId} is now ${to.replaceAll('_',' ')}.`);
  if(['delayed','delivery_failed','held_at_hub','address_issue','customer_unavailable','lost','damaged'].includes(to)){
    if(!db.exceptions.some(e=>e.shipmentId===shipment.id&&e.type===to&&e.status==='open'))
      db.exceptions.unshift({id:id('ex'),shipmentId:shipment.id,trackingId:shipment.trackingId,type:to,severity:['lost','damaged'].includes(to)?'high':'medium',status:'open',assignedTo:null,notes:[{text:note||'Exception opened automatically',at:shipment.updatedAt,by:actor}],createdAt:shipment.updatedAt});
  }
  persist();
  return event;
}
