import test from 'node:test';
import assert from 'node:assert/strict';
import {calculatePrice,volumetricWeight,billableWeight} from '../../src/services/pricing.js';
import {canTransition} from '../../src/services/lifecycle.js';
import {estimateEta} from '../../src/services/eta.js';

test('volumetric weight uses LxWxH/5000',()=>{assert.equal(volumetricWeight({length:50,width:40,height:30}),12)});
test('billable weight is greater of actual and volumetric',()=>{
  assert.equal(billableWeight([{weight:2,length:50,width:40,height:30}]),12);
  assert.equal(billableWeight([{weight:20,length:10,width:10,height:10}]),20);
});
test('pricing includes category, priority, COD, tax',()=>{
  const q=calculatePrice({packages:[{weight:2,length:30,width:20,height:10}],category:'Express',priority:'Urgent',codAmount:10000});
  assert.ok(q.total>q.subtotal);assert.equal(q.codFee,200);assert.equal(q.categoryFee,650);assert.equal(q.priorityFee,700);
});
test('lifecycle allows valid and blocks invalid transitions',()=>{
  assert.equal(canTransition('created','picked_up'),true);
  assert.equal(canTransition('created','delivered'),false);
  assert.equal(canTransition('delivered','in_transit'),false);
  assert.equal(canTransition('out_for_delivery','delivered'),true);
});
test('ETA is labelled baseline estimate',()=>{
  const eta=estimateEta({distanceKm:1200,category:'Standard'});
  assert.match(eta.basis,/Baseline estimate/);assert.ok(new Date(eta.eta)>new Date());
});
