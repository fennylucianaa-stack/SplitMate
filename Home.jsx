import { Plus, ChevronRight, Users, Receipt, History, Wallet } from 'lucide-react';
import { computeBill } from '../utils/calc';
import { fmt } from '../utils/money';
import { dateText } from '../utils/share';
import { paidStats } from '../utils/payments';

export const sortTx = (t) => [...t].sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.createdAt - a.createdAt);

export function TxRow({ t, onOpen }) {
  const r = computeBill(t);
  const st = paidStats(t);
  return (
    <button className="card tx" onClick={() => onOpen(t.id)}>
      <span className="ticon"><Receipt size={20} /></span>
      <span className="grow"><b>{t.name}</b><small>{dateText(t.date)} · <Users size={12} /> {t.participants.length}</small></span>
      <span className="amtcol"><b>{fmt(r.grand)}</b>
        <span className={'badge' + (st.all ? ' paid' : '')}>{st.all ? 'PAID' : st.paid + '/' + st.total + ' paid'}</span></span><ChevronRight size={18} color="#7A6F58" />
    </button>
  );
}

export default function Home({ transactions, go }) {
  const recent = sortTx(transactions).slice(0, 3);
  const calculated = transactions.filter((t) => computeBill(t).grand > 0).length;
  return (
    <div className="page">
      <section className="hero">
        <h1>Split the Bill, <span>Keep the Bond.</span></h1>
        <p>The smarter way to split every expense. Easy, accurate, and stress-free.</p>
        <button className="cta" onClick={() => go('create')}><Plus size={22} /> Create New Bill</button>
        <small>Start splitting your next dining experience.</small>
      </section>
      <section className="card stats">
        <div><b>{transactions.length}</b><small>Total Transactions</small></div>
        <div><b>{calculated}</b><small>Total Bills Calculated</small></div>
      </section>
      <section className="quick">
        {[['create', Receipt, 'New Bill'], ['history', History, 'Transaction History'], ['history', Wallet, 'Manage Expenses']].map(([to, Icon, label]) => (
          <button key={label} className="card q" onClick={() => go(to)}><span className="ticon"><Icon size={20} /></span>{label}</button>
        ))}
      </section>
      <div className="head"><div><h2>Recent Transactions</h2><small>Your latest shared expenses.</small></div>
        {recent.length > 0 && <button className="link" onClick={() => go('history')}>View All</button>}</div>
      {recent.length === 0 ? (
        <div className="card empty"><b>No bills yet.</b><p>Create your first bill!</p><button className="btn" onClick={() => go('create')}>Create Your First Bill</button></div>
      ) : <div className="list">{recent.map((t) => <TxRow key={t.id} t={t} onOpen={(id) => go('summary', { id })} />)}</div>}
    </div>
  );
}
