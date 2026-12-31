# Integrations — system ready, credentials later (Zain, 31 Dec 2026)
Frontend: Settings & Integrations screen + Notifications channels + AI Insights screen +
merchant API keys/webhooks UI. Backend: server/src/integrations/providers.js abstraction
(sendEmail/sendSms/sendWhatsApp/uploadImage/aiInsight) + env vars in .env.example.
Until keys are added each returns configuration-required and nothing is fake-sent.
To enable later: set env vars, implement the marked TODO provider call, redeploy.
- SMTP email: SMTP_HOST/SMTP_USER/SMTP_PASS (nodemailer transport)
- SMS: SMS_PROVIDER_API_KEY (chosen provider POST)
- WhatsApp: WHATSAPP_TOKEN/WHATSAPP_PHONE_ID (Meta Graph API)
- Cloudinary: CLOUDINARY_URL (POD photo upload; local data-URL fallback meanwhile)
- AI provider: AI_PROVIDER_API_KEY (rule-based analytics meanwhile, labelled)
- Shopify/WooCommerce: store domain + tokens (order import webhook endpoints ready to add)
In-app notifications work for real now. API keys are SHA-256 hashed at rest, shown once.
