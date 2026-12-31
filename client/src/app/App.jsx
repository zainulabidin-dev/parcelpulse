import React from 'react';
import {LayoutDashboard,Package,Plus,Truck,Users,Building2,Warehouse,Wallet,FileText,RotateCcw,AlertTriangle,LifeBuoy,
  BarChart3,Bell,Settings,ShieldCheck,Plug,Sparkles,ScrollText,MapPin,LogOut,Moon,Sun,Menu,Search,UserRound,Store,Bike,Home} from 'lucide-react';
import {api,label} from '../services/api.js';
import {Landing,TrackingPage,ServicesPage,ContactPage,AuthPage,PublicNav,Brand} from '../features/tracking/PublicPages.jsx';
import {ShipmentsPage,CreateShipmentPage,ShipmentDetailPage} from '../features/shipments/Shipments.jsx';
import {DispatchPage,RidersPage,BranchesPage,WarehousePage} from '../features/dispatch/Operations.jsx';
import {FinancePage} from '../features/finance/Finance.jsx';
import {RiderPortal,CustomerPortal} from '../features/customers/Portals.jsx';
import {DashboardPage,ExceptionsPage,SupportPage,ReportsPage,AiInsightsPage,NotificationsPage,UsersPage,IntegrationsPage,AuditPage} from '../features/analytics/Admin.jsx';

const NAV=[
  ['Overview',[['dashboard','Dashboard',LayoutDashboard,['super_admin','branch_manager','operations','support']],['portal','My portal',Home,['customer','merchant']],['rider-portal','Rider dashboard',Bike,['rider']]]],
  ['Shipments',[['shipments','Shipments',Package],['create-shipment','Create shipment',Plus],['track','Public tracking',MapPin]]],
  ['Operations',[['dispatch','Dispatch center',Truck,['super_admin','branch_manager','operations']],['riders','Riders',Bike,['super_admin','branch_manager','operations']],['branches','Branches & hubs',Building2,['super_admin','branch_manager','operations','support']],['warehouse','Warehouse & scanning',Warehouse,['super_admin','branch_manager','operations']]]],
  ['Finance',[['finance','Finance & COD',Wallet,['super_admin','branch_manager']],['invoices','Invoices',FileText,['super_admin','branch_manager']],['cod','COD management',RotateCcw,['super_admin','branch_manager']]]],
  ['Care',[['exceptions','Exception center',AlertTriangle,['super_admin','branch_manager','operations','support']],['support','Support tickets',LifeBuoy],['notifications','Notifications',Bell]]],
  ['Insight',[['reports','Reports & analytics',BarChart3,['super_admin','branch_manager','operations']],['ai-insights','AI insights',Sparkles,['super_admin','branch_manager','operations']]]],
  ['Admin',[['users','Users & roles',Users,['super_admin']],['customers','Customers',UserRound,['super_admin','branch_manager','operations','support']],['merchants','Merchants',Store,['super_admin','branch_manager','operations','support']],['integrations','Settings & integrations',Plug,['super_admin','branch_manager']],['audit','Audit logs',ScrollText,['super_admin']]]]
];
const TITLES={dashboard:'Dashboard',portal:'My Portal','rider-portal':'Rider Dashboard',shipments:'Shipments','create-shipment':'Create Shipment',
  'shipment-detail':'Shipment Detail',dispatch:'Dispatch Center',riders:'Riders',branches:'Branches & Hubs',warehouse:'Warehouse Operations',
  finance:'Finance & COD',invoices:'Invoices',cod:'COD Management',exceptions:'Exception Center',support:'Support Tickets',
  notifications:'Notifications',reports:'Reports & Analytics','ai-insights':'AI Operations Insights',users:'Users & Roles',
  customers:'Customers',merchants:'Merchants',integrations:'Settings & Integrations',audit:'Audit Logs',track:'Public Tracking'};

