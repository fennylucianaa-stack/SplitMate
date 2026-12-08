import { useState, useMemo } from 'react';
import { Plus, Trash2, Copy, Pencil, X } from 'lucide-react';
import { uid, fmt, parseMoney } from '../utils/money';
import { computeBill, itemTotal } from '../utils/calc';
import { notify, askText } from '../utils/dialog';

export const blankBill = () => ({
  id: uid(), name: '', date: new Date().toISOString().slice(0, 10), notes: '', participants: [], hostId: '', bca: { number: '', name: '' }, paid: {}, items: [],
  tax: { on: true, pct: 11, base: 'subtotal' }, service: { on: true, pct: 5 },
  discount: { type: 'fixed', value: 0 }, fees: [], mode: 'item', createdAt: Date.now(),
});
const STEPS = ['Details', 'People', 'Items', 'Adjust'];
const num = (v) => (v === 0 ? '' : String(v));

function Chips({ people, selected, onToggle }) {
  return <div className="chips">{people.map((p) => (
    <button key={p.id} type="button" className={'chip' + (selected.includes(p.id) ? ' on' : '')} onClick={() => onToggle(p.id)}>{p.name}</button>
  ))}</div>;
}

function People({ bill, set, pool, setPool }) {
  const [name, setName] = useState('');
  const dup = (n, skip) => pool.some((p) => p.id !== skip && p.name.toLowerCase() === n.toLowerCase());
  const has = (id) => bill.participants.some((x) => x.id === id);
  const add = () => {
    const n = name.trim();
    if (!n) return;
    if (dup(n)) return notify('That name already exists.');
    const p = { id: uid(), name: n };
    setPool([...pool, p]); set({ participants: [...bill.participants, p] }); setName('');
  };
  const rename = async (p) => {
    const n = ((await askText('Rename participant', p.name)) || '').trim();
    if (!n || n === p.name) return;
    if (dup(n, p.id)) return notify('That name already exists.');
    setPool(pool.map((x) => (x.id === p.id ? { ...x, name: n } : x)));
    set({ participants: bill.participants.map((x) => (x.id === p.id ? { ...x, name: n } : x)) });
  };
  const dropHost = (id) => (bill.hostId === id ? '' : bill.hostId);
  const remove = (p) => {
    setPool(pool.filter((x) => x.id !== p.id));
    set({ participants: bill.participants.filter((x) => x.id !== p.id), hostId: dropHost(p.id) });
  };
  const toggle = (p) => set(has(p.id)
    ? { participants: bill.participants.filter((x) => x.id !== p.id), hostId: dropHost(p.id) }
    : { participants: [...bill.participants, p] });
  return (
    <>
      <p className="muted">Tap names to include them in this bill.</p>
      <div className="chips">{pool.map((p) => (
        <span key={p.id} className={'chip pill' + (has(p.id) ? ' on' : '')}>
          <button type="button" onClick={() => toggle(p)}>{p.name}</button>
          <button type="button" aria-label={'Rename ' + p.name} onClick={() => rename(p)}><Pencil size={13} /></button>
          <button type="button" aria-label={'Remove ' + p.name} onClick={() => remove(p)}><X size={14} /></button>
        </span>))}</div>
      <div className="inline"><input placeholder="Add a name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button className="btn sm" onClick={add}><Plus size={16} /> Add</button></div>
      {bill.participants.length > 0 && (
        <div className="card pad">
          <b>Who paid first? (Host)</b>
          <small>The host pays the restaurant and gets paid back by everyone else.</small>
          <Chips people={bill.participants} selected={[bill.hostId]} onToggle={(id) => set({ hostId: id })} />
          <label>BCA account number (optional)
            <input inputMode="numeric" placeholder="e.g. 1234567890" value={bill.bca?.number || ''} onChange={(e) => set({ bca: { ...bill.bca, number: e.target.value.replace(/\D/g, '') } })} /></label>
          <label>Account holder name (optional)
            <input value={bill.bca?.name || ''} onChange={(e) => set({ bca: { ...bill.bca, name: e.target.value } })} /></label>
        </div>
      )}
    </>
  );
}

