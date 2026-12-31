import React from 'react';
import {Package,Search,Truck,Warehouse,MapPin,CheckCircle2,Boxes,Route,ShieldCheck,BarChart3,Users,Building2,Moon,Sun,ArrowRight,ScanLine,Wallet} from 'lucide-react';
import {api,fmtDate,label} from '../../services/api.js';
import {Badge,Card,Empty,ErrorBox,Loading,useLoad,BarChart} from '../../components/ui/index.jsx';
import RouteMap from '../../components/maps/RouteMap.jsx';
import ExplodedParcel from '../../components/ui/ExplodedParcel.jsx';

export const Brand=()=><span className="brand"><span className="brand-mark"><Package size={22}/></span><span>ParcelPulse<small>Every parcel · Every mile</small></span></span>;
export function PublicNav({nav,theme,setTheme,user}){
  return <header className="public-nav"><a href="#" onClick={e=>{e.preventDefault();nav('home')}} style={{color:'#fff',textDecoration:'none'}}><Brand/></a>
    <nav className="public-links">
      <a href="#" onClick={e=>{e.preventDefault();nav('track')}}>Track</a>
      <a href="#" onClick={e=>{e.preventDefault();nav('services')}}>Services</a>
      <a href="#" onClick={e=>{e.preventDefault();nav('contact')}}>Contact</a>
      <button className="icon-btn" aria-label="Toggle theme" onClick={()=>setTheme(theme==='dark'?'light':'dark')}>{theme==='dark'?<Sun size={18}/>:<Moon size={18}/>}</button>
      {user?<button className="btn keep" onClick={()=>nav('dashboard')}>Open dashboard</button>
        :<><a className="keep" href="#" onClick={e=>{e.preventDefault();nav('login')}}>Login</a>
        <button className="btn keep" onClick={()=>nav('register')}>Get started</button></>}
    </nav></header>;
}
const journey=[['Shipment created',Package],['Pickup scheduled',Truck],['Origin hub',Warehouse],['In transit',Route],['Destination hub',Building2],['Out for delivery',Truck],['Delivered + POD',CheckCircle2]];
export function Landing({nav,toast}){
  const [trackingId,setTrackingId]=React.useState('PP260109PK');
  const stats=useLoad(()=>api('/public/stats'));
  const go=()=>{if(!trackingId.trim())return toast('Enter a tracking ID','error');nav('track',trackingId.trim())};
  return <main>
    <section className="hero">
      <img className="hero-img" src="https://images.pexels.com/photos/4481259/pexels-photo-4481259.jpeg?auto=compress&cs=tinysrgb&w=1600" alt="Parcel hub team sorting packages between warehouse racks"/>
      <div className="hero-shade"/>
      <div className="hero-content">
        <span className="eyebrow"><ScanLine size={15}/> Smart logistics platform</span>
        <h1>Every Parcel Has a Journey. We Make It Visible.</h1>
        <p className="lead">Track shipments, manage deliveries, and connect every mile of your logistics operation through one intelligent platform.</p>
        <div className="track-widget" role="search">
          <input aria-label="Tracking ID" value={trackingId} onChange={e=>setTrackingId(e.target.value)} placeholder="Enter tracking ID e.g. PP260109PK"
            onKeyDown={e=>e.key==='Enter'&&go()}/>
          <button className="btn" onClick={go}><Search size={18}/> Track My Parcel</button>
        </div>
        <p className="small" style={{color:'#B9C8DE'}}>Demo tracking ID pre-filled. Public tracking needs no login and never exposes private contact details.</p>
        <div style={{display:'flex',gap:12,flexWrap:'wrap',marginTop:8}}>
          <button className="btn ghost" style={{color:'#fff',borderColor:'rgba(255,255,255,.5)'}} onClick={()=>nav('services')}>Explore Logistics Platform <ArrowRight size={17}/></button>
        </div>
        <div className="hero-stats">
          <div><b>{stats.data?.totalShipments??'—'}</b><span>Shipments in {stats.data?.demo?'demo store':'store'}</span></div>
          <div><b>{stats.data?.delivered??'—'}</b><span>Delivered</span></div>
          <div><b>{stats.data?.branches??'—'}</b><span>Hubs · {stats.data?.cities?.join(', ')}</span></div>
          <div><b>{stats.data?.riders??'—'}</b><span>Riders</span></div>
        </div>
        {stats.data?.demo&&<p className="small" style={{color:'#FCD34D'}}>Demo mode: seeded demo data, labelled. Connect MongoDB Atlas for production data.</p>}
      </div>
    </section>

    <section className="section">
      <span className="eyebrow">Shipment journey</span><h2>From pickup to proof of delivery</h2>
      <p className="muted" style={{maxWidth:720}}>A validated lifecycle engine moves every parcel through the same accountable stages — every scan, transfer and exception is recorded.</p>
      <div className="journey">{journey.map(([name,Icon])=><div className="journey-step" key={name}><Icon size={24}/><div>{name}</div></div>)}</div>
    </section>

    <section className="section" style={{paddingTop:0}}>
      <div className="grid grid-2">
        <div><span className="eyebrow">Inside the parcel</span><h2>Every layer, tracked</h2>
          <p className="muted">Outer box, protective packaging, shipment label, QR tracking tag and delivery confirmation — one tracking ID ties the whole journey together. Drag the slider to separate the layers.</p>
          <ExplodedParcel/></div>
        <img className="feature-img" src="https://images.pexels.com/photos/4481328/pexels-photo-4481328.jpeg?auto=compress&cs=tinysrgb&w=1600" alt="Warehouse workers organising parcels and pallets"/>
      </div>
    </section>

    <section className="section" style={{paddingTop:0}}>
      <span className="eyebrow">Operations</span><h2>Built for the whole network</h2>
      <div className="grid grid-3">
        {[[Boxes,'Shipment operations','Multi-package shipments, volumetric pricing, QR + barcode labels, manifests and hub scanning.'],
          [Truck,'Dispatch & riders','Heuristic dispatch queue, rider workload, mobile delivery flow, POD signature and COD collection.'],
          [Wallet,'Finance & COD','Invoices, COD collect → reconcile → merchant settlement, refunds and duplicate prevention.'],
          [ShieldCheck,'Roles & security','Super admin, branch manager, ops, rider, support, customer and merchant — backend RBAC on every route.'],
          [BarChart3,'Analytics','KPIs, branch and rider performance, SLA and rule-based risk alerts from real store records.'],
          [Users,'Customer & merchant portals','Saved addresses, pickup requests, bulk CSV shipping, tickets, API keys and webhooks.']]
          .map(([Icon,title,text])=><Card key={title}><Icon size={28} color="#2563EB"/><h3>{title}</h3><p className="muted">{text}</p></Card>)}
      </div>
    </section>

    <section className="section" style={{paddingTop:0}}>
      <div className="grid grid-2">
        <img className="feature-img" src="https://images.pexels.com/photos/4481260/pexels-photo-4481260.jpeg?auto=compress&cs=tinysrgb&w=1600" alt="Hub workers carrying parcels in a warehouse"/>
        <div><span className="eyebrow">Trust, labelled honestly</span><h2>No fake GPS. No fake AI.</h2>
          <p className="muted">Maps show the planned route and last scanned hub. ETA is a labelled baseline estimate. Insights are rule-based analytics from real records until an AI provider key is configured. SMS, WhatsApp and email providers are integration-ready and show “configuration required” until credentials are added — nothing is fake-sent.</p>
          <button className="btn" onClick={()=>nav('register')}>Create customer / merchant account</button></div>
      </div>
    </section>
    <footer className="footer"><Brand/><p>Every Parcel. Every Mile. In Sync.</p>
      <p className="small">Photos: Pexels. Maps: OpenStreetMap contributors. Demo data is labelled demo.</p></footer>
  </main>;
}

