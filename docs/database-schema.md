# Database schema
Mongoose schemas for all 39 prompt models: server/src/models/index.js (User, Role, Permission,
Customer, Merchant, Rider, Branch, Hub, Warehouse, Shipment, Package, ShipmentEvent, ShipmentScan,
ShipmentTransfer, PickupRequest, DeliveryTask, DispatchManifest, RoutePlan, ProofOfDelivery,
ShipmentException, SupportTicket, SupportMessage, SavedAddress, PricingRule, Invoice, Payment,
CODTransaction, CODSettlement, Refund, Notification, NotificationPreference, AuditLog,
SLAConfiguration, Integration, APIKey, Webhook, WebhookEvent, AIInsight, ReportJob).
Unique indexes: Shipment.trackingId, User.email, Branch.code, Invoice.number, DispatchManifest.code.
Runtime persistence: state mirror to MongoDB collection parcelpulse_state when MONGODB_URI is set;
per-collection repository migration is the documented production hardening step (see report).
