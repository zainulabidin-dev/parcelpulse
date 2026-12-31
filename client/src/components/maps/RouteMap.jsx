import React from 'react';
// Leaflet + OpenStreetMap. Shows planned route + last scanned hub only — no fake GPS.
export default function RouteMap({route,height=320}){
  const ref=React.useRef(null);
  React.useEffect(()=>{
    let map;
    (async()=>{
      if(!route?.origin||!route?.destination||!ref.current)return;
      const L=(await import('leaflet')).default;
      await import('leaflet/dist/leaflet.css');
      map=L.map(ref.current,{scrollWheelZoom:false});
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors'}).addTo(map);
      const a=[route.origin.lat,route.origin.lng],b=[route.destination.lat,route.destination.lng];
      L.circleMarker(a,{color:'#2563EB',radius:9,fillOpacity:.9}).addTo(map).bindPopup(`Origin: ${route.origin.name}`);
      L.circleMarker(b,{color:'#10B981',radius:9,fillOpacity:.9}).addTo(map).bindPopup(`Destination: ${route.destination.name}`);
      L.polyline([a,b],{color:'#2563EB',weight:3,dashArray:'8 8'}).addTo(map);
      map.fitBounds([a,b],{padding:[40,40]});
    })().catch(()=>{if(ref.current)ref.current.innerHTML='<div class="empty">Map tiles unavailable offline. Route: '+(route?.origin?.name||'')+' → '+(route?.destination?.name||'')+'</div>'});
    return ()=>{if(map)map.remove()};
  },[route]);
  return <div><div ref={ref} className="route-map" style={{height}} aria-label="Shipment route map"/><p className="muted small">{route?.note}</p></div>;
}