export function TrackingPage({nav,initialId='',toast}){
  const [input,setInput]=React.useState(initialId||'PP260109PK');
  const [result,setResult]=React.useState(null);const [error,setError]=React.useState(null);const [loading,setLoading]=React.useState(false);
  const search=async(idv)=>{
    const value=(idv??input).trim();if(!value)return;
    setLoading(true);setError(null);
    try{setResult(await api('/tracking/'+encodeURIComponent(value)))}catch(e){setResult(null);setError(e)}
    setLoading(false);
  };
  React.useEffect(()=>{if(initialId)search(initialId)},[]);
  const progress=result?{created:8,pickup_scheduled:16,picked_up:28,arrived_origin_hub:40,departed_origin_hub:52,in_transit:64,arrived_destination_hub:80,out_for_delivery:92,delivered:100}[result.status]??45:0;
  return <main className="section" style={{paddingTop:120}}>
    <span className="eyebrow">Public tracking</span><h2>Track your parcel</h2>
    <div className="toolbar" style={{marginBottom:24}}>
      <input className="input grow" aria-label="Tracking ID" value={input} onChange={e=>setInput(e.target.value)} placeholder="Tracking ID" onKeyDown={e=>e.key==='Enter'&&search()}/>
      <button className="btn" onClick={()=>search()} disabled={loading}><Search size={17}/> {loading?'Searching…':'Track'}</button>
    </div>
    {error&&<ErrorBox error={error}/>}
    {result&&<div className="grid" style={{gap:24}}>
      <Card title={`${result.trackingId} — ${label(result.status)}`} action={<Badge value={result.status}/>}>
        <div className="progress" aria-label={`Progress ${progress}%`}><i style={{width:progress+'%'}}/></div>
        <div className="grid grid-4" style={{marginTop:20}}>
          <div><div className="kpi-label">Route</div><b>{result.origin} → {result.destination}</b><div className="muted small">{result.originBranch} to {result.destinationBranch}</div></div>
          <div><div className="kpi-label">Last scanned</div><b>{result.lastLocation}</b></div>
          <div><div className="kpi-label">Estimated delivery</div><b>{fmtDate(result.eta.eta)}</b><div className="muted small">{result.eta.basis}</div></div>
          <div><div className="kpi-label">Category</div><b>{result.category} · {result.priority}</b>{result.demo&&<div className="muted small">Demo shipment</div>}</div>
        </div>
        <div className="toolbar" style={{marginTop:20}}>
          <a className="btn ghost" href={`/api/v1/tracking/${result.trackingId}/receipt`} target="_blank" rel="noreferrer">Download / print receipt</a>
          {result.qr&&<img src={result.qr} alt={`QR code for ${result.trackingId}`} width="84" height="84"/>}
          <span className="barcode" aria-label="Barcode value">|||| {result.barcode} ||||</span>
        </div>
        {result.pod&&<p><CheckCircle2 size={17} color="#10B981"/> Delivered to {result.pod.receiverName} on {fmtDate(result.pod.deliveredAt)} {result.pod.hasSignature?'(signature on file)':''}</p>}
      </Card>
      <div className="grid grid-2">
        <Card title="Journey timeline">
          <ol className="timeline">{result.timeline.map((e,i)=><li key={i} className={i===result.timeline.length-1?'done':''}>
            <b>{label(e.status)}</b><div className="muted small">{e.location} · {fmtDate(e.at)}{e.note?` · ${e.note}`:''}</div></li>)}</ol>
        </Card>
        <Card title="Route map"><RouteMap route={result.route}/></Card>
      </div>
      <Card title="Packages">{result.packages.map((p,i)=><p key={i}>{p.type} · {p.weight} kg · {p.dimensions} · {p.handling}</p>)}</Card>
    </div>}
  </main>;
}

