// Socket.IO setup lives in server.js (authenticated, branch/role rooms). REST polling is the fallback.
export const SOCKET_EVENTS=['connected','shipment.status','notification.created'];
