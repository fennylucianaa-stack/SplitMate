import assert from 'node:assert/strict';
import { allocate } from '../src/utils/money.js';
import { computeBill } from '../src/utils/calc.js';
import { summaryText, personText, whatsappUrl } from '../src/utils/share.js';
import { isPaid, paidStats } from '../src/utils/payments.js';

const P = ['Fenny', 'Michael', 'Christian', 'Rudy'].map((name, i) => ({ id: 'p' + i, name }));
const [f, m, c, r] = P.map((p) => p.id);
const bill = (over = {}) => ({
  id: 'b1', name: 'Korean BBQ Dinner', date: '2026-12-07', participants: P, mode: 'item',
  tax: { on: true, pct: 11, base: 'subtotal' }, service: { on: true, pct: 5 },
  discount: { type: 'fixed', value: 20000 }, fees: [],
  items: [
    { id: 'i1', name: 'Beef Bulgogi', qty: 1, unitPrice: 120000, participants: [f, m], mode: 'equal' },
    { id: 'i2', name: 'Seafood Pancake', qty: 1, unitPrice: 90000, participants: [c], mode: 'equal' },
    { id: 'i3', name: 'Korean BBQ Set', qty: 1, unitPrice: 300000, participants: [f, m, c, r], mode: 'equal' },
    { id: 'i4', name: 'Mineral Water', qty: 4, unitPrice: 10000, participants: [f, m, c, r], mode: 'equal' },
  ], ...over,
});

const res = computeBill(bill());
assert.deepEqual(res.people.map((p) => p.subtotal), [145000, 145000, 175000, 85000]);
assert.equal(res.subtotal, 550000); assert.equal(res.service, 27500); assert.equal(res.tax, 60500); assert.equal(res.discount, 20000);
assert.equal(res.grand, 618000);
assert.deepEqual(res.people.map((p) => p.tax), [15950, 15950, 19250, 9350]);
assert.deepEqual(res.people.map((p) => p.service), [7250, 7250, 8750, 4250]);
assert.deepEqual(res.people.map((p) => p.discount), [5273, 5273, 6363, 3091]);
assert.deepEqual(res.people.map((p) => p.final), [162927, 162927, 196637, 95509]);
assert.ok(res.balanced); assert.deepEqual(res.errors, []);

const eq = computeBill(bill({ mode: 'equal' }));
assert.deepEqual(eq.people.map((p) => p.final), [154500, 154500, 154500, 154500]); assert.ok(eq.balanced);

const custom = computeBill(bill({ items: [{ id: 'x', name: 'Set', qty: 1, unitPrice: 300000, participants: [f, m, c], mode: 'custom', allocations: { [f]: 100000, [m]: 100000, [c]: 100000 } }] }));
assert.equal(custom.subtotal, 300000); assert.deepEqual(custom.errors, []);
assert.ok(computeBill(bill({ items: [{ id: 'x', name: 'Set', qty: 1, unitPrice: 300000, participants: [f, m], mode: 'custom', allocations: { [f]: 1 } }] })).errors.length);

const odd = computeBill(bill({ tax: { on: true, pct: 11, base: 'with_service' }, discount: { type: 'percent', value: 7.5 },
  items: [{ id: 'y', name: 'A', qty: 3, unitPrice: 33333, participants: [f, m, c], mode: 'equal' }],
  fees: [{ id: 'f1', name: 'Parking', amount: 10001, mode: 'selected', participants: [f, r] }] }));
assert.ok(odd.balanced); assert.ok(odd.people.every((p) => p.final >= 0));
assert.deepEqual(allocate(100, [1, 1, 1]), [34, 33, 33]);
assert.equal(computeBill(bill({ discount: { type: 'fixed', value: 99999999 } })).discount, 550000);

const txt = summaryText(bill(), res);
assert.ok(txt.includes('1. Fenny – Rp162.927') && txt.includes('GRAND TOTAL: Rp618.000'));
assert.ok(whatsappUrl(txt).startsWith('https://wa.me/?text=SPLITMATE%20%E2%80%93'));
const pb = bill({ hostId: f, bca: { number: '1234567890', name: 'Fenny' }, paid: {} });
assert.deepEqual(paidStats(pb), { paid: 1, total: 4, all: false }); // host counts as paid
assert.ok(isPaid(pb, f) && !isPaid(pb, m));
assert.equal(paidStats({ ...pb, paid: { [m]: true, [c]: true } }).all, false);
assert.equal(paidStats({ ...pb, paid: { [m]: true, [c]: true, [r]: true } }).all, true);
const ptxt = summaryText(pb, computeBill(pb));
assert.ok(ptxt.includes('TRANSFER TO HOST: Fenny\nBCA 1234567890 a.n. Fenny') && ptxt.includes('GRAND TOTAL: Rp618.000'));
assert.ok(personText(pb, computeBill(pb).people[1]).includes('BCA 1234567890'));
console.log('All SplitMate calculation tests passed.');
