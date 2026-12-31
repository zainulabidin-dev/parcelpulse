import React from 'react';
import {label} from '../../services/api.js';
export const Badge=({value})=>{
  const tone=['delivered','paid','completed','settled','active','available','open'].includes(value)?'green':
    ['delayed','held_at_hub','unpaid','pending','reconciled','collected'].includes(value)?'amber':
    ['delivery_failed','cancelled','lost','damaged','address_issue','customer_unavailable','returned_to_sender'].includes(value)?'red':'blue';
  return <span className={`badge ${tone}`}>{label(value)}</span>;
};
export const Card=({title,action,children,className=''})=><section className={`card ${className}`}>{(title||action)&&<div className="card-head"><h3>{title}</h3>{action}</div>}{children}</section>;
export const Empty=({text='No records yet'})=><div className="empty">{text}</div>;
export const Loading=()=><div className="empty"><span className="spinner"/> Loading…</div>;
export const ErrorBox=({error,retry})=><div className="error-box" role="alert">{String(error?.message||error)} {retry&&<button className="btn small ghost" onClick={retry}>Retry</button>}</div>;
export function useLoad(fn,deps=[]){
  const [state,setState]=React.useState({loading:true,data:null,error:null});
  const load=React.useCallback(async()=>{setState(s=>({...s,loading:true,error:null}));try{setState({loading:false,data:await fn(),error:null})}catch(e){setState({loading:false,data:null,error:e})}},deps);
  React.useEffect(()=>{load()},[load]);
  return {...state,reload:load};
}
export function DataTable({columns,rows,onRow,empty='No records yet'}){
  if(!rows?.length)return <Empty text={empty}/>;
  return <div className="table-wrap"><table><thead><tr>{columns.map(c=><th key={c.key}>{c.title}</th>)}</tr></thead>
  <tbody>{rows.map((row,i)=><tr key={row.id||i} onClick={onRow?()=>onRow(row):undefined} className={onRow?'clickable':''}>
    {columns.map(c=><td key={c.key}>{c.render?c.render(row):row[c.key]}</td>)}</tr>)}</tbody></table></div>;
}
export function BarChart({data,valueKey='count',labelKey='date',height=150}){
  if(!data?.length)return <Empty text="No chart data yet"/>;
  const max=Math.max(...data.map(d=>d[valueKey]),1);
  return <div className="bars" style={{height}} role="img" aria-label="Bar chart">{data.map((d,i)=>
    <div className="bar-col" key={i} title={`${d[labelKey]}: ${d[valueKey]}`}>
      <span className="bar-val">{d[valueKey]}</span>
      <div className="bar" style={{height:`${Math.max(4,d[valueKey]/max*100)}%`}}/>
      <span className="bar-label">{String(d[labelKey]).slice(5)||d[labelKey]}</span>
    </div>)}</div>;
}
export function Donut({data}){
  if(!data?.length)return <Empty text="No data yet"/>;
  const total=data.reduce((a,d)=>a+d.count,0)||1;let acc=0;
  const colors=['#2563EB','#10B981','#F59E0B','#101828','#7C8DB0','#DC2626','#0EA5E9','#8B5CF6'];
  const stops=data.map((d,i)=>{const start=acc/total*360;acc+=d.count;return `${colors[i%colors.length]} ${start}deg ${acc/total*360}deg`}).join(',');
  return <div className="donut-wrap"><div className="donut" style={{background:`conic-gradient(${stops})`}}><span>{total}</span></div>
    <ul className="legend">{data.map((d,i)=><li key={d.status}><i style={{background:colors[i%colors.length]}}/><span>{label(d.status)}</span><b>{d.count}</b></li>)}</ul></div>;
}
export const Field=({label:lbl,children})=><label className="field"><span>{lbl}</span>{children}</label>;
export const Modal=({title,onClose,children})=><div className="modal-backdrop" onClick={onClose}><div className="modal" role="dialog" aria-label={title} onClick={e=>e.stopPropagation()}>
  <div className="card-head"><h3>{title}</h3><button className="btn small ghost" onClick={onClose} aria-label="Close">×</button></div>{children}</div></div>;
