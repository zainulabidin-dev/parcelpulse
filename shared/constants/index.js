export const STATUSES = ['created','pickup_scheduled','picked_up','arrived_origin_hub','departed_origin_hub','in_transit','arrived_destination_hub','out_for_delivery','delivered','delivery_failed','customer_unavailable','address_issue','held_at_hub','delayed','returned_to_sender','lost','damaged','cancelled'];
export const STATUS_LABELS = Object.fromEntries(STATUSES.map(s=>[s,s.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase())]));
export const TRANSITIONS = {
  created:['pickup_scheduled','picked_up','arrived_origin_hub','cancelled','held_at_hub'],
  pickup_scheduled:['picked_up','cancelled','delayed','held_at_hub'],
  picked_up:['arrived_origin_hub','held_at_hub','delayed','damaged','lost'],
  arrived_origin_hub:['departed_origin_hub','held_at_hub','delayed','damaged','lost','returned_to_sender'],
  departed_origin_hub:['in_transit','delayed','lost','damaged'],
  in_transit:['arrived_destination_hub','delayed','lost','damaged','held_at_hub'],
  arrived_destination_hub:['out_for_delivery','held_at_hub','delayed','returned_to_sender','damaged','lost'],
  out_for_delivery:['delivered','delivery_failed','customer_unavailable','address_issue','delayed','damaged','lost'],
  delivery_failed:['out_for_delivery','arrived_destination_hub','returned_to_sender','held_at_hub'],
  customer_unavailable:['out_for_delivery','arrived_destination_hub','returned_to_sender'],
  address_issue:['out_for_delivery','arrived_destination_hub','returned_to_sender','held_at_hub'],
  held_at_hub:['arrived_origin_hub','arrived_destination_hub','out_for_delivery','returned_to_sender','cancelled'],
  delayed:['picked_up','arrived_origin_hub','departed_origin_hub','in_transit','arrived_destination_hub','out_for_delivery','held_at_hub','returned_to_sender'],
  returned_to_sender:[], delivered:[], lost:['held_at_hub','returned_to_sender'], damaged:['held_at_hub','returned_to_sender'], cancelled:[]
};
export const ROLES = ['super_admin','branch_manager','operations','rider','support','customer','merchant'];
export const PERMISSIONS = {
  super_admin:['*'],
  branch_manager:['shipments:read','shipments:write','shipments:status','dispatch:write','riders:read','riders:write','branches:read','finance:read','reports:read','exceptions:write','support:write','notifications:read'],
  operations:['shipments:read','shipments:write','shipments:status','dispatch:write','riders:read','branches:read','exceptions:write','notifications:read'],
  rider:['shipments:read','shipments:status','pod:write','cod:collect','notifications:read'],
  support:['shipments:read','support:write','exceptions:write','notifications:read'],
  customer:['shipments:own','support:write','notifications:read'],
  merchant:['shipments:own','shipments:write','finance:read','integrations:write','notifications:read']
};
export const CATEGORIES=['Document','Fragile','Express','Standard'];
export const PRIORITIES=['Normal','High','Urgent'];
