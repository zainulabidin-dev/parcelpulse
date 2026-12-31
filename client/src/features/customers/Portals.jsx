import React from 'react';
import {api,fmtDate,fmtPKR,label} from '../../services/api.js';
import {Badge,Card,DataTable,ErrorBox,Field,Loading,Modal,useLoad} from '../../components/ui/index.jsx';

function SignaturePad({onChange}){
  const ref=React.useRef(null);const drawing=React.useRef(false);
  const pos=e=>{const r=ref.current.getBoundingClientRect();const t=e.touches?.[0]||e;return [t.clientX-r.left,t.clientY-r.top]};
  const start=e=>{drawing.current=true;const ctx=ref.current.getContext('2d');const [x,y]=pos(e);ctx.beginPath();ctx.moveTo(x,y)};
  const move=e=>{if(!drawing.current)return;const ctx=ref.current.getContext('2d');ctx.lineWidth=2;ctx.strokeStyle='#0F172A';const [x,y]=pos(e);ctx.lineTo(x,y);ctx.stroke()};
  const end=()=>{drawing.current=false;onChange(ref.current.toDataURL('image/png'))};
  return <div><canvas ref={ref} className="signature-pad" width="640" height="160"
    onMouseDown={start} onMouseMove={move} onMouseUp={end} onTouchStart={start} onTouchMove={move} onTouchEnd={end} aria-label="Signature pad"/>
    <button type="button" className="btn small ghost" onClick={()=>{const c=ref.current;c.getContext('2d').clearRect(0,0,c.width,c.height);onChange(null)}}>Clear signature</button></div>;
}

export function RiderPortal({user,toast,nav}){
  const shipments=useLoad(()=>api('/shipments?limit=100'));
  const riders=useLoad(()=>api('/riders'));
  const me=riders.data?.find(r=>r.userId===user.id);
  const [podFor,setPodFor]=React.useState(null);
  const [pod,setPod]=React.useState({receiverName:'',notes:'',signature:null,photo:null,codCollected:true});
  if(shipments.loading||riders.loading)return <div className="page"><Loading/></div>;
  const mine=shipments.data?.items||[];
  const photo=e=>{const f=e.target.files[0];if(!f)return;const reader=new FileReader();reader.onload=()=>setPod(p=>({...p,photo:reader.result}));reader.readAsDataURL(f)};
  const submitPod=async()=>{try{await api('/pod',{method:'POST',body:{shipmentId:podFor.id,...pod}});toast('POD submitted, delivery completed');setPodFor(null);shipments.reload()}catch(e){toast(e.message,'error')}};
  const status=async(s,to)=>{try{await api(`/shipments/${s.id}/status`,{method:'POST',body:{status:to}});toast(`${s.trackingId}: ${label(to)}`);shipments.reload()}catch(e){toast(e.message,'error')}};
  return <div className="page"><h2 style={{margin:0}}>Rider dashboard</h2>
    <div className="grid grid-4">
      <Card><div className="kpi-label">Assigned to me</div><div className="kpi">{mine.length}</div></Card>
      <Card><div className="kpi-label">Out for delivery</div><div className="kpi">{mine.filter(s=>s.status==='out_for_delivery').length}</div></Card>
      <Card><div className="kpi-label">Delivered</div><div className="kpi">{mine.filter(s=>s.status==='delivered').length}</div></Card>
      <Card><div className="kpi-label">COD collected</div><div className="kpi">{fmtPKR(me?.codCollected||0)}</div></Card>
    </div>
    <Card title="My deliveries" action={me&&<button className="btn small ghost" onClick={async()=>{await api('/riders/'+me.id,{method:'PATCH',body:{available:!me.available}});toast('Availability updated');riders.reload()}}>{me.available?'Available':'Unavailable'} — tap to toggle</button>}>
      <DataTable rows={mine} columns={[
        {key:'trackingId',title:'Tracking',render:r=><b>{r.trackingId}</b>},
        {key:'receiver',title:'Receiver',render:r=><span>{r.receiver.name}<br/><span className="muted small">{r.receiver.address}</span></span>},
        {key:'cod',title:'COD',render:r=>r.codAmount?fmtPKR(r.codAmount):'-'},
        {key:'status',title:'Status',render:r=><Badge value={r.status}/>},
        {key:'actions',title:'Actions',render:r=><span className="toolbar">
          {r.status==='arrived_destination_hub'&&<button className="btn small" onClick={()=>status(r,'out_for_delivery')}>Start delivery</button>}
          {r.status==='out_for_delivery'&&<><button className="btn small" onClick={()=>setPodFor(r)}>Deliver + POD</button>
            <button className="btn small ghost" onClick={()=>status(r,'delivery_failed')}>Failed</button>
            <button className="btn small ghost" onClick={()=>status(r,'customer_unavailable')}>Unavailable</button></>}
          <button className="btn small ghost" onClick={()=>nav('shipment-detail',r.id)}>Detail</button></span>}
      ]}/></Card>
    <p className="muted small">Mobile-friendly rider flow. Offline queue: status actions need connectivity in this build; pending-sync PWA queue is documented as a limitation.</p>
    {podFor&&<Modal title={`Proof of delivery — ${podFor.trackingId}`} onClose={()=>setPodFor(null)}>
      <div style={{display:'grid',gap:14}}>
        <Field label="Receiver name"><input required value={pod.receiverName} onChange={e=>setPod({...pod,receiverName:e.target.value})}/></Field>
        <Field label="Signature"><SignaturePad onChange={sig=>setPod(p=>({...p,signature:sig}))}/></Field>
        <Field label="Delivery photo (stored locally until Cloudinary configured)"><input type="file" accept="image/*" onChange={photo}/></Field>
        {pod.photo&&<img src={pod.photo} alt="Delivery proof" style={{maxWidth:240,borderRadius:12}}/>}
        <Field label="Notes"><input value={pod.notes} onChange={e=>setPod({...pod,notes:e.target.value})}/></Field>
        {podFor.codAmount>0&&<label className="field"><span>COD collected ({fmtPKR(podFor.codAmount)})</span>
          <select value={pod.codCollected?'yes':'no'} onChange={e=>setPod({...pod,codCollected:e.target.value==='yes'})}><option value="yes">Yes, collected</option><option value="no">No</option></select></label>}
        <button className="btn" onClick={submitPod}>Submit POD + complete delivery</button>
      </div></Modal>}
  </div>;
}

