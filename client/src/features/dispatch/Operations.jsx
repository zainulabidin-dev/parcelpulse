import React from 'react';
import {api,fmtDate,fmtPKR,label} from '../../services/api.js';
import {Badge,Card,DataTable,ErrorBox,Field,Loading,useLoad} from '../../components/ui/index.jsx';

export function DispatchPage({nav,toast}){
  const {loading,data,error,reload}=useLoad(()=>api('/dispatch/queue'));
  const [selected,setSelected]=React.useState({});
  if(loading)return <div className="page"><Loading/></div>;
  if(error)return <div className="page"><ErrorBox error={error} retry={reload}/></div>;
  const assign=async s=>{const riderId=selected[s.id]||data.riders.find(r=>r.available)?.id;
    try{await api(`/shipments/${s.id}/assign-rider`,{method:'POST',body:{riderId}});toast(`${s.trackingId} assigned`);reload()}catch(e){toast(e.message,'error')}};
  const plan=async riderId=>{try{const p=await api('/dispatch/route-plan',{method:'POST',body:{riderId}});toast(`Route plan: ${p.stops.length} stop(s). ${p.method}`)}catch(e){toast(e.message,'error')}};
  return <div className="page"><h2 style={{margin:0}}>Dispatch center</h2><p className="muted" style={{margin:0}}>{data.label}</p>
    <Card title="Rider availability & workload"><DataTable rows={data.riders} columns={[
      {key:'name',title:'Rider'},{key:'zone',title:'Zone'},{key:'load',title:'Active / capacity',render:r=>`${r.load} / ${r.capacity}`},
      {key:'available',title:'Status',render:r=><Badge value={r.available?'available':'unavailable'}/>},
      {key:'score',title:'Heuristic score',render:r=>Math.round(r.score)},
      {key:'plan',title:'Route',render:r=><button className="btn small ghost" onClick={()=>plan(r.id)}>Plan stops</button>}
    ]}/></Card>
    <Card title={`Pending dispatch queue (${data.queue.length})`}><DataTable rows={data.queue} columns={[
      {key:'trackingId',title:'Tracking',render:r=><b>{r.trackingId}</b>},
      {key:'route',title:'Route',render:r=>`${r.sender.city} → ${r.receiver.city}`},
      {key:'priority',title:'Priority'},{key:'status',title:'Status',render:r=><Badge value={r.status}/>},
      {key:'rider',title:'Assign rider',render:r=><span className="toolbar"><select className="input" style={{width:190}} value={selected[r.id]||''} onChange={e=>setSelected({...selected,[r.id]:e.target.value})} aria-label="Select rider">
        <option value="">Suggested rider</option>{data.riders.map(x=><option key={x.id} value={x.id} disabled={!x.available}>{x.name} ({x.load}/{x.capacity})</option>)}</select>
        <button className="btn small" onClick={()=>assign(r)}>Assign</button></span>}
    ]}/></Card></div>;
}

