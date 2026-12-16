import { useMemo, useState } from 'react';
import {
 ArrowLeft,
 Copy,
 Share2,
 Pencil,
 Trash2,
 CheckCircle2,
 Link,
} from 'lucide-react';
import { computeBill } from '../utils/calc';
import { isPaid, paidStats } from '../utils/payments';
import { fmt } from '../utils/money';
import {
 summaryText,
 personText,
 whatsappUrl,
 copyText,
 dateText,
} from '../utils/share';
const Row = ({ k, v, neg }) =>
 v ? (
<div className="row">
<span>{k}</span>
<span>{neg ? '-' : ''}{fmt(v)}</span>
</div>
 ) : null;
export default function Summary({
 bill,
 go,
 onEdit,
 onDuplicate,
 onDelete,
 onTogglePaid,
 shareUrl = '',
 readOnly = false,
}) {
 const r = useMemo(() => computeBill(bill), [bill]);
 const [msg, setMsg] = useState('');
 const copy = async (t) => {
   await copyText(t);
   setMsg('Copied!');
   setTimeout(() => setMsg(''), 1500);
 };
 const all = summaryText(bill, r);
 const host = bill.participants.find(
   (p) => p.id === bill.hostId
 );
 const st = paidStats(bill);
 const bca =
   bill.bca && bill.bca.number ? bill.bca : null;
 return (
<div className="page">
     {!readOnly && (
<button
         className="link back"
         onClick={() => go('history')}
>
<ArrowLeft size={16} /> History
</button>
     )}
<div className="between">
<h2>{bill.name}</h2>
       {st.all && (
<span className="badge paid">PAID</span>
       )}
</div>
<small>
       {dateText(bill.date)} · {bill.participants.length} participants ·{' '}
       {bill.mode === 'equal'
         ? 'Equal split'
         : 'Item-based split'}
</small>
     {bill.notes && (
<p className="muted">{bill.notes}</p>
     )}
<div className="card total">
<small>Grand total</small>
<b>{fmt(r.grand)}</b>
<span className={r.balanced ? 'ok' : 'bad'}>
<CheckCircle2 size={16} />
         {r.balanced
           ? 'All payments are balanced!'
           : 'Payments do not add up'}
</span>
</div>
     {host && (
<div className="card pad host">
<small>Host · paid the restaurant first</small>
<b>{host.name}</b>
         {bca && (
<div className="between">
<span>
               BCA {bca.number}
               {bca.name
                 ? ' a.n. ' + bca.name
                 : ''}
</span>
<button
               className="link"
               onClick={() => copy(bca.number)}
>
               Copy number
</button>
</div>
         )}
</div>
     )}
<div className="between">
<small>
         {st.paid} of {st.total} paid
</small>
<div className="bar" aria-hidden="true">
<i
           style={{
             width:
               (st.total
                 ? (st.paid / st.total) * 100
                 : 0) + '%',
           }}
         />
</div>
</div>
<p className="muted">
       {bill.mode === 'equal'
         ? 'Method: final bill divided equally; leftover rupiah go to the largest remainders.'
         : 'Method: each person pays their items plus a share of tax, service, discount and fees in proportion to their subtotal (largest-remainder rounding).'}
</p>
     {r.people.map((p) => {
       const isHost = p.id === bill.hostId;
       const paid = isPaid(bill, p.id);
       return (
<div
           key={p.id}
           className={
             'card pad person' +
             (paid ? ' paidcard' : '')
           }
>
<div className="between">
<b>
               {p.name}{' '}
               {isHost && (
<span className="badge">Host</span>
               )}
</b>
<b className="blue">
               {fmt(p.final)}
</b>
</div>
           {p.items.map((i, n) => (
<Row
               key={n}
               k={i.name}
               v={i.amount}
             />
           ))}
           {bill.mode === 'item' && (
<div className="sep">
<Row k="Subtotal" v={p.subtotal} />
<Row k="Service charge" v={p.service} />
<Row k="Tax" v={p.tax} />
<Row k="Additional fees" v={p.fees} />
<Row
                 k="Discount"
                 v={p.discount}
                 neg
               />
</div>
           )}
           {isHost ? (
<div className="paid-status">
<span className="badge paid">
                 ✓ Host · Paid upfront
</span>
</div>
           ) : readOnly ? (
<div className="paid-status">
<span
                 className={`badge ${
                   paid ? 'paid' : 'unpaid'
                 }`}
>
                 {paid ? '✓ Paid' : 'Not paid yet'}
</span>
</div>
           ) : (
<label className="paidrow">
<input
                 type="checkbox"
                 checked={paid}
                 onChange={() =>
                   onTogglePaid(bill.id, p.id)
                 }
               />
<span>
                 {paid
                   ? 'Transferred ✓'
                   : 'Mark as transferred'}
</span>
</label>
           )}
<div className="acts">
<button
               onClick={() =>
                 copy(personText(bill, p))
               }
>
<Copy size={15} /> Copy
</button>
<a
               href={whatsappUrl(personText(bill, p))}
               target="_blank"
               rel="noreferrer"
>
<Share2 size={15} /> WhatsApp
</a>
             {!isHost && paid && host && !readOnly && (
<a
                 href={whatsappUrl(
                   p.name +
                   ' has transferred ' +
                   fmt(p.final) +
                   ' to ' +
                   host.name +
                   ' for ' +
                   bill.name +
                   '.'
                 )}
                 target="_blank"
                 rel="noreferrer"
>
<Share2 size={15} /> Tell host
</a>
             )}
</div>
</div>
       );
     })}
<div className="stack">
<button
         className="btn"
         onClick={() =>
           copy(
             all +
             (shareUrl
               ? '\n\nLink Bill:\n' + shareUrl
               : '')
           )
         }
>
<Link size={16} /> Copy Bill Link
</button>
<a
         className="btn wa"
         href={whatsappUrl(
           all +
           (shareUrl
             ? '\n\nLink Bill:\n' + shareUrl
             : '')
         )}
         target="_blank"
         rel="noreferrer"
>
<Share2 size={16} /> Share Bill
</a>
       {!readOnly && (
<div className="acts">
<button onClick={() => onEdit(bill)}>
<Pencil size={15} /> Edit
</button>
<button onClick={() => onDuplicate(bill)}>
<Copy size={15} /> Duplicate
</button>
<button
             className="danger"
             onClick={() => onDelete(bill)}
>
<Trash2 size={15} /> Delete
</button>
</div>
       )}
</div>
</div>
 );
}
