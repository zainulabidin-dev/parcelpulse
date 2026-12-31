import mongoose from 'mongoose';
// Canonical Mongoose schemas for every model named in prompt section 29.
// The runtime store mirrors state to MongoDB when MONGODB_URI is configured;
// these schemas define validation/indexes for per-collection production use.
const base={timestamps:true};
const loose=(extra={})=>new mongoose.Schema({demo:{type:Boolean,default:false},...extra},{...base,strict:false});
const defs={
  User:{email:{type:String,unique:true,index:true},role:{type:String,index:true},branchId:String,passwordHash:String},
  Role:{name:{type:String,unique:true}},Permission:{name:{type:String,unique:true}},
  Customer:{userId:{type:String,index:true}},Merchant:{userId:{type:String,index:true}},
  Rider:{branchId:{type:String,index:true},available:Boolean},
  Branch:{code:{type:String,unique:true}},Hub:{branchId:String},Warehouse:{branchId:String},
  Shipment:{trackingId:{type:String,unique:true,index:true},status:{type:String,index:true},ownerId:{type:String,index:true},originBranchId:String,destinationBranchId:String,riderId:String},
  Package:{shipmentId:{type:String,index:true}},ShipmentEvent:{shipmentId:{type:String,index:true},trackingId:String},
  ShipmentScan:{trackingId:{type:String,index:true}},ShipmentTransfer:{fromBranchId:String,toBranchId:String},
  PickupRequest:{customerId:String},DeliveryTask:{riderId:String,shipmentId:String},
  DispatchManifest:{code:{type:String,unique:true}},RoutePlan:{riderId:String},
  ProofOfDelivery:{shipmentId:{type:String,index:true}},ShipmentException:{shipmentId:String,status:String},
  SupportTicket:{customerId:String,status:String},SupportMessage:{ticketId:String},
  SavedAddress:{userId:String},PricingRule:{active:Boolean},
  Invoice:{number:{type:String,unique:true},status:String},Payment:{invoiceId:String},
  CODTransaction:{shipmentId:{type:String,index:true},status:String},CODSettlement:{merchantId:String,status:String},
  Refund:{shipmentId:String},Notification:{userId:{type:String,index:true},read:Boolean},
  NotificationPreference:{userId:String},AuditLog:{actor:String,action:String},
  SLAConfiguration:{category:String},Integration:{name:String},APIKey:{merchantId:String,keyHash:String},
  Webhook:{merchantId:String,url:String},WebhookEvent:{webhookId:String},AIInsight:{type:String},ReportJob:{status:String}
};
export const models={};
for(const [name,fields] of Object.entries(defs)){
  models[name]=mongoose.models[name]||mongoose.model(name,loose(fields));
}
export default models;
