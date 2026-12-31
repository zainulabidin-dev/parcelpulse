// Baseline ETA engine. No live traffic feed is configured, so every result is
// explicitly labelled a baseline estimate (prompt section 20.1).
export function estimateEta({createdAt=new Date(),category='Standard',priority='Normal',distanceKm=300,status='created',delayed=false}={}){
  const speedKmh=category==='Express'?55:38;
  const hubHours=category==='Express'?4:10;
  const priorityFactor={Normal:1,High:0.8,Urgent:0.6}[priority]??1;
  const transitHours=(distanceKm/speedKmh+hubHours)*priorityFactor;
  const progress={created:0,pickup_scheduled:.05,picked_up:.15,arrived_origin_hub:.25,departed_origin_hub:.4,in_transit:.55,arrived_destination_hub:.8,out_for_delivery:.92,delivered:1}[status]??0.3;
  const remaining=transitHours*(1-progress)+(delayed?12:0);
  const eta=new Date(Date.now()+remaining*3600e3);
  const promised=new Date(new Date(createdAt).getTime()+transitHours*3600e3);
  return {eta:eta.toISOString(),promisedAt:promised.toISOString(),confidence:delayed?'low':'medium',delayRisk:delayed?'high':remaining>48?'medium':'low',basis:'Baseline estimate from distance, service category and hub processing time. No live traffic data.',remainingHours:+remaining.toFixed(1)};
}
export function distanceKm(a,b){if(!a||!b)return 300;const R=6371,dLat=(b.lat-a.lat)*Math.PI/180,dLng=(b.lng-a.lng)*Math.PI/180;const h=Math.sin(dLat/2)**2+Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dLng/2)**2;return Math.round(2*R*Math.asin(Math.sqrt(h)))}
