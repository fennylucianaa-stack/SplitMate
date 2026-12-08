import { allocate, percentOf, toBps } from './money.js';

export const itemTotal = (it) => (Number(it.qty) || 0) * (Number(it.unitPrice) || 0);

// Map of participantId -> amount for one item (only participants currently in the bill)
export function itemShares(it, ids) {
  const sel = (it.participants || []).filter((id) => ids.includes(id));
  if (!sel.length) return {};
  const amts = it.mode === 'custom'
    ? sel.map((id) => Number(it.allocations?.[id]) || 0)
    : allocate(itemTotal(it), sel.map(() => 1));
  return Object.fromEntries(sel.map((id, i) => [id, amts[i]]));
}

export function validateBill(b) {
  const errors = [];
  const ids = b.participants.map((p) => p.id);
  if (!b.name.trim()) errors.push('Add a restaurant or venue name.');
  if (!ids.length) errors.push('Select at least one participant.');
  if (!b.items.length) errors.push('Add at least one menu item.');
  b.items.forEach((it) => {
    const label = it.name || 'Unnamed item';
    const sel = (it.participants || []).filter((id) => ids.includes(id));
    if (!sel.length) errors.push(label + ': assign at least one participant.');
    else if (it.mode === 'custom') {
      const sum = sel.reduce((a, id) => a + (Number(it.allocations?.[id]) || 0), 0);
      if (sum !== itemTotal(it)) errors.push(label + ': custom amounts must add up to the item total.');
    }
  });
  return errors;
}

export function computeBill(b) {
  const ids = b.participants.map((p) => p.id);
  const subs = Object.fromEntries(ids.map((id) => [id, 0]));
  const lines = Object.fromEntries(ids.map((id) => [id, []]));
  let subtotal = 0;
  b.items.forEach((it) => {
    const shares = itemShares(it, ids);
    Object.entries(shares).forEach(([id, amt]) => { subs[id] += amt; lines[id].push({ name: it.name || 'Item', amount: amt }); });
    subtotal += Object.values(shares).reduce((a, x) => a + x, 0);
  });
  const w = ids.map((id) => subs[id]);
  const service = b.service.on ? percentOf(subtotal, toBps(b.service.pct)) : 0;
  const taxBase = b.tax.base === 'with_service' ? subtotal + service : subtotal;
  const tax = b.tax.on ? percentOf(taxBase, toBps(b.tax.pct)) : 0;
  const rawDisc = b.discount.type === 'percent'
    ? percentOf(subtotal, Math.min(toBps(b.discount.value), 10000))
    : Number(b.discount.value) || 0;
  const discount = Math.min(Math.max(rawDisc, 0), subtotal); // never exceeds subtotal => no negative payments
  const feeParts = ids.map(() => 0);
  let feesTotal = 0;
  (b.fees || []).forEach((f) => {
    const amt = Number(f.amount) || 0;
    if (!amt) return;
    const sel = (f.participants || []).filter((id) => ids.includes(id));
    const parts = f.mode === 'selected' && sel.length ? ids.map((id) => (sel.includes(id) ? 1 : 0)) : w;
    allocate(amt, parts).forEach((x, i) => { feeParts[i] += x; });
    feesTotal += amt;
  });
  const taxP = allocate(tax, w), svcP = allocate(service, w), disP = allocate(discount, w);
  const grand = subtotal + tax + service + feesTotal - discount;
  const itemFinals = ids.map((id, i) => subs[id] + taxP[i] + svcP[i] + feeParts[i] - disP[i]);
  const finals = b.mode === 'equal' ? allocate(grand, ids.map(() => 1)) : itemFinals;
  const people = b.participants.map((p, i) => ({
    id: p.id, name: p.name, items: lines[p.id], subtotal: subs[p.id],
    tax: taxP[i], service: svcP[i], discount: disP[i], fees: feeParts[i], final: finals[i],
  }));
  const balanced = people.reduce((a, p) => a + p.final, 0) === grand && people.every((p) => p.final >= 0);
  return { subtotal, tax, service, discount, fees: feesTotal, grand, people, balanced, errors: validateBill(b) };
}