export function CustomerPortal({user,toast,nav}){
  const {loading,data,error,reload}=useLoad(()=>api('/portal/me'));
  const [address,setAddress]=React.useState({label:'Home',address:'',city:'',phone:''});
  const [pickup,setPickup]=React.useState({address:'',date:'',slot:'10:00-12:00'});
  const [ticket,setTicket]=React.useState({subject:'',trackingId:'',message:'',category:'General',priority:'Normal'});
  if(loading)return <div className="page"><Loading/></div>;
  if(error)return <div className="page"><ErrorBox error={error} retry={reload}/></div>;
  const act=async(fn,msg)=>{try{await fn();toast(msg);reload()}catch(e){toast(e.message,'error')}};
  return <div className="page"><h2 style={{margin:0}}>{user.role==='merchant'?'Merchant':'Customer'} portal</h2>
    <div className="grid grid-4">
      <Card><div className="kpi-label">My shipments</div><div className="kpi">{data.stats.total}</div></Card>
      <Card><div className="kpi-label">Active</div><div className="kpi">{data.stats.active}</div></Card>
      <Card><div className="kpi-label">Delivered</div><div className="kpi">{data.stats.delivered}</div></Card>
      <Card><div className="kpi-label">{user.role==='merchant'?'COD balance pending':'Outstanding invoices'}</div>
        <div className="kpi">{user.role==='merchant'?fmtPKR(data.codBalance):data.invoices.filter(i=>i.status!=='paid').length}</div></Card>
    </div>
    <Card title="My shipments" action={<button className="btn small" onClick={()=>nav('create-shipment')}>Create shipment</button>}>
      <DataTable rows={data.shipments} onRow={r=>nav('shipment-detail',r.id)} columns={[
        {key:'trackingId',title:'Tracking',render:r=><b>{r.trackingId}</b>},
        {key:'route',title:'Route',render:r=>`${r.sender.city} → ${r.receiver.city}`},
        {key:'status',title:'Status',render:r=><Badge value={r.status}/>},
        {key:'price',title:'Price',render:r=>fmtPKR(r.price.total)}]}/></Card>
    <div className="grid grid-2">
      <Card title="Saved addresses">
        {data.addresses.map(a=><p key={a.id}><b>{a.label}</b> — {a.address}, {a.city}</p>)}
        <form className="form-grid" onSubmit={e=>{e.preventDefault();act(()=>api('/addresses',{method:'POST',body:address}),'Address saved')}}>
          {['label','address','city','phone'].map(f=><Field key={f} label={label(f)}><input required={f==='address'||f==='city'} value={address[f]} onChange={e=>setAddress({...address,[f]:e.target.value})}/></Field>)}
          <button className="btn">Save address</button></form></Card>
      <Card title="Request pickup">
        {data.pickups.map(p=><p key={p.id}>{fmtDate(p.date)} · {p.slot} · <Badge value={p.status}/><br/><span className="muted small">{p.address}</span></p>)}
        <form className="form-grid" onSubmit={e=>{e.preventDefault();act(()=>api('/pickups',{method:'POST',body:pickup}),'Pickup requested')}}>
          <Field label="Pickup address"><input required value={pickup.address} onChange={e=>setPickup({...pickup,address:e.target.value})}/></Field>
          <Field label="Date"><input required type="date" value={pickup.date} onChange={e=>setPickup({...pickup,date:e.target.value})}/></Field>
          <Field label="Slot"><select value={pickup.slot} onChange={e=>setPickup({...pickup,slot:e.target.value})}><option>10:00-12:00</option><option>14:00-16:00</option><option>16:00-18:00</option></select></Field>
          <button className="btn">Request pickup</button></form></Card>
    </div>
    <div className="grid grid-2">
      <Card title="Invoices"><DataTable rows={data.invoices} columns={[
        {key:'number',title:'Invoice'},{key:'trackingId',title:'Tracking'},{key:'amount',title:'Amount',render:r=>fmtPKR(r.amount)},
        {key:'status',title:'Status',render:r=><Badge value={r.status}/>} ]}/></Card>
      <Card title="Complaint / support ticket">
        {data.tickets.map(t=><p key={t.id}><b>{t.subject}</b> <Badge value={t.status}/><br/><span className="muted small">{t.trackingId} · {fmtDate(t.createdAt)}</span></p>)}
        <form style={{display:'grid',gap:12}} onSubmit={e=>{e.preventDefault();act(()=>api('/tickets',{method:'POST',body:ticket}),'Ticket created')}}>
          <Field label="Subject"><input required value={ticket.subject} onChange={e=>setTicket({...ticket,subject:e.target.value})}/></Field>
          <Field label="Tracking ID (optional)"><input value={ticket.trackingId} onChange={e=>setTicket({...ticket,trackingId:e.target.value})}/></Field>
          <Field label="Message"><textarea required rows="3" value={ticket.message} onChange={e=>setTicket({...ticket,message:e.target.value})}/></Field>
          <button className="btn">Submit ticket</button></form></Card>
    </div>
    {user.role==='merchant'&&<MerchantTools toast={toast} data={data} reload={reload}/>}
  </div>;
}

