// Provider abstraction layer (Zain, 31 Dec 2026): the complete system is ready
// now — frontend screens, env config and these interfaces — and Zain adds the
// actual provider APIs/keys later. Until credentials exist every function
// returns configuration-required and NEVER fake-sends.
const required=(name,envVars)=>({status:'configuration-required',provider:name,
  message:`Set ${envVars.join(', ')} in environment, then implement the provider call in server/src/integrations/providers.js.`});
export async function sendEmail({to,subject,body}){
  if(!process.env.SMTP_HOST||!process.env.SMTP_USER||!process.env.SMTP_PASS)return required('SMTP email',['SMTP_HOST','SMTP_USER','SMTP_PASS']);
  // TODO(Zain credentials): create nodemailer transport from env and sendMail({to,subject,text:body}).
  return required('SMTP email (transport not yet wired)',['SMTP_HOST']);
}
export async function sendSms({to,message}){
  if(!process.env.SMS_PROVIDER_API_KEY)return required('SMS provider',['SMS_PROVIDER_API_KEY']);
  // TODO(Zain credentials): POST to chosen SMS provider API with {to,message}.
  return required('SMS provider (call not yet wired)',['SMS_PROVIDER_API_KEY']);
}
export async function sendWhatsApp({to,template,params}){
  if(!process.env.WHATSAPP_TOKEN||!process.env.WHATSAPP_PHONE_ID)return required('WhatsApp Business API',['WHATSAPP_TOKEN','WHATSAPP_PHONE_ID']);
  // TODO(Zain credentials): POST https://graph.facebook.com/v21.0/{WHATSAPP_PHONE_ID}/messages
  return required('WhatsApp Business API (call not yet wired)',['WHATSAPP_TOKEN']);
}
export async function uploadImage({dataUrl,folder='parcelpulse/pod'}){
  if(!process.env.CLOUDINARY_URL)return {status:'local-fallback',message:'Stored locally as data URL until CLOUDINARY_URL is set.',dataUrl};
  // TODO(Zain credentials): upload to Cloudinary and return secure_url.
  return required('Cloudinary',['CLOUDINARY_URL']);
}
export async function aiInsight({metrics}){
  if(!process.env.AI_PROVIDER_API_KEY)return {status:'configuration-required',provider:'AI provider',
    message:'Rule-based analytics are served instead. Set AI_PROVIDER_API_KEY to enable provider-backed insights.',metrics};
  // TODO(Zain credentials): call AI provider with validated metrics prompt; validate output before display.
  return required('AI provider (call not yet wired)',['AI_PROVIDER_API_KEY']);
}
export function providerStatus(){
  return [
    {name:'SMTP email',configured:!!(process.env.SMTP_HOST&&process.env.SMTP_USER)},
    {name:'SMS provider',configured:!!process.env.SMS_PROVIDER_API_KEY},
    {name:'WhatsApp Business API',configured:!!(process.env.WHATSAPP_TOKEN&&process.env.WHATSAPP_PHONE_ID)},
    {name:'Cloudinary uploads',configured:!!process.env.CLOUDINARY_URL},
    {name:'AI provider',configured:!!process.env.AI_PROVIDER_API_KEY}
  ].map(p=>({...p,status:p.configured?'credentials-present-call-pending':'configuration-required'}));
}