function Items({ bill, set }) {
  const ids = bill.participants.map((p) => p.id);
  const upd = (id, patch) => set({ items: bill.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });
  const add = () => set({ items: [...bill.items, { id: uid(), name: '', qty: 1, unitPrice: 0, participants: [...ids], mode: 'equal', allocations: {} }] });
  const res = useMemo(() => computeBill(bill), [bill]);
  return (
    <>
      {bill.items.map((it) => {
        const sel = it.participants.filter((id) => ids.includes(id));
        const total = itemTotal(it);
        const used = sel.reduce((a, id) => a + (Number(it.allocations?.[id]) || 0), 0);
        const toggle = (id) => upd(it.id, { participants: it.participants.includes(id) ? it.participants.filter((x) => x !== id) : [...it.participants, id] });
        return (
          <div key={it.id} className="card pad item">
            <input placeholder="Item name" value={it.name} onChange={(e) => upd(it.id, { name: e.target.value })} />
            <div className="two">
              <label>Qty<input inputMode="numeric" value={num(it.qty)} onChange={(e) => upd(it.id, { qty: parseMoney(e.target.value) })} /></label>
              <label>Unit price (Rp)<input inputMode="numeric" value={num(it.unitPrice)} onChange={(e) => upd(it.id, { unitPrice: parseMoney(e.target.value) })} /></label>
            </div>
            <div className="between"><small>Total</small><b>{fmt(total)}</b></div>
            <small>Shared by</small>
            <Chips people={bill.participants} selected={it.participants} onToggle={toggle} />
            <button type="button" className="link" onClick={() => upd(it.id, { participants: [...ids] })}>Select all</button>
            <div className="seg">
              {['equal', 'custom'].map((m) => <button key={m} className={it.mode === m ? 'on' : ''} onClick={() => upd(it.id, { mode: m })}>{m === 'equal' ? 'Equal' : 'Custom'}</button>)}
            </div>
            {it.mode === 'custom' && <>
              {sel.map((id) => <label key={id} className="between">{bill.participants.find((p) => p.id === id).name}
                <input className="amt" inputMode="numeric" value={num(it.allocations?.[id] || 0)} onChange={(e) => upd(it.id, { allocations: { ...it.allocations, [id]: parseMoney(e.target.value) } })} /></label>)}
              <small className={used === total ? 'okt' : 'badt'}>{used === total ? 'Amounts match the item total' : 'Remaining: ' + fmt(total - used)}</small>
            </>}
            <div className="acts">
              <button onClick={() => set({ items: [...bill.items, { ...it, id: uid(), name: it.name + ' (copy)' }] })}><Copy size={15} /> Duplicate</button>
              <button className="danger" onClick={() => set({ items: bill.items.filter((i) => i.id !== it.id) })}><Trash2 size={15} /> Delete</button>
            </div>
          </div>
        );
      })}
      <button className="btn ghost" onClick={add}><Plus size={16} /> Add menu item</button>
      {res.people.length > 0 && <div className="card pad"><b>Running subtotals</b>
        {res.people.map((p) => <div key={p.id} className="row"><span>{p.name}</span><span>{fmt(p.subtotal)}</span></div>)}</div>}
    </>
  );
}