function MerchantTools({toast,data,reload}){
  const [csv,setCsv]=React.useState('');const [result,setResult]=React.useState(null);
  const [keyName,setKeyName]=React.useState('Store integration');const [newKey,setNewKey]=React.useState('');
  const [hook,setHook]=React.useState('https://example.com/webhooks/parcelpulse');
  const integrations=useLoad(()=>api('/integrations'));
  const readFile=e=>{const f=e.target.files[0];if(!f)return;f.text().then(setCsv)};
  return <div className="grid" style={{gap:24}}>
    <Card title="Bulk shipping (CSV import with row validation)"
      action={<a className="btn small ghost" href="/api/v1/bulk/template.csv">Download template CSV</a>}>
      <p className="muted small">Excel files: save as CSV first in this build (documented). Valid rows create shipments; invalid rows are reported per row, nothing is silently created.</p>
      <Field label="Upload CSV"><input type="file" accept=".csv,text/csv" onChange={readFile}/></Field>
      <Field label="…or paste CSV"><textarea rows="6" value={csv} onChange={e=>setCsv(e.target.value)} placeholder="receiverName,receiverPhone,..."/></Field>
      <button className="btn" style={{marginTop:12}} onClick={async()=>{try{const d=await api('/bulk/import',{method:'POST',body:{csv}});setResult(d);toast(`${d.created.length} created, ${d.errors.length} rejected`);reload()}catch(e){toast(e.message,'error')}}}>Validate + import</button>
      {result&&<div style={{marginTop:16}}><p><b>Batch {result.batchId}</b></p>
        {result.created.map(c=><p key={c.trackingId}>Row {c.row}: created <b>{c.trackingId}</b></p>)}
        {result.errors.map((e,i)=><p key={i} style={{color:'var(--red)'}}>Row {e.row}: {e.error}</p>)}</div>}
    </Card>
    <div className="grid grid-2">
      <Card title="API keys">
        {integrations.data?.apiKeys.map(k=><p key={k.id}><b>{k.name}</b> · {k.prefix}… · {k.active?'active':'inactive'}</p>)}
        <div className="toolbar"><input className="input grow" value={keyName} onChange={e=>setKeyName(e.target.value)} aria-label="API key name"/>
          <button className="btn" onClick={async()=>{const d=await api('/integrations/api-keys',{method:'POST',body:{name:keyName}});setNewKey(d.apiKey);integrations.reload()}}>Generate key</button></div>
        {newKey&&<p className="small" style={{wordBreak:'break-all'}}><b>Shown once:</b> {newKey}</p>}
      </Card>
      <Card title="Webhooks">
        {integrations.data?.webhooks.map(w=><p key={w.id}>{w.url}<br/><span className="muted small">{w.events.join(', ')}</span></p>)}
        <div className="toolbar"><input className="input grow" value={hook} onChange={e=>setHook(e.target.value)} aria-label="Webhook URL"/>
          <button className="btn" onClick={async()=>{try{await api('/integrations/webhooks',{method:'POST',body:{url:hook,events:['shipment.status','shipment.delivered']}});toast('Webhook saved');integrations.reload()}catch(e){toast(e.message,'error')}}}>Save webhook</button></div>
        <p className="muted small">Webhook delivery worker activates when a public HTTPS endpoint + signing secret are configured.</p>
      </Card>
    </div>
    <Card title="COD settlements"><DataTable rows={data.settlements} columns={[
      {key:'id',title:'Settlement',render:r=>r.id.slice(0,14)},{key:'amount',title:'Amount',render:r=>fmtPKR(r.amount)},
      {key:'status',title:'Status',render:r=><Badge value={r.status}/>},{key:'createdAt',title:'At',render:r=>fmtDate(r.createdAt)}]}/></Card>
  </div>;
}
