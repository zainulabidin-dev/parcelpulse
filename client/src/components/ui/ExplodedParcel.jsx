import React from 'react';
// Lazy-loaded Three.js exploded parcel: box, protective layer, label, QR tag, chip.
export default function ExplodedParcel(){
  const ref=React.useRef(null);const [open,setOpen]=React.useState(0.65);
  React.useEffect(()=>{
    let renderer,raf,disposed=false;
    (async()=>{
      const THREE=await import('three');
      if(disposed||!ref.current)return;
      const w=ref.current.clientWidth||560,h=340;
      renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
      renderer.setSize(w,h);renderer.setPixelRatio(Math.min(devicePixelRatio,2));
      ref.current.appendChild(renderer.domElement);
      const scene=new THREE.Scene();
      const camera=new THREE.PerspectiveCamera(42,w/h,.1,100);camera.position.set(3.7,2.6,4.4);camera.lookAt(0,0,0);
      scene.add(new THREE.AmbientLight(0xffffff,.75));
      const key=new THREE.DirectionalLight(0xbfd6ff,2.2);key.position.set(4,6,3);scene.add(key);
      const rim=new THREE.DirectionalLight(0x2563eb,1.4);rim.position.set(-5,2,-4);scene.add(rim);
      const group=new THREE.Group();scene.add(group);
      const box=(sx,sy,sz,color,y,opacity=1)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),new THREE.MeshStandardMaterial({color,roughness:.55,metalness:.08,transparent:opacity<1,opacity}));m.position.y=y;group.add(m);return m};
      const layers=[
        box(2.2,.16,1.6,0xb98a5a,-0.85),            // outer box base
        box(1.9,.5,1.35,0xe8dcc8,-0.45),            // protective packaging
        box(1.45,.55,1.05,0xf8fafc,0.05),           // inner parcel
        box(1.5,.05,1.1,0x2563eb,0.42),             // shipment label
        box(.62,.05,.62,0x101828,0.72),             // QR tag
        box(.42,.09,.42,0x10b981,1.0),              // tracking chip
        box(2.2,.14,1.6,0xc79a68,1.32)              // lid
      ];
      const baseY=layers.map(l=>l.position.y);
      let t=0;
      const animate=()=>{if(disposed)return;raf=requestAnimationFrame(animate);t+=.008;
        group.rotation.y=Math.sin(t)*.55;group.position.y=Math.sin(t*1.4)*.05;
        const spread=ref.current?.dataset.open?parseFloat(ref.current.dataset.open):.65;
        layers.forEach((l,i)=>{l.position.y=baseY[i]+(i-3)*spread*.34});
        renderer.render(scene,camera)};
      animate();
    })().catch(()=>{if(ref.current)ref.current.innerHTML='<div class="empty">3D preview unavailable on this device.</div>'});
    return ()=>{disposed=true;cancelAnimationFrame(raf);renderer?.dispose();if(ref.current)ref.current.innerHTML=''};
  },[]);
  return <div className="exploded">
    <div ref={ref} data-open={open} className="exploded-canvas" aria-label="3D exploded parcel view"/>
    <label className="field"><span>Exploded view — drag to separate layers</span>
      <input type="range" min="0" max="1" step="0.01" value={open} onChange={e=>setOpen(+e.target.value)} aria-label="Exploded view amount"/></label>
    <ul className="layer-list"><li>Outer box</li><li>Protective packaging</li><li>Inner parcel</li><li>Shipment label</li><li>QR tracking tag</li><li>Tracking chip</li><li>Lid</li></ul>
  </div>;
}
