import { useState, useEffect } from 'react';
import { load, save } from './utils/storage';
import { uid } from './utils/money';
import { askConfirm } from './utils/dialog';
import Nav from './components/Nav';
import Home from './components/Home';
import BillWizard, { blankBill } from './components/BillWizard';
import Summary from './components/Summary';
import History from './components/History';
import Settings from './components/Settings';

export default function App() {
  const [data, setData] = useState(load);
  const [view, setView] = useState({ name: 'home' });
  useEffect(() => { save(data); }, [data]);
  const go = (name, extra = {}) => { setView({ name, ...extra }); window.scrollTo(0, 0); };
  const setPool = (people) => setData((d) => ({ ...d, people }));
  const saveBill = (b) => {
    setData((d) => ({ ...d, transactions: d.transactions.some((t) => t.id === b.id) ? d.transactions.map((t) => (t.id === b.id ? b : t)) : [b, ...d.transactions] }));
    go('summary', { id: b.id });
  };
  const togglePaid = (billId, pid) => setData((d) => ({ ...d, transactions: d.transactions.map((t) => (t.id === billId ? { ...t, paid: { ...(t.paid || {}), [pid]: !(t.paid && t.paid[pid]) } } : t)) }));
  const edit = (b) => go('create', { bill: b });
  const duplicate = (b) => go('create', { bill: { ...b, id: uid(), name: b.name + ' (copy)', paid: {}, createdAt: Date.now() } });
  const remove = async (b) => {
    if (!(await askConfirm('Delete "' + b.name + '"?'))) return;
    setData((d) => ({ ...d, transactions: d.transactions.filter((t) => t.id !== b.id) }));
    go('history');
  };
  const bill = view.name === 'summary' ? data.transactions.find((t) => t.id === view.id) : null;
  const active = { summary: 'history' }[view.name] || view.name;
  return (
    <>
      <Nav active={active} go={go} />
      <main>
        {view.name === 'home' && <Home transactions={data.transactions} go={go} />}
        {view.name === 'create' && <BillWizard key={view.bill?.id || 'new'} initial={view.bill || blankBill()} pool={data.people} setPool={setPool} onSave={saveBill} onCancel={() => go('home')} />}
        {view.name === 'summary' && (bill ? <Summary bill={bill} go={go} onTogglePaid={togglePaid} onEdit={edit} onDuplicate={duplicate} onDelete={remove} /> : <History transactions={data.transactions} go={go} onEdit={edit} onDuplicate={duplicate} onDelete={remove} />)}
        {view.name === 'history' && <History transactions={data.transactions} go={go} onEdit={edit} onDuplicate={duplicate} onDelete={remove} />}
        {view.name === 'settings' && <Settings data={data}
          onResetTx={async () => (await askConfirm('Delete all saved transactions? This cannot be undone.', 'Reset')) && setData((d) => ({ ...d, transactions: [] }))}
          onResetPeople={async () => (await askConfirm('Clear saved participants?', 'Clear')) && setData((d) => ({ ...d, people: [] }))} />}
      </main>
    </>
  );
}
