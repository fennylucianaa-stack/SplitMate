import { useMemo, useState } from 'react';
import { ArrowLeft, Copy, Share2, Pencil, Trash2, CheckCircle2 } from 'lucide-react';
import { computeBill } from '../utils/calc';
import { fmt } from '../utils/money';
import { summaryText, personText, whatsappUrl, copyText, dateText } from '../utils/share';

const Row = ({ k, v, neg }) => (v ? <div className="row"><span>{k}</span><span>{neg ? '-' : ''}{fmt(v)}</span></div> : null);

export default function Summary({ bill, go, onEdit, onDuplicate, onDelete }) {
  const r = useMemo(() => computeBill(bill), [bill]);
  const [msg, setMsg] = useState('');
  const copy = async (t) => { await copyText(t); setMsg('Copied!'); setTimeout(() => setMsg(''), 1500); };
  const all = summaryText(bill, r);
  return (
    <div className="page">
      <button className="link back" onClick={() => go('history')}><ArrowLeft size={16} /> History</button>
      <h2>{bill.name}</h2>
      <small>{dateText(bill.date)} · {bill.participants.length} participants · {bill.mode === 'equal' ? 'Equal split' : 'Item-based split'}</small>
      {bill.notes && <p className="muted">{bill.notes}</p>}
      <div className="card total"><small>Grand total</small><b>{fmt(r.grand)}</b>
        <span className={r.balanced ? 'ok' : 'bad'}><CheckCircle2 size={16} /> {r.balanced ? 'All payments are balanced!' : 'Payments do not add up'}</span></div>
      <p className="muted">
        {bill.mode === 'equal' ? 'Method: final bill divided equally; leftover rupiah go to the largest remainders.'
          : 'Method: each person pays their items plus a share of tax, service, discount and fees in proportion to their subtotal (largest-remainder rounding).'}
      </p>
      {r.people.map((p) => (
        <div key={p.id} className="card pad person">
          <div className="between"><b>{p.name}</b><b className="blue">{fmt(p.final)}</b></div>
          {p.items.map((i, n) => <Row key={n} k={i.name} v={i.amount} />)}
          {bill.mode === 'item' && <div className="sep">
            <Row k="Subtotal" v={p.subtotal} /><Row k="Service charge" v={p.service} /><Row k="Tax" v={p.tax} />
            <Row k="Additional fees" v={p.fees} /><Row k="Discount" v={p.discount} neg /></div>}
          <div className="acts">
            <button onClick={() => copy(personText(bill, p))}><Copy size={15} /> Copy</button>
            <a href={whatsappUrl(personText(bill, p))} target="_blank" rel="noreferrer"><Share2 size={15} /> WhatsApp</a>
          </div>
        </div>
      ))}
      <div className="stack">
        <button className="btn" onClick={() => copy(all)}><Copy size={16} /> Copy full summary</button>
        <a className="btn wa" href={whatsappUrl(all)} target="_blank" rel="noreferrer"><Share2 size={16} /> Share to WhatsApp</a>
        <div className="acts">
          <button onClick={() => onEdit(bill)}><Pencil size={15} /> Edit</button>
          <button onClick={() => onDuplicate(bill)}><Copy size={15} /> Duplicate</button>
          <button className="danger" onClick={() => onDelete(bill)}><Trash2 size={15} /> Delete</button>
        </div>
      </div>
      {msg && <div className="toast">{msg}</div>}
    </div>
  );
}
