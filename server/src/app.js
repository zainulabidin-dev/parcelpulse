import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import api from './routes/api.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../');
export function createApp(){
  const app=express();
  app.use(helmet({contentSecurityPolicy:false}));
  app.use(cors({origin:process.env.CLIENT_ORIGIN||true,credentials:true}));
  app.use(express.json({limit:'4mb'}));
  app.use(cookieParser());
  app.use('/api/v1',api);
  app.use('/api',api); // convenience alias
  const dist=path.join(root,'client','dist');
  app.use(express.static(dist));
  app.use((req,res,next)=>{
    if(req.path.startsWith('/api/'))return next();
    res.sendFile(path.join(dist,'index.html'),err=>{if(err)next()});
  });
  app.use((req,res)=>res.status(404).json({error:'Not found'}));
  app.use((err,req,res,next)=>{console.error(err);res.status(err.status||500).json({error:err.message||'Server error'})});
  return app;
}
export default createApp;
