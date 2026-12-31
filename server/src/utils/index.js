export const ok=(res,data)=>res.json(data);
export const fail=(res,status,error)=>res.status(status).json({error});
