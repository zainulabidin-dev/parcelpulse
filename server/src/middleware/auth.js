import jwt from 'jsonwebtoken';
import {db} from '../services/store.js';
import {PERMISSIONS} from '../../../shared/constants/index.js';
export const SECRET=()=>process.env.JWT_SECRET||'parcelpulse-demo-secret-change-in-production';
export function auth(req,res,next){
  const token=req.cookies?.pp_token||(req.headers.authorization||'').replace('Bearer ','');
  if(!token)return res.status(401).json({error:'Login required'});
  try{
    const payload=jwt.verify(token,SECRET());
    const user=db.users.find(u=>u.id===payload.sub&&u.active);
    if(!user)return res.status(401).json({error:'Account not found or inactive'});
    req.user=user;next();
  }catch{return res.status(401).json({error:'Session expired, please login again'})}
}
export function can(user,permission){
  const list=PERMISSIONS[user.role]||[];
  return list.includes('*')||list.includes(permission);
}
export function requirePerm(permission){
  return (req,res,next)=>can(req.user,permission)?next():res.status(403).json({error:`Permission denied: ${permission}`});
}
export const publicUser=u=>u&&({id:u.id,name:u.name,email:u.email,role:u.role,branchId:u.branchId,demo:!!u.demo,permissions:PERMISSIONS[u.role]||[]});