export function ServicesPage({nav}){
  return <main className="section" style={{paddingTop:120}}><span className="eyebrow">Services</span><h2>Logistics services</h2>
    <div className="grid grid-3">{[['Express','Priority handling with 24h SLA target.'],['Standard','Reliable intercity delivery with full tracking.'],['Fragile','Extra handling instructions and careful hub processing.'],['Document','Lightweight document parcels with POD.'],['COD','Cash on delivery with collect, reconcile and merchant settlement.'],['Bulk merchant shipping','CSV import with row-level validation and error reporting.']]
      .map(([t,d])=><Card key={t}><h3>{t}</h3><p className="muted">{d}</p><button className="btn ghost small" onClick={()=>nav('register')}>Start shipping</button></Card>)}</div></main>;
}
export function ContactPage({toast}){
  const [form,setForm]=React.useState({name:'',email:'',message:''});
  return <main className="section" style={{paddingTop:120,maxWidth:760}}><span className="eyebrow">Contact</span><h2>Talk to ParcelPulse</h2>
    <Card><form className="form-grid" onSubmit={e=>{e.preventDefault();toast('Message recorded locally. Email sending is configuration-required until SMTP is set.');setForm({name:'',email:'',message:''})}}>
      <label className="field"><span>Name</span><input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
      <label className="field"><span>Email</span><input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label>
      <label className="field" style={{gridColumn:'1/-1'}}><span>Message</span><textarea required rows="5" value={form.message} onChange={e=>setForm({...form,message:e.target.value})}/></label>
      <button className="btn">Send message</button></form></Card></main>;
}