export function RidersPage({toast}){
  const {loading,data,error,reload}=useLoad(()=>api('/riders'));
  const branches=useLoad(()=>api('/branches'));
  const [form,setForm]=React.useState({name:'',branchId:'br_lhr',phone:'',vehicle:'',zone:'',capacity:20});
  if(loading)return <div className="page"><Loading/></div>;
  if(error)return <div className="page"><ErrorBox error={error} retry={reload}/></div>;
  return <div className="page"><h2 style={{margin:0}}>Riders</h2>
    <Card title="All riders"><DataTable rows={data} columns={[
      {key:'name',title:'Rider'},{key:'zone',title:'Zone'},{key:'vehicle',title:'Vehicle'},
      {key:'active',title:'Active'},{key:'delivered',title:'Delivered'},{key:'successRate',title:'Success',render:r=>r.successRate+'%'},
      {key:'cod',title:'COD collected',render:r=>fmtPKR(r.codCollected)},
      {key:'available',title:'Availability',render:r=><button className="btn small ghost" onClick={async()=>{await api('/riders/'+r.id,{method:'PATCH',body:{available:!r.available}});toast('Availability updated');reload()}}>{r.available?'Available':'Unavailable'}</button>}
    ]}/></Card>
    <Card title="Add rider"><form className="form-grid" onSubmit={async e=>{e.preventDefault();try{await api('/riders',{method:'POST',body:form});toast('Rider added');reload()}catch(err){toast(err.message,'error')}}}>
      <Field label="Name"><input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></Field>
      <Field label="Branch"><select value={form.branchId} onChange={e=>setForm({...form,branchId:e.target.value})}>{branches.data?.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
      <Field label="Phone"><input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></Field>
      <Field label="Vehicle"><input value={form.vehicle} onChange={e=>setForm({...form,vehicle:e.target.value})}/></Field>
      <Field label="Zone"><input value={form.zone} onChange={e=>setForm({...form,zone:e.target.value})}/></Field>
      <Field label="Capacity"><input type="number" value={form.capacity} onChange={e=>setForm({...form,capacity:+e.target.value})}/></Field>
      <button className="btn">Add rider</button></form></Card></div>;
}

export function BranchesPage({toast}){
  const branches=useLoad(()=>api('/branches'));const hubs=useLoad(()=>api('/hubs'));
  const [form,setForm]=React.useState({name:'',city:'',code:'',address:''});
  return <div className="page"><h2 style={{margin:0}}>Branches & hubs</h2>
    {branches.loading?<Loading/>:<div className="grid grid-2">{branches.data.map(b=><Card key={b.id} title={`${b.name} (${b.code})`}>
      <p className="muted">{b.address}<br/>Manager: {b.manager||'—'} · {b.hours} · {b.phone}</p>
      <div className="toolbar"><Badge value="active"/><span>{b.shipments} shipments</span><span>{b.riders} riders</span><span>{b.staff} staff</span>{b.demo&&<span className="muted small">Demo branch</span>}</div>
    </Card>)}</div>}
    <Card title="Sorting hubs">{hubs.loading?<Loading/>:<DataTable rows={hubs.data} columns={[
      {key:'name',title:'Hub'},{key:'branch',title:'Branch'},{key:'code',title:'Code'},{key:'capacity',title:'Capacity'},
      {key:'incoming',title:'Incoming'},{key:'outgoing',title:'Outgoing'}]}/>}</Card>
    <Card title="Create branch"><form className="form-grid" onSubmit={async e=>{e.preventDefault();try{await api('/branches',{method:'POST',body:form});toast('Branch created');branches.reload();hubs.reload()}catch(err){toast(err.message,'error')}}}>
      {['name','city','code','address'].map(f=><Field key={f} label={label(f)}><input required={f!=='address'} value={form[f]} onChange={e=>setForm({...form,[f]:e.target.value})}/></Field>)}
      <button className="btn">Create branch + hub</button></form></Card></div>;
}

export function WarehousePage({toast}){
  const {loading,data,error,reload}=useLoad(()=>api('/warehouses'));
  const shipments=useLoad(()=>api('/shipments?limit=100'));
  const branches=useLoad(()=>api('/branches'));
  const [scan,setScan]=React.useState({trackingId:'PP260106PK',scanType:'arrived_origin_hub',location:'',method:'manual-entry'});
  const [transfer,setTransfer]=React.useState({fromBranchId:'br_lhr',toBranchId:'br_isb',shipmentIds:[]});
  if(loading)return <div className="page"><Loading/></div>;
  if(error)return <div className="page"><ErrorBox error={error} retry={reload}/></div>;
  return <div className="page"><h2 style={{margin:0}}>Warehouse operations</h2>
    <div className="grid grid-2">
      <Card title="Parcel scanning"><p className="muted small">Scan by typing/pasting a tracking ID (camera barcode scanning uses the same endpoint). Duplicate scans within 60s are blocked; valid scans advance the lifecycle.</p>
        <form style={{display:'grid',gap:14}} onSubmit={async e=>{e.preventDefault();try{const d=await api('/scanning/scan',{method:'POST',body:scan});toast(d.statusChanged?`Scanned: now ${label(d.shipment.status)}`:'Scan recorded (no status change)');reload()}catch(err){toast(err.message,'error')}}}>
          <Field label="Tracking ID"><input required value={scan.trackingId} onChange={e=>setScan({...scan,trackingId:e.target.value})}/></Field>
          <Field label="Scan type"><select value={scan.scanType} onChange={e=>setScan({...scan,scanType:e.target.value})}>
            {['picked_up','arrived_origin_hub','departed_origin_hub','in_transit','arrived_destination_hub','out_for_delivery','held_at_hub'].map(s=><option key={s} value={s}>{label(s)}</option>)}</select></Field>
          <Field label="Location"><input value={scan.location} onChange={e=>setScan({...scan,location:e.target.value})} placeholder="Hub name"/></Field>
          <button className="btn">Record scan</button></form></Card>
      <Card title="Hub-to-hub transfer + manifest">
        <form style={{display:'grid',gap:14}} onSubmit={async e=>{e.preventDefault();try{const d=await api('/transfers',{method:'POST',body:transfer});toast(`Manifest ${d.manifest.code} created`);reload()}catch(err){toast(err.message,'error')}}}>
          <Field label="From branch"><select value={transfer.fromBranchId} onChange={e=>setTransfer({...transfer,fromBranchId:e.target.value})}>{branches.data?.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
          <Field label="To branch"><select value={transfer.toBranchId} onChange={e=>setTransfer({...transfer,toBranchId:e.target.value})}>{branches.data?.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
          <Field label="Shipments (Ctrl/Cmd-click)"><select multiple size="6" value={transfer.shipmentIds} onChange={e=>setTransfer({...transfer,shipmentIds:[...e.target.selectedOptions].map(o=>o.value)})}>
            {shipments.data?.items.map(s=><option key={s.id} value={s.id}>{s.trackingId} — {label(s.status)}</option>)}</select></Field>
          <button className="btn">Create transfer + manifest</button></form></Card>
    </div>
    <Card title="Warehouses"><DataTable rows={data.warehouses} columns={[{key:'name',title:'Warehouse'},{key:'code',title:'Code'},{key:'zones',title:'Zones',render:r=>r.zones.join(', ')}]}/></Card>
    <div className="grid grid-2">
      <Card title="Recent scans"><DataTable rows={data.scans.slice(0,12)} columns={[{key:'trackingId',title:'Tracking'},{key:'scanType',title:'Scan',render:r=>label(r.scanType)},{key:'location',title:'Location'},{key:'createdAt',title:'At',render:r=>fmtDate(r.createdAt)}]}/></Card>
      <Card title="Manifests"><DataTable rows={data.manifests} columns={[{key:'code',title:'Manifest'},{key:'status',title:'Status',render:r=><Badge value={r.status}/>},{key:'count',title:'Parcels',render:r=>r.shipmentIds.length},{key:'createdAt',title:'Created',render:r=>fmtDate(r.createdAt)}]}/></Card>
    </div></div>;
}
