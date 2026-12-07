import { useState } from 'react';
import { Search, Pencil, Copy, Trash2 } from 'lucide-react';
import { TxRow, sortTx } from './Home';

export default function History({ transactions, go, onEdit, onDuplicate, onDelete }) {
  const [q, setQ] = useState('');
  const [date, setDate] = useState('');
  const rows = sortTx(transactions).filter((t) => t.name.toLowerCase().includes(q.toLowerCase()) && (!date || t.date === date));
  return (
    <div className="page">
      <h2>Transaction History</h2>
      <div className="filters">
        <label className="search"><Search size={18} /><input placeholder="Search restaurant" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Filter by date" />
      </div>
      {rows.length === 0 ? (
        <div className="card empty"><b>{transactions.length ? 'No matching bills.' : 'No bills yet.'}</b>
          <button className="btn" onClick={() => go('create')}>Create New Bill</button></div>
      ) : rows.map((t) => (
        <div key={t.id} className="hrow">
          <TxRow t={t} onOpen={(id) => go('summary', { id })} />
          <div className="acts">
            <button onClick={() => onEdit(t)}><Pencil size={15} /> Edit</button>
            <button onClick={() => onDuplicate(t)}><Copy size={15} /> Duplicate</button>
            <button className="danger" onClick={() => onDelete(t)}><Trash2 size={15} /> Delete</button>
          </div>
        </div>
      ))}
    </div>
  );
}
