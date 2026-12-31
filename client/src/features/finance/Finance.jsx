import React from 'react';
import {api,fmtDate,fmtPKR} from '../../services/api.js';
import {Badge,Card,DataTable,ErrorBox,Field,Loading,useLoad} from '../../components/ui/index.jsx';

export function FinancePage({toast,section='overview'}){
  const {loading,data,error,reload}=useLoad(()=>api('/finance/overview'));
  const [refund,setRefund]=React.useState({trackingId:'',amount:'',reason:''});
  if(loading)return <div className="page"><Loading/></div>;
  if(error)return <div className="page"><ErrorBox error={error} retry={reload}/></div>;
  const act=async(fn,msg)=>{try{await fn();toast(msg);reload()}catch(e){toast(e.message,'error')}};
  return <div className="page"><h2 style={{margin:0}}>Finance & COD</h2>
    <div className="grid grid-4">
      <Card><div className="kpi-label">Revenue (invoiced)</div><div className="kpi">{fmtPKR(data.totals.revenue)}</div></Card>
      <Card><div className="kpi-label">Paid</div><div className="kpi">{fmtPKR(data.totals.paid)}</div></Card>
      <Card><div className="kpi-label">COD pending settlement</div><div className="kpi">{fmtPKR(data.totals.codPending)}</div></Card>
      <Card><div className="kpi-label">Refunds</div><div className="kpi">{fmtPKR(data.totals.refunds)}</div></Card>
    </div>
    {(section==='overview'||section==='cod')&&<Card title="COD transactions — collect → reconcile → settle"
      action={<button className="btn small" onClick={()=>act(()=>api('/finance/settlements',{method:'POST',body:{merchantId:'u_merchant'}}),'Merchant settlement completed')}>Settle reconciled COD</button>}>
      <DataTable rows={data.cod} columns={[
        {key:'trackingId',title:'Tracking'},{key:'amount',title:'Amount',render:r=>fmtPKR(r.amount)},
        {key:'status',title:'Status',render:r=><Badge value={r.status}/>},{key:'collectedAt',title:'Collected',render:r=>fmtDate(r.collectedAt)},
        {key:'action',title:'Action',render:r=>r.status==='collected'
          ?<button className="btn small ghost" onClick={()=>act(()=>api(`/finance/cod/${r.id}/reconcile`,{method:'POST',body:{}}),'COD reconciled')}>Reconcile</button>
          :<span className="muted small">{r.status==='settled'?'Settled':'Ready to settle'}</span>}
      ]}/></Card>}
    {(section==='overview'||section==='invoices')&&<Card title="Invoices"><DataTable rows={data.invoices} columns={[
      {key:'number',title:'Invoice'},{key:'trackingId',title:'Tracking'},{key:'amount',title:'Amount',render:r=>fmtPKR(r.amount)},
      {key:'status',title:'Status',render:r=><Badge value={r.status}/>},{key:'createdAt',title:'Created',render:r=>fmtDate(r.createdAt)},
      {key:'action',title:'Action',render:r=>r.status!=='paid'
        ?<button className="btn small ghost" onClick={()=>act(()=>api(`/finance/invoices/${r.id}/pay`,{method:'POST',body:{method:'manual-record'}}),'Invoice marked paid')}>Record payment</button>
        :<span className="muted small">Paid</span>}
    ]}/></Card>}
    <div className="grid grid-2">
      <Card title="Settlements"><DataTable rows={data.settlements} columns={[
        {key:'id',title:'Settlement',render:r=>r.id.slice(0,14)},{key:'amount',title:'Amount',render:r=>fmtPKR(r.amount)},
        {key:'status',title:'Status',render:r=><Badge value={r.status}/>},{key:'createdAt',title:'At',render:r=>fmtDate(r.createdAt)}]}/></Card>
      <Card title="Refunds"><DataTable rows={data.refunds} columns={[
        {key:'trackingId',title:'Tracking'},{key:'amount',title:'Amount',render:r=>fmtPKR(r.amount)},
        {key:'status',title:'Status',render:r=><Badge value={r.status}/>},{key:'reason',title:'Reason'}]}/>
        <form className="form-grid" style={{marginTop:16}} onSubmit={e=>{e.preventDefault();act(()=>api('/finance/refunds',{method:'POST',body:refund}),'Refund approved')}}>
          <Field label="Tracking ID"><input required value={refund.trackingId} onChange={e=>setRefund({...refund,trackingId:e.target.value})} placeholder="PP260100PK"/></Field>
          <Field label="Amount (blank = full price)"><input type="number" value={refund.amount} onChange={e=>setRefund({...refund,amount:e.target.value})}/></Field>
          <Field label="Reason"><input value={refund.reason} onChange={e=>setRefund({...refund,reason:e.target.value})}/></Field>
          <button className="btn">Approve refund</button></form></Card>
    </div></div>;
}
