export function volumetricWeight(p){return +(((p.length||0)*(p.width||0)*(p.height||0))/5000).toFixed(2)}
export function billableWeight(packages=[]){return +packages.reduce((sum,p)=>sum+Math.max(Number(p.weight)||0,volumetricWeight(p)),0).toFixed(2)}
export function calculatePrice({packages=[],category='Standard',priority='Normal',zone='intercity',codAmount=0,insurance=0,rules={}}={}){
  const base=rules.base??450, perKg=rules.perKg??180, taxRate=rules.taxRate??0.05;
  const weight=billableWeight(packages);
  const zoneMultiplier={local:0.7,intercity:1,remote:1.45}[zone]??1;
  const categoryFee={Document:0,Standard:0,Fragile:350,Express:650}[category]??0;
  const priorityFee={Normal:0,High:300,Urgent:700}[priority]??0;
  const freight=Math.round((base+Math.max(0,weight-1)*perKg)*zoneMultiplier);
  const codFee=codAmount?Math.round(codAmount*0.01)+100:0;
  const insuranceFee=insurance?Math.round(insurance*0.02):0;
  const subtotal=freight+categoryFee+priorityFee+codFee+insuranceFee;
  const tax=Math.round(subtotal*taxRate);
  return {currency:'PKR',billableWeight:weight,volumetricWeight:+packages.reduce((s,p)=>s+volumetricWeight(p),0).toFixed(2),freight,categoryFee,priorityFee,codFee,insuranceFee,subtotal,tax,total:subtotal+tax,zone};
}