export default function App(){
  const [view,setView]=React.useState('home');const [param,setParam]=React.useState('');
  const [user,setUser]=React.useState(null);const [checked,setChecked]=React.useState(false);
  const [theme,setTheme]=React.useState(localStorage.getItem('pp-theme')||'light');
  const [toasts,setToasts]=React.useState([]);const [menuOpen,setMenuOpen]=React.useState(false);
  const [palette,setPalette]=React.useState(false);const [paletteQ,setPaletteQ]=React.useState('');const [searchResults,setSearchResults]=React.useState([]);
  const [unread,setUnread]=React.useState(0);
  React.useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem('pp-theme',theme)},[theme]);
  React.useEffect(()=>{api('/auth/me').then(d=>setUser(d.user)).catch(()=>{}).finally(()=>setChecked(true))},[]);
  React.useEffect(()=>{if(user)api('/notifications').then(rows=>setUnread(rows.filter(n=>!n.read).length)).catch(()=>{})},[user,view]);
  React.useEffect(()=>{
    const onKey=e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setPalette(p=>!p)}
      if(e.key==='Escape'){setPalette(false);setMenuOpen(false)}};
    window.addEventListener('keydown',onKey);return ()=>window.removeEventListener('keydown',onKey);
  },[]);
  React.useEffect(()=>{
    if(!palette||paletteQ.length<2){setSearchResults([]);return}
    const t=setTimeout(()=>api('/search?q='+encodeURIComponent(paletteQ)).then(d=>setSearchResults(d.shipments)).catch(()=>{}),250);
    return ()=>clearTimeout(t);
  },[paletteQ,palette]);
  const toast=(message,type='ok')=>{const id=Date.now()+Math.random();setToasts(t=>[...t,{id,message,type}]);setTimeout(()=>setToasts(t=>t.filter(x=>x.id!==id)),4200)};
  const nav=(next,p='')=>{setView(next);setParam(p);setMenuOpen(false);window.scrollTo({top:0})};
  const logout=async()=>{await api('/auth/logout',{method:'POST',body:{}}).catch(()=>{});setUser(null);nav('home');toast('Logged out')};
  const publicViews=['home','services','contact','login','register','forgot','reset'];
  const isPublic=publicViews.includes(view)||(view==='track'&&!user);
  const allowed=roles=>!roles||roles.includes(user?.role);
  const commands=NAV.flatMap(([,items])=>items).filter(([, , ,roles])=>allowed(roles));

  let content=null;
  if(view==='home')content=<Landing nav={nav} toast={toast}/>;
  else if(view==='services')content=<ServicesPage nav={nav}/>;
  else if(view==='contact')content=<ContactPage toast={toast}/>;
  else if(['login','register','forgot','reset'].includes(view))content=<AuthPage mode={view} nav={nav} toast={toast} onLogin={setUser}/>;
  else if(view==='track')content=<TrackingPage nav={nav} initialId={param} toast={toast}/>;
  else if(!user)content=checked?<AuthPage mode="login" nav={nav} toast={toast} onLogin={setUser}/>:<div className="page"><p>Loading…</p></div>;
  else if(view==='dashboard')content=['customer','merchant'].includes(user.role)?<CustomerPortal user={user} toast={toast} nav={nav}/>
    :user.role==='rider'?<RiderPortal user={user} toast={toast} nav={nav}/>:<DashboardPage nav={nav} user={user}/>;
  else if(view==='portal')content=<CustomerPortal user={user} toast={toast} nav={nav}/>;
  else if(view==='rider-portal')content=<RiderPortal user={user} toast={toast} nav={nav}/>;
  else if(view==='shipments')content=<ShipmentsPage nav={nav} user={user} toast={toast}/>;
  else if(view==='create-shipment')content=<CreateShipmentPage nav={nav} toast={toast}/>;
  else if(view==='shipment-detail')content=<ShipmentDetailPage id={param} nav={nav} toast={toast} user={user}/>;
  else if(view==='dispatch')content=<DispatchPage nav={nav} toast={toast}/>;
  else if(view==='riders')content=<RidersPage toast={toast}/>;
  else if(view==='branches')content=<BranchesPage toast={toast}/>;
  else if(view==='warehouse')content=<WarehousePage toast={toast}/>;
  else if(view==='finance')content=<FinancePage toast={toast}/>;
  else if(view==='invoices')content=<FinancePage toast={toast} section="invoices"/>;
  else if(view==='cod')content=<FinancePage toast={toast} section="cod"/>;
  else if(view==='exceptions')content=<ExceptionsPage toast={toast}/>;
  else if(view==='support')content=<SupportPage toast={toast} user={user}/>;
  else if(view==='notifications')content=<NotificationsPage toast={toast}/>;
  else if(view==='reports')content=<ReportsPage toast={toast}/>;
  else if(view==='ai-insights')content=<AiInsightsPage/>;
  else if(view==='users')content=<UsersPage toast={toast} section="users"/>;
  else if(view==='customers')content=<UsersPage toast={toast} section="customers"/>;
  else if(view==='merchants')content=<UsersPage toast={toast} section="merchants"/>;
  else if(view==='integrations')content=<IntegrationsPage toast={toast}/>;
  else if(view==='audit')content=<AuditPage/>;
  else content=<div className="page"><h2>404 — page not found</h2><button className="btn" onClick={()=>nav('home')}>Go home</button></div>;

  return <div>
    {isPublic?<>
      {view!=='login'&&view!=='register'&&view!=='forgot'&&view!=='reset'&&<PublicNav nav={nav} theme={theme} setTheme={setTheme} user={user}/>}
      {content}
    </>:<div className="shell">
      <aside className={`sidebar ${menuOpen?'open':''}`} aria-label="Main navigation">
        <a href="#" onClick={e=>{e.preventDefault();nav('home')}} style={{textDecoration:'none'}}><Brand/></a>
        {NAV.map(([group,items])=>{const visible=items.filter(([, , ,roles])=>allowed(roles));if(!visible.length)return null;
          return <div key={group}><div className="nav-group">{group}</div>
            {visible.map(([key,name,Icon])=><button key={key} className={`nav-item ${view===key?'active':''}`} onClick={()=>nav(key)}><Icon size={18}/>{name}</button>)}
          </div>})}
        <div className="nav-group">Account</div>
        <button className="nav-item" onClick={()=>nav('home')}><Home size={18}/>Public website</button>
        <button className="nav-item" onClick={logout}><LogOut size={18}/>Logout</button>
      </aside>
      <div className="main">
        <header className="topbar">
          <button className="icon-btn" aria-label="Open menu" onClick={()=>setMenuOpen(!menuOpen)}><Menu size={19}/></button>
          <h1>{TITLES[view]||'ParcelPulse'}</h1>
          <button className="btn small ghost" onClick={()=>setPalette(true)}><Search size={15}/> Search <kbd>Ctrl K</kbd></button>
          <button className="icon-btn" aria-label="Notifications" onClick={()=>nav('notifications')}><Bell size={18}/>{unread>0&&<span className="dot"/>}</button>
          <button className="icon-btn" aria-label="Toggle theme" onClick={()=>setTheme(theme==='dark'?'light':'dark')}>{theme==='dark'?<Sun size={18}/>:<Moon size={18}/>}</button>
          <span className="avatar" title={`${user.name} (${label(user.role)})`}>{user.name.slice(0,1)}</span>
          <span className="small" style={{lineHeight:1.2}}><b>{user.name.replace(' (Demo)','')}</b><br/><span className="muted">{label(user.role)}{user.demo?' · demo':''}</span></span>
        </header>
        {content}
      </div>
    </div>}
    {palette&&user&&<div className="modal-backdrop" onClick={()=>setPalette(false)}><div className="modal palette" role="dialog" aria-label="Command palette" onClick={e=>e.stopPropagation()}>
      <input autoFocus placeholder="Search pages or tracking IDs…" value={paletteQ} onChange={e=>setPaletteQ(e.target.value)} aria-label="Command search"/>
      <div className="palette-list">
        {commands.filter(([,name])=>name.toLowerCase().includes(paletteQ.toLowerCase())).map(([key,name,Icon])=>
          <button key={key} onClick={()=>{setPalette(false);nav(key)}}><Icon size={17}/>{name}</button>)}
        {searchResults.map(s=><button key={s.id} onClick={()=>{setPalette(false);nav('shipment-detail',s.id)}}><Package size={17}/>{s.trackingId} — {label(s.status)}</button>)}
      </div></div></div>}
    <div className="toast-wrap" aria-live="polite">{toasts.map(t=><div key={t.id} className={`toast ${t.type==='error'?'error':''}`}>{t.message}</div>)}</div>
  </div>;
}