export function AuthPage({mode,nav,toast,onLogin}){
  const [form,setForm]=React.useState({name:'',email:'',password:'',role:'customer'});
  const [busy,setBusy]=React.useState(false);const [resetToken,setResetToken]=React.useState('');
  const submit=async e=>{e.preventDefault();setBusy(true);
    try{
      if(mode==='register'){await api('/auth/register',{method:'POST',body:form});toast('Registered. Now login.');nav('login')}
      else if(mode==='forgot'){const d=await api('/auth/forgot-password',{method:'POST',body:{email:form.email}});toast(d.message);if(d.resetToken)setResetToken(d.resetToken)}
      else if(mode==='reset'){await api('/auth/reset-password',{method:'POST',body:{token:resetToken,password:form.password}});toast('Password updated. Login now.');nav('login')}
      else{const d=await api('/auth/login',{method:'POST',body:{email:form.email,password:form.password}});onLogin(d.user);toast(`Welcome, ${d.user.name}`);nav('dashboard')}
    }catch(err){toast(err.message,'error')}setBusy(false)};
  const demoLogin=async email=>{setBusy(true);try{const d=await api('/auth/login',{method:'POST',body:{email,password:'Demo@1234'}});onLogin(d.user);nav('dashboard')}catch(err){toast(err.message,'error')}setBusy(false)};
  const titles={login:'Login',register:'Create account',forgot:'Forgot password',reset:'Reset password'};
  return <main className="auth-wrap"><Card className="auth-card">
    <Brand/><h2 style={{margin:'16px 0 4px'}}>{titles[mode]}</h2>
    <p className="muted small">Secure cookie session. Demo accounts below use password <b>Demo@1234</b>.</p>
    <form onSubmit={submit} style={{display:'grid',gap:14,marginTop:16}}>
      {mode==='register'&&<label className="field"><span>Name</span><input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>}
      {mode!=='reset'&&<label className="field"><span>Email</span><input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label>}
      {mode==='register'&&<label className="field"><span>Account type</span><select value={form.role} onChange={e=>setForm({...form,role:e.target.value})}><option value="customer">Customer</option><option value="merchant">Merchant</option></select></label>}
      {mode!=='forgot'&&<label className="field"><span>{mode==='reset'?'New password':'Password'}</span><input required type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label>}
      {mode==='reset'&&<label className="field"><span>Reset token</span><textarea required rows="3" value={resetToken} onChange={e=>setResetToken(e.target.value)}/></label>}
      <button className="btn" disabled={busy}>{busy?'Please wait…':titles[mode]}</button>
    </form>
    <div className="toolbar" style={{marginTop:14}}>
      {mode!=='login'&&<button className="btn small ghost" onClick={()=>nav('login')}>Login</button>}
      {mode!=='register'&&<button className="btn small ghost" onClick={()=>nav('register')}>Register</button>}
      {mode==='login'&&<button className="btn small ghost" onClick={()=>nav('forgot')}>Forgot password</button>}
      {mode==='forgot'&&<button className="btn small ghost" onClick={()=>nav('reset')}>I have a reset token</button>}
      <button className="btn small ghost" onClick={()=>nav('home')}>Back to home</button>
    </div>
    {mode==='login'&&<div className="demo-accounts"><b className="small">Demo accounts (one tap):</b>
      {[['Super Admin','admin@parcelpulse.demo'],['Branch Manager','manager@parcelpulse.demo'],['Operations','ops@parcelpulse.demo'],['Rider','rider@parcelpulse.demo'],['Support','support@parcelpulse.demo'],['Customer','customer@parcelpulse.demo'],['Merchant','merchant@parcelpulse.demo']]
      .map(([role,email])=><button key={email} className="btn small ghost" disabled={busy} onClick={()=>demoLogin(email)}>{role} — {email}</button>)}
    </div>}
  </Card></main>;
}
