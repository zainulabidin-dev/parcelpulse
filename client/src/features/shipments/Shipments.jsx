import React from 'react';
import JsBarcode from 'jsbarcode';
import {Plus,Printer,Search} from 'lucide-react';
import {api,fmtDate,fmtPKR,label} from '../../services/api.js';
import {Badge,Card,DataTable,Empty,ErrorBox,Field,Loading,Modal,useLoad} from '../../components/ui/index.jsx';
import RouteMap from '../../components/maps/RouteMap.jsx';

export function ShipmentsPage({nav,user,toast}){
  const [q,setQ]=React.useState('');const [status,setStatus]=React.useState('');
  const {loading,data,error,reload}=useLoad(()=>api(`/shipments?limit=100&q=${encodeURIComponent(q)}&status=${status}`),[q,status]);
  return <div className="page">
    <div className="toolbar"><div className="grow"><h2 style={{margin:0}}>Shipments</h2><p className="muted small" style={{margin:0}}>Real records from the store. Click a row for detail, lifecycle and label.</p></div>
      <button className="btn" onClick={()=>nav('create-shipment')}><Plus size={17}/> Create shipment</button></div>
    <Card><div className="toolbar" style={{marginBottom:16}}>
      <input className="input grow" placeholder="Search tracking ID, receiver, city…" value={q} onChange={e=>setQ(e.target.value)} aria-label="Search shipments"/>
      <select className="input" style={{width:220}} value={status} onChange={e=>setStatus(e.target.value)} aria-label="Filter by status">
        <option value="">All statuses</option>{['created','pickup_scheduled','picked_up','arrived_origin_hub','in_transit','arrived_destination_hub','out_for_delivery','delivered','delayed','delivery_failed','held_at_hub','returned_to_sender','cancelled'].map(s=><option key={s} value={s}>{label(s)}</option>)}
      </select></div>
      {loading?<Loading/>:error?<ErrorBox error={error} retry={reload}/>:
      <DataTable rows={data.items} onRow={row=>nav('shipment-detail',row.id)} columns={[
        {key:'trackingId',title:'Tracking',render:r=><b>{r.trackingId}</b>},
        {key:'route',title:'Route',render:r=>`${r.sender.city} → ${r.receiver.city}`},
        {key:'receiver',title:'Receiver',render:r=>r.receiver.name},
        {key:'category',title:'Category'},
        {key:'status',title:'Status',render:r=><Badge value={r.status}/>},
        {key:'cod',title:'COD',render:r=>r.codAmount?fmtPKR(r.codAmount):'-'},
        {key:'price',title:'Price',render:r=>fmtPKR(r.price.total)},
        {key:'eta',title:'ETA',render:r=>fmtDate(r.eta.eta)}
      ]}/>}
    </Card></div>;
}