function Adjust({ bill, set }) {
  const res = useMemo(() => computeBill(bill), [bill]);
  const ids = bill.participants.map((p) => p.id);
  const updFee = (id, patch) => set({ fees: bill.fees.map((f) => (f.id === id ? { ...f, ...patch } : f)) });
  const pctIn = (v, fn) => <input className="amt" inputMode="decimal" value={v} onChange={(e) => fn(e.target.value.replace(/[^\d.]/g, ''))} />;
  return (
    <>
      <div className="card pad">
        <label className="between"><b>Service charge</b><input type="checkbox" checked={bill.service.on} onChange={(e) => set({ service: { ...bill.service, on: e.target.checked } })} /></label>
        {bill.service.on && <label className="between">Percentage (%){pctIn(bill.service.pct, (v) => set({ service: { ...bill.service, pct: v } }))}</label>}
        <label className="between"><b>Tax</b><input type="checkbox" checked={bill.tax.on} onChange={(e) => set({ tax: { ...bill.tax, on: e.target.checked } })} /></label>
        {bill.tax.on && <>
          <label className="between">Percentage (%){pctIn(bill.tax.pct, (v) => set({ tax: { ...bill.tax, pct: v } }))}</label>
          <select value={bill.tax.base} onChange={(e) => set({ tax: { ...bill.tax, base: e.target.value } })}>
            <option value="subtotal">Tax on subtotal only</option><option value="with_service">Tax on subtotal + service charge</option></select></>}
      </div>
      <div className="card pad"><b>Discount</b>
        <div className="seg">{['fixed', 'percent'].map((t) => <button key={t} className={bill.discount.type === t ? 'on' : ''} onClick={() => set({ discount: { type: t, value: 0 } })}>{t === 'fixed' ? 'Amount (Rp)' : 'Percent (%)'}</button>)}</div>
        <input inputMode="decimal" placeholder="0" value={num(bill.discount.value)}
          onChange={(e) => set({ discount: { ...bill.discount, value: bill.discount.type === 'fixed' ? parseMoney(e.target.value) : e.target.value.replace(/[^\d.]/g, '') } })} />
      </div>
      <div className="card pad"><b>Additional fees</b>
        {bill.fees.map((f) => (
          <div key={f.id} className="fee">
            <div className="inline"><input placeholder="Fee name" value={f.name} onChange={(e) => updFee(f.id, { name: e.target.value })} />
              <input inputMode="numeric" placeholder="Rp" value={num(f.amount)} onChange={(e) => updFee(f.id, { amount: parseMoney(e.target.value) })} />
              <button className="icon" aria-label="Delete fee" onClick={() => set({ fees: bill.fees.filter((x) => x.id !== f.id) })}><Trash2 size={18} /></button></div>
            <select value={f.mode} onChange={(e) => updFee(f.id, { mode: e.target.value })}><option value="proportional">Split proportionally</option><option value="selected">Assign to selected people</option></select>
            {f.mode === 'selected' && <Chips people={bill.participants} selected={f.participants || []} onToggle={(id) => updFee(f.id, { participants: (f.participants || []).includes(id) ? f.participants.filter((x) => x !== id) : [...(f.participants || []), id] })} />}
          </div>))}
        <button className="btn ghost" onClick={() => set({ fees: [...bill.fees, { id: uid(), name: '', amount: 0, mode: 'proportional', participants: [...ids] }] })}><Plus size={16} /> Add fee</button>
      </div>
      <div className="card pad"><b>Split method</b>
        <div className="seg">{[['item', 'Item-based'], ['equal', 'Equal split']].map(([m, l]) => <button key={m} className={bill.mode === m ? 'on' : ''} onClick={() => set({ mode: m })}>{l}</button>)}</div></div>
      <div className="card pad"><b>Calculation</b>
        <div className="row"><span>Subtotal</span><span>{fmt(res.subtotal)}</span></div>
        {res.service > 0 && <div className="row"><span>Service ({bill.service.pct}%)</span><span>{fmt(res.service)}</span></div>}
        {res.tax > 0 && <div className="row"><span>Tax ({bill.tax.pct}%)</span><span>{fmt(res.tax)}</span></div>}
        {res.fees > 0 && <div className="row"><span>Additional fees</span><span>{fmt(res.fees)}</span></div>}
        {res.discount > 0 && <div className="row"><span>Discount</span><span>-{fmt(res.discount)}</span></div>}
        <div className="row big"><span>Grand total</span><span>{fmt(res.grand)}</span></div></div>
    </>
  );
}

export default function BillWizard({ initial, pool, setPool, onSave, onCancel }) {
  const [bill, setBill] = useState(initial);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState([]);
  const set = (patch) => setBill((b) => ({ ...b, ...patch }));
  const next = () => {
    if (step === 0 && !bill.name.trim()) return setErrors(['Add a restaurant or venue name.']);
    if (step === 1 && !bill.participants.length) return setErrors(['Select at least one participant.']);
    if (step === 1 && !bill.participants.some((p) => p.id === bill.hostId)) return setErrors(['Choose who paid first (the host).']);
    setErrors([]); setStep(step + 1);
  };
  const finish = () => { const e = computeBill(bill).errors; if (e.length) return setErrors(e); onSave(bill); };
  return (
    <div className="page">
      <div className="steps">{STEPS.map((s, i) => <button key={s} className={i === step ? 'on' : i < step ? 'done' : ''} onClick={() => i <= step && setStep(i)}>{i + 1}. {s}</button>)}</div>
      {step === 0 && <div className="card pad">
        <label>Restaurant / venue<input value={bill.name} placeholder="e.g. Hanwo Korean BBQ" onChange={(e) => set({ name: e.target.value })} /></label>
        <label>Date<input type="date" value={bill.date} onChange={(e) => set({ date: e.target.value })} /></label>
        <label>Notes (optional)<textarea rows="3" value={bill.notes} onChange={(e) => set({ notes: e.target.value })} /></label>
        <small>Currency: Indonesian Rupiah (IDR)</small></div>}
      {step === 1 && <People bill={bill} set={set} pool={pool} setPool={setPool} />}
      {step === 2 && <Items bill={bill} set={set} />}
      {step === 3 && <Adjust bill={bill} set={set} />}
      {errors.length > 0 && <div className="errors">{errors.map((e) => <div key={e}>{e}</div>)}</div>}
      <div className="stack">
        {step < 3 ? <button className="btn" onClick={next}>Next</button> : <button className="btn" onClick={finish}>Calculate &amp; save</button>}
        <button className="btn ghost" onClick={step === 0 ? onCancel : () => { setErrors([]); setStep(step - 1); }}>{step === 0 ? 'Cancel' : 'Back'}</button>
      </div>
    </div>
  );
}
