# Shipment lifecycle
created -> pickup_scheduled -> picked_up -> arrived_origin_hub -> departed_origin_hub -> in_transit
-> arrived_destination_hub -> out_for_delivery -> delivered.
Exceptions: delivery_failed, customer_unavailable, address_issue, held_at_hub, delayed,
returned_to_sender, lost, damaged, cancelled. Transition table: shared/constants/index.js.
Engine: server/src/services/lifecycle.js — validates, records event+audit, notifies owner,
opens exceptions automatically. Invalid transitions return 422 with allowed list.