export function CreateShipmentPage({nav,toast}){
  const branches=useLoad(()=>api('/branches'));
  const [step,setStep]=React.useState(1);
  const [form,setForm]=React.useState({sender:{name:'',phone:'',address:'',city:'Lahore'},receiver:{name:'',phone:'',address:'',city:'Karachi'},
    originBranchId:'br_lhr',destinationBranchId:'br_khi',category:'Standard',priority:'Normal',codAmount:0,insurance:0,instructions:'',pickupDate:'',
    packages:[{type:'Box',weight:1.5,length:30,width:22,height:14,handling:'Standard'}]});
  const [quote,setQuote]=React.useState(null);const [busy,setBusy]=React.useState(false);
  const set=(path,value)=>setForm(f=>{const copy=structuredClone(f);const keys=path.split('.');let obj=copy;keys.slice(0,-1).forEach(k=>obj=obj[k]);obj[keys.at(-1)]=value;return copy});
  const getQuote=async()=>{try{setQuote(await api('/pricing/quote',{method:'POST',body:form}))}catch(e){toast(e.message,'error')}};
  React.useEffect(()=>{getQuote()},[form.packages,form.category,form.priority,form.codAmount]);
  const submit=async()=>{setBusy(true);try{const s=await api('/shipments',{method:'POST',body:form});toast(`Shipment ${s.trackingId} created`);nav('shipment-detail',s.id)}catch(e){toast(e.message,'error')}setBusy(false)};
  const person=(key,title)=><Card title={title}><div className="form-grid">
    {['name','phone','address','city'].map(f=><Field key={f} label={label(f)}><input required value={form[key][f]} onChange={e=>set(`${key}.${f}`,e.target.value)}/></Field>)}
  </div></Card>;
  return <div className="page"><h2 style={{margin:0}}>Create shipment</h2>
    <div className="toolbar">{[1,2,3].map(n=><button key={n} className={`btn small ${step===n?'':'ghost'}`} onClick={()=>setStep(n)}>Step {n}: {['People','Parcel & service','Review'][n-1]}</button>)}</div>
    {step===1&&<div className="grid grid-2">{person('sender','Sender')}{person('receiver','Receiver')}</div>}
    {step===2&&<div className="grid" style={{gap:24}}><Card title="Route & service"><div className="form-grid">
      <Field label="Origin branch"><select value={form.originBranchId} onChange={e=>set('originBranchId',e.target.value)}>{branches.data?.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
      <Field label="Destination branch"><select value={form.destinationBranchId} onChange={e=>set('destinationBranchId',e.target.value)}>{branches.data?.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
      <Field label="Category"><select value={form.category} onChange={e=>set('category',e.target.value)}>{['Document','Fragile','Express','Standard'].map(x=><option key={x}>{x}</option>)}</select></Field>
      <Field label="Priority"><select value={form.priority} onChange={e=>set('priority',e.target.value)}>{['Normal','High','Urgent'].map(x=><option key={x}>{x}</option>)}</select></Field>
      <Field label="COD amount (PKR)"><input type="number" min="0" value={form.codAmount} onChange={e=>set('codAmount',+e.target.value)}/></Field>
      <Field label="Pickup date"><input type="date" value={form.pickupDate} onChange={e=>set('pickupDate',e.target.value)}/></Field>
      <Field label="Delivery instructions"><input value={form.instructions} onChange={e=>set('instructions',e.target.value)}/></Field>
    </div></Card>
    <Card title="Packages" action={<button className="btn small ghost" onClick={()=>setForm(f=>({...f,packages:[...f.packages,{type:'Box',weight:1,length:20,width:20,height:10,handling:'Standard'}]}))}><Plus size={15}/> Add package</button>}>
      {form.packages.map((p,i)=><div key={i} className="form-grid" style={{marginBottom:16}}>
        {['type','weight','length','width','height','handling'].map(f=><Field key={f} label={`${label(f)}${['length','width','height'].includes(f)?' (cm)':f==='weight'?' (kg)':''}`}>
          <input type={f==='type'||f==='handling'?'text':'number'} step="0.1" value={p[f]} onChange={e=>{const pkgs=[...form.packages];pkgs[i]={...pkgs[i],[f]:f==='type'||f==='handling'?e.target.value:+e.target.value};set('packages',pkgs)}}/></Field>)}
        {form.packages.length>1&&<button className="btn small ghost" onClick={()=>set('packages',form.packages.filter((_,k)=>k!==i))}>Remove package {i+1}</button>}
      </div>)}
    </Card></div>}
    {step===3&&<Card title="Review & price">
      <p><b>{form.sender.name}</b> ({form.sender.city}) → <b>{form.receiver.name}</b> ({form.receiver.city}) · {form.category} · {form.priority} · {form.packages.length} package(s)</p>
      {quote?<div className="grid grid-4">
        <div><div className="kpi-label">Billable weight</div><div className="kpi">{quote.billableWeight} kg</div><span className="muted small">Volumetric {quote.volumetricWeight} kg (greater wins)</span></div>
        <div><div className="kpi-label">Freight</div><div className="kpi">{fmtPKR(quote.freight)}</div></div>
        <div><div className="kpi-label">Tax</div><div className="kpi">{fmtPKR(quote.tax)}</div></div>
        <div><div className="kpi-label">Total</div><div className="kpi">{fmtPKR(quote.total)}</div></div>
      </div>:<Loading/>}
    </Card>}
    <div className="toolbar">
      {step>1&&<button className="btn ghost" onClick={()=>setStep(step-1)}>Back</button>}
      {step<3&&<button className="btn" onClick={()=>setStep(step+1)}>Continue</button>}
      {step===3&&<button className="btn" disabled={busy} onClick={submit}>{busy?'Creating…':'Create shipment + invoice'}</button>}
    </div></div>;
}

export function ShipmentDetailPage({id,nav,toast,user}){
  const {loading,data:s,error,reload}=useLoad(()=>api('/shipments/'+id),[id]);
  const [labelData,setLabelData]=React.useState(null);const [note,setNote]=React.useState('');
  const barcodeRef=React.useRef(null);
  React.useEffect(()=>{if(labelData&&barcodeRef.current){try{JsBarcode(barcodeRef.current,labelData.barcode,{format:'CODE128',height:52,displayValue:true})}catch{}}},[labelData]);
  if(loading)return <div className="page"><Loading/></div>;
  if(error)return <div className="page"><ErrorBox error={error} retry={reload}/></div>;
  const act=async(fn,msg)=>{try{await fn();toast(msg);reload()}catch(e){toast(e.message,'error')}};
  return <div className="page">
    <div className="toolbar"><div className="grow"><h2 style={{margin:0}}>{s.trackingId}</h2><p className="muted small" style={{margin:0}}>{s.sender.city} → {s.receiver.city} · {s.category} · {s.priority}{s.demo?' · Demo shipment':''}</p></div>
      <Badge value={s.status}/>
      <button className="btn ghost" onClick={async()=>setLabelData(await api(`/shipments/${s.id}/label`))}><Printer size={16}/> Label / QR / barcode</button>
      <button className="btn ghost" onClick={()=>nav('track',s.trackingId)}>Public tracking</button></div>
    <div className="grid grid-4">
      <Card><div className="kpi-label">Price</div><div className="kpi">{fmtPKR(s.price.total)}</div></Card>
      <Card><div className="kpi-label">COD</div><div className="kpi">{s.codAmount?fmtPKR(s.codAmount):'—'}</div></Card>
      <Card><div className="kpi-label">ETA (baseline)</div><div style={{fontWeight:800,fontSize:20}}>{fmtDate(s.eta.eta)}</div><span className="muted small">{s.eta.basis}</span></Card>
      <Card><div className="kpi-label">Attempts</div><div className="kpi">{s.attempts||0}</div></Card>
    </div>
    <div className="grid grid-2">
      <Card title="Sender / Receiver">
        <p><b>Sender:</b> {s.sender.name}<br/><span className="muted">{s.sender.address} · {s.sender.phone}</span></p>
        <p><b>Receiver:</b> {s.receiver.name}<br/><span className="muted">{s.receiver.address} · {s.receiver.phone}</span></p>
        <p><b>Packages:</b> {s.packages.map(p=>`${p.type} ${p.weight}kg ${p.length}x${p.width}x${p.height}cm`).join('; ')}</p>
        {s.instructions&&<p><b>Instructions:</b> {s.instructions}</p>}
        {s.pod&&<p><b>POD:</b> {s.pod.receiverName} · {fmtDate(s.pod.deliveredAt)}</p>}
      </Card>
      <Card title="Lifecycle actions">
        <p className="muted small">Validated transitions only. Invalid moves are rejected by the backend lifecycle engine.</p>
        <Field label="Note"><input value={note} onChange={e=>setNote(e.target.value)} placeholder="Optional note for timeline"/></Field>
        <div className="toolbar" style={{marginTop:14}}>
          {(s.allowedTransitions||[]).map(t=><button key={t} className="btn small ghost" onClick={()=>act(()=>api(`/shipments/${s.id}/status`,{method:'POST',body:{status:t,note}}),`Status: ${label(t)}`)}>{label(t)}</button>)}
          {!s.allowedTransitions?.length&&<span className="muted">Terminal status — no further transitions.</span>}
        </div>
        <div className="toolbar" style={{marginTop:14}}>
          <button className="btn small ghost" onClick={()=>act(()=>api(`/shipments/${s.id}/reschedule`,{method:'POST',body:{date:new Date(Date.now()+864e5).toISOString().slice(0,10),slot:'14:00-16:00',reason:'Customer requested'}}),'Rescheduled for tomorrow 14:00-16:00')}>Reschedule delivery</button>
          <button className="btn small ghost" onClick={()=>act(()=>api(`/shipments/${s.id}/rate`,{method:'POST',body:{rating:5,comment:'Great delivery'}}),'Thanks for rating 5 stars')}>Rate delivery 5★</button>
        </div>
      </Card>
    </div>
    <div className="grid grid-2">
      <Card title="Timeline"><ol className="timeline">{s.timeline.map(e=><li key={e.id}><b>{label(e.toStatus)}</b>
        <div className="muted small">{e.location} · {fmtDate(e.createdAt)} · {e.actor}{e.note?` · ${e.note}`:''}</div></li>)}</ol></Card>
      <Card title="Route (planned + last scanned)"><RouteMap route={{origin:{name:s.sender.city,lat:31.47,lng:74.31},destination:{name:s.receiver.city,lat:24.85,lng:67.14},note:'Planned route. No live GPS is shown.'}}/></Card>
    </div>
    {labelData&&<Modal title={`Shipping label ${labelData.trackingId}`} onClose={()=>setLabelData(null)}>
      <div className="label-print">
        <h3 style={{marginTop:0}}>ParcelPulse</h3>
        <p><b>From:</b> {labelData.from.name}, {labelData.from.address}</p>
        <p><b>To:</b> {labelData.to.name}, {labelData.to.address}</p>
        <p>{labelData.category} · {labelData.weight} kg {labelData.codAmount?`· COD ${fmtPKR(labelData.codAmount)}`:''}</p>
        <div style={{display:'flex',gap:24,alignItems:'center',flexWrap:'wrap'}}>
          {labelData.qr&&<img src={labelData.qr} alt="QR code" width="120" height="120"/>}
          <svg ref={barcodeRef} aria-label="Barcode"/>
        </div>
      </div>
      <button className="btn" style={{marginTop:16}} onClick={()=>window.print()}><Printer size={16}/> Print label</button>
    </Modal>}
  </div>;
}
