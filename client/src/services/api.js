const BASE='/api/v1';
export async function api(path,options={}){
  const res=await fetch(BASE+path,{credentials:'include',headers:{'Content-Type':'application/json',...(options.headers||{})},...options,
    body:options.body&&typeof options.body!=='string'?JSON.stringify(options.body):options.body});
  const data=await res.json().catch(()=>({}));
  if(!res.ok)throw new Error(data.error||`Request failed (${res.status})`);
  return data;
}
export const fmtPKR=n=>'PKR '+Number(n||0).toLocaleString('en-PK');
export const fmtDate=d=>d?new Date(d).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'-';
export const label=s=>String(s||'').replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());
