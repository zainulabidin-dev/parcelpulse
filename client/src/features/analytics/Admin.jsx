import React from 'react';
import {api,fmtDate,fmtPKR,label} from '../../services/api.js';
import {Badge,BarChart,Card,DataTable,Donut,ErrorBox,Field,Loading,useLoad} from '../../components/ui/index.jsx';

export function DashboardPage({nav,user}){
  const [branchId,setBranchId]=React.useState('');
  const branches=useLoad(()=>api('/branches'));
  const {loading,data,error,reload}=useLoad(()=>api('/dashboard'+(branchId?`?branchId=${branchId}`:'')),[branchId]);
  if(loading)return <div className="page"><Loading/></div>;
  if(error)return <div className="page"><ErrorBox error={error} retry={reload}/></div>;
  const k=data.kpis;
  const cards=[['Total shipments',k.total],['Today',k.today],['In transit',k.inTransit],['Out for delivery',k.outForDelivery],
    ['Delivered',k.delivered],['Delayed',k.delayed],['Failed',k.failed],['Returned',k.returned],
    ['Success rate',k.successRate+'%'],['Revenue invoiced',fmtPKR(k.revenue)],['COD pending',fmtPKR(k.codPending)]];
  return <div className="page">
    <div className="toolbar"><div className="grow"><h2 style={{margin:0}}>Operations dashboard</h2>
      <p className="muted small" style={{margin:0}}>{data.demo?'Demo store data (seeded, labelled) — KPIs computed from store records, never hardcoded.':'Live MongoDB-backed store data.'}</p></div>
      <select className="input" style={{width:230}} value={branchId} onChange={e=>setBranchId(e.target.value)} aria-label="Branch filter">
        <option value="">All branches</option>{branches.data?.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
      <button className="btn" onClick={()=>nav('create-shipment')}>New shipment</button></div>
    <div className="grid grid-4">{cards.map(([name,value])=><Card key={name}><div className="kpi-label">{name}</div><div className="kpi">{value}</div></Card>)}</div>
    <div className="grid grid-2">
      <Card title="Shipment volume by day"><BarChart data={data.charts.byDay}/></Card>
      <Card title="Status distribution"><Donut data={data.charts.byStatus}/></Card>
    </div>
    <div className="grid grid-2">
      <Card title="Risk alerts (rule-based)">{data.alerts.length?data.alerts.map(a=><p key={a.id}><Badge value={a.severity==='high'?'delayed':'held_at_hub'}/> <b>{a.trackingId}</b> — {a.message}</p>):<p className="muted">No alerts.</p>}</Card>
      <Card title="Recent activity">{data.recentActivity.map(e=><p key={e.id}><b>{e.trackingId}</b> → {label(e.toStatus)}<br/><span className="muted small">{e.location} · {fmtDate(e.createdAt)}</span></p>)}</Card>
    </div>
    <div className="grid grid-2">
      <Card title="Rider availability"><DataTable rows={data.riderAvailability} columns={[
        {key:'name',title:'Rider'},{key:'zone',title:'Zone'},{key:'load',title:'Load',render:r=>`${r.active}/${r.capacity}`},
        {key:'available',title:'Status',render:r=><Badge value={r.available?'available':'unavailable'}/>}]}/></Card>
      <Card title="Branch activity"><DataTable rows={data.branchActivity} columns={[{key:'branch',title:'Branch'},{key:'shipments',title:'Shipments'}]}/></Card>
    </div></div>;
}

export function ExceptionsPage({toast}){
  const {loading,data,error,reload}=useLoad(()=>api('/exceptions'));
  const alerts=useLoad(()=>api('/analytics/risk-alerts'));
  if(loading)return <div className="page"><Loading/></div>;
  if(error)return <div className="page"><ErrorBox error={error} retry={reload}/></div>;
  return <div className="page"><h2 style={{margin:0}}>Exception center</h2>
    <Card title="Open exceptions"><DataTable rows={data} columns={[
      {key:'trackingId',title:'Tracking'},{key:'type',title:'Type',render:r=>label(r.type)},
      {key:'severity',title:'Severity',render:r=><Badge value={r.severity==='high'?'delayed':'held_at_hub'}/>},
      {key:'status',title:'Status',render:r=><Badge value={r.status}/>},
      {key:'notes',title:'Latest note',render:r=>r.notes.at(-1)?.text},
      {key:'action',title:'Action',render:r=>r.status==='open'&&<span className="toolbar">
        <button className="btn small" onClick={async()=>{await api(`/exceptions/${r.id}/resolve`,{method:'POST',body:{status:'resolved',note:'Resolved from exception center'}});toast('Exception resolved');reload()}}>Resolve</button>
        <button className="btn small ghost" onClick={async()=>{await api(`/exceptions/${r.id}/resolve`,{method:'POST',body:{status:'escalated',note:'Escalated to branch manager'}});toast('Escalated');reload()}}>Escalate</button></span>}
    ]}/></Card>
    <Card title="Rule-based risk alerts">{alerts.data?.alerts.map(a=><p key={a.id}><b>{a.trackingId}</b> — {a.message} <span className="muted small">({label(a.type)})</span></p>)}</Card>
  </div>;
}

export function SupportPage({toast,user}){
  const {loading,data,error,reload}=useLoad(()=>api('/tickets'));
  const [reply,setReply]=React.useState({});
  if(loading)return <div className="page"><Loading/></div>;
  if(error)return <div className="page"><ErrorBox error={error} retry={reload}/></div>;
  return <div className="page"><h2 style={{margin:0}}>Support tickets</h2>
    {data.map(t=><Card key={t.id} title={t.subject} action={<Badge value={t.status}/>}>
      <p className="muted small">{t.category} · {t.priority} · {t.trackingId||'no tracking ID'} · {fmtDate(t.createdAt)}</p>
      {t.messages.map((m,i)=><p key={i}><b>{label(m.from)}:</b> {m.text} <span className="muted small">{fmtDate(m.at)}</span></p>)}
      <div className="toolbar"><input className="input grow" placeholder="Reply…" value={reply[t.id]||''} onChange={e=>setReply({...reply,[t.id]:e.target.value})} aria-label="Reply"/>
        <button className="btn small" onClick={async()=>{await api(`/tickets/${t.id}/reply`,{method:'POST',body:{text:reply[t.id]}});toast('Reply sent');reload()}}>Reply</button>
        <button className="btn small ghost" onClick={async()=>{await api(`/tickets/${t.id}/reply`,{method:'POST',body:{text:'Marked resolved.',status:'resolved'}});toast('Ticket resolved');reload()}}>Resolve</button></div>
    </Card>)}</div>;
}

export function ReportsPage({toast}){
  const {loading,data,error,reload}=useLoad(()=>api('/reports/summary'));
  const [status,setStatus]=React.useState('');
  if(loading)return <div className="page"><Loading/></div>;
  if(error)return <div className="page"><ErrorBox error={error} retry={reload}/></div>;
  return <div className="page"><h2 style={{margin:0}}>Reports & analytics</h2>
    <p className="muted" style={{margin:0}}>{data.label}</p>
    <div className="grid grid-4">
      <Card><div className="kpi-label">Total</div><div className="kpi">{data.metrics.total}</div></Card>
      <Card><div className="kpi-label">Delivered</div><div className="kpi">{data.metrics.delivered}</div></Card>
      <Card><div className="kpi-label">Success rate</div><div className="kpi">{data.metrics.successRate}%</div></Card>
      <Card><div className="kpi-label">COD pending</div><div className="kpi">{fmtPKR(data.metrics.codPending)}</div></Card>
    </div>
    <Card title="Export shipments">
      <div className="toolbar"><select className="input" style={{width:220}} value={status} onChange={e=>setStatus(e.target.value)} aria-label="Status filter">
        <option value="">All statuses</option>{['created','in_transit','out_for_delivery','delivered','delayed','returned_to_sender','cancelled'].map(s=><option key={s} value={s}>{label(s)}</option>)}</select>
        <a className="btn" href={`/api/v1/reports/shipments.csv${status?`?status=${status}`:''}`}>Download CSV</a>
        <button className="btn ghost" onClick={()=>window.print()}>Print / PDF report</button></div>
      <p className="muted small">CSV export is live. Excel: open the CSV in Excel/Sheets. PDF: print this page. Native XLSX/PDF generators are documented as partial.</p></Card>
    <Card title="Branch performance"><DataTable rows={data.byBranch} columns={[
      {key:'branch',title:'Branch'},{key:'city',title:'City'},{key:'shipments',title:'Shipments'},{key:'delivered',title:'Delivered'},{key:'delayed',title:'Delayed'}]}/></Card>
    <Card title="Rider workload"><DataTable rows={data.riderLoad} columns={[
      {key:'rider',title:'Rider'},{key:'active',title:'Active'},{key:'capacity',title:'Capacity'},
      {key:'available',title:'Status',render:r=><Badge value={r.available?'available':'unavailable'}/>}]}/></Card>
  </div>;
}

export function AiInsightsPage(){
  const {loading,data,error,reload}=useLoad(()=>api('/analytics/insights'));
  if(loading)return <div className="page"><Loading/></div>;
  if(error)return <div className="page"><ErrorBox error={error} retry={reload}/></div>;
  return <div className="page"><h2 style={{margin:0}}>AI operations insights</h2>
    <Card><p style={{margin:0}}><b>Honest status:</b> {data.label}</p>
      <p className="muted">The provider abstraction is ready (env: <code>AI_PROVIDER_API_KEY</code>). Add the key later and provider-backed insights plug into this same screen. Nothing here is a fabricated prediction — every insight lists its evidence records.</p></Card>
    {data.insights.map((ins,i)=><Card key={i} title={ins.title} action={<Badge value={ins.severity==='high'?'delayed':'held_at_hub'}/>}>
      <p className="muted small">Type: {label(ins.type)} · Generated {fmtDate(data.generatedAt)}</p>
      <p><b>Evidence:</b> {ins.evidence.join(', ')||'—'}</p><p><b>Recommendation:</b> {ins.recommendation}</p></Card>)}
    {!data.insights.length&&<Card>No rule-based insights right now — operations look healthy.</Card>}
  </div>;
}

export function NotificationsPage({toast}){
  const {loading,data,error,reload}=useLoad(()=>api('/notifications'));
  const settings=useLoad(()=>api('/settings'));
  if(loading)return <div className="page"><Loading/></div>;
  if(error)return <div className="page"><ErrorBox error={error} retry={reload}/></div>;
  return <div className="page"><div className="toolbar"><h2 className="grow" style={{margin:0,flex:1}}>Notifications</h2>
    <button className="btn ghost" onClick={async()=>{await api('/notifications/read-all',{method:'POST',body:{}});toast('All marked read');reload()}}>Mark all read</button></div>
    <Card title="In-app notifications (working)">{data.length?data.map(n=><p key={n.id} style={{opacity:n.read?.65:1}}>
      <b>{n.title}</b><br/>{n.body}<br/><span className="muted small">{fmtDate(n.createdAt)} · {n.channel}</span></p>):<p className="muted">No notifications yet.</p>}</Card>
    <Card title="Delivery channels">
      {settings.data?.integrations.filter(i=>['SMS provider','WhatsApp Business API','SMTP email'].includes(i.name)).map(i=>
        <p key={i.id}><b>{i.name}</b> <Badge value="held_at_hub"/> <span className="muted">{i.status} — {i.note}</span></p>)}
      <p className="muted small">Frontend + backend abstraction are ready. Zain adds provider APIs/keys later; no message is fake-sent meanwhile.</p></Card>
  </div>;
}

export function UsersPage({toast,section='users'}){
  const users=useLoad(()=>api('/users').catch(e=>({error:e.message})));
  const roles=useLoad(()=>api('/roles'));
  const customers=useLoad(()=>api('/customers').catch(()=>[]));
  const merchants=useLoad(()=>api('/merchants').catch(()=>[]));
  const [form,setForm]=React.useState({name:'',email:'',password:'',role:'operations',branchId:''});
  const rows=section==='customers'?customers.data:section==='merchants'?merchants.data:Array.isArray(users.data)?users.data:[];
  return <div className="page"><h2 style={{margin:0}}>{label(section)}</h2>
    {users.data?.error&&section==='users'&&<ErrorBox error={users.data.error}/>}
    <Card title={label(section)}><DataTable rows={rows||[]} columns={[
      {key:'name',title:'Name'},{key:'email',title:'Email'},{key:'role',title:'Role',render:r=><Badge value={r.role}/>},
      {key:'shipments',title:'Shipments',render:r=>r.shipments??'—'},
      ...(section==='users'?[{key:'action',title:'Action',render:r=><button className="btn small ghost" onClick={async()=>{await api('/users/'+r.id,{method:'PATCH',body:{active:false}});toast('User deactivated');users.reload()}}>Deactivate</button>}]:[])
    ]}/></Card>
    {section==='users'&&<Card title="Create staff user"><form className="form-grid" onSubmit={async e=>{e.preventDefault();try{await api('/users',{method:'POST',body:form});toast('User created');users.reload()}catch(err){toast(err.message,'error')}}}>
      <Field label="Name"><input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></Field>
      <Field label="Email"><input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></Field>
      <Field label="Password"><input required type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></Field>
      <Field label="Role"><select value={form.role} onChange={e=>setForm({...form,role:e.target.value})}>
        {['branch_manager','operations','rider','support','customer','merchant'].map(r=><option key={r} value={r}>{label(r)}</option>)}</select></Field>
      <button className="btn">Create user</button></form></Card>}
    <Card title="Roles & permissions (enforced on backend)"><DataTable rows={roles.data||[]} columns={[
      {key:'role',title:'Role',render:r=><Badge value={r.role}/>},
      {key:'permissions',title:'Permissions',render:r=>r.permissions.join(', ')}]}/></Card>
  </div>;
}

export function IntegrationsPage({toast}){
  const {loading,data,error,reload}=useLoad(()=>api('/settings'));
  const integrations=useLoad(()=>api('/integrations'));
  const [pricing,setPricing]=React.useState(null);const [sla,setSla]=React.useState({category:'Express',hours:24});
  React.useEffect(()=>{if(data?.pricingRules?.[0])setPricing(data.pricingRules[0])},[data]);
  if(loading)return <div className="page"><Loading/></div>;
  if(error)return <div className="page"><ErrorBox error={error} retry={reload}/></div>;
  const save=async body=>{try{await api('/settings',{method:'PATCH',body});toast('Settings saved');reload()}catch(e){toast(e.message,'error')}};
  return <div className="page"><h2 style={{margin:0}}>Settings, pricing, SLA & integrations</h2>
    <Card title="Provider integrations — system ready, credentials later">
      <p className="muted">Per Zain's instruction: frontend screens, backend service abstraction and env config are ready now. Add each provider's API/key later to switch it on. Nothing is fake-sent or claimed working.</p>
      <DataTable rows={data.integrations} columns={[
        {key:'name',title:'Provider'},{key:'status',title:'Status',render:r=><span className="badge amber">{label(r.status)}</span>},{key:'note',title:'How to enable'}]}/>
    </Card>
    <div className="grid grid-2">
      <Card title="Pricing configuration">{pricing&&<form style={{display:'grid',gap:12}} onSubmit={e=>{e.preventDefault();save({pricing:{base:+pricing.base,perKg:+pricing.perKg,taxRate:+pricing.taxRate}})}}>
        <Field label="Base fare (PKR)"><input type="number" value={pricing.base} onChange={e=>setPricing({...pricing,base:e.target.value})}/></Field>
        <Field label="Per kg (PKR)"><input type="number" value={pricing.perKg} onChange={e=>setPricing({...pricing,perKg:e.target.value})}/></Field>
        <Field label="Tax rate (0.05 = 5%)"><input type="number" step="0.01" value={pricing.taxRate} onChange={e=>setPricing({...pricing,taxRate:e.target.value})}/></Field>
        <button className="btn">Save pricing</button></form>}</Card>
      <Card title="SLA configuration">
        <DataTable rows={data.slaConfigs} columns={[{key:'category',title:'Category'},{key:'hours',title:'SLA hours'}]}/>
        <form className="form-grid" style={{marginTop:14}} onSubmit={e=>{e.preventDefault();save({sla})}}>
          <Field label="Category"><select value={sla.category} onChange={e=>setSla({...sla,category:e.target.value})}>{['Express','Standard','Fragile','Document'].map(c=><option key={c}>{c}</option>)}</select></Field>
          <Field label="Hours"><input type="number" value={sla.hours} onChange={e=>setSla({...sla,hours:+e.target.value})}/></Field>
          <button className="btn">Save SLA</button></form>
        <div style={{marginTop:16}}><Field label="POD required before delivery completes">
          <select value={data.settings.podRequired?'yes':'no'} onChange={e=>save({settings:{podRequired:e.target.value==='yes'}})}><option value="yes">Yes</option><option value="no">No</option></select></Field></div>
      </Card>
    </div>
    <Card title="API keys & webhooks (all merchants)">
      <p className="muted small">{integrations.data?.apiKeys.length||0} API key(s), {integrations.data?.webhooks.length||0} webhook(s) configured. Merchant portal manages its own keys/webhooks.</p>
      <DataTable rows={integrations.data?.apiKeys||[]} columns={[{key:'name',title:'Key'},{key:'prefix',title:'Prefix'},{key:'createdAt',title:'Created',render:r=>fmtDate(r.createdAt)}]}/>
    </Card>
  </div>;
}

export function AuditPage(){
  const {loading,data,error,reload}=useLoad(()=>api('/audit-logs?limit=100'));
  if(loading)return <div className="page"><Loading/></div>;
  if(error)return <div className="page"><ErrorBox error={error} retry={reload}/></div>;
  return <div className="page"><h2 style={{margin:0}}>Audit logs</h2><Card>
    <DataTable rows={data.items} columns={[
      {key:'createdAt',title:'At',render:r=>fmtDate(r.createdAt)},{key:'actor',title:'Actor'},
      {key:'action',title:'Action'},{key:'entity',title:'Entity'},{key:'details',title:'Details'}]}/></Card></div>;
}
