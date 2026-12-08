import { useState, useEffect } from 'react';
import { load, save } from './utils/storage';
import { uid } from './utils/money';
import { askConfirm } from './utils/dialog';
import { supabase } from './lib/supabase';
import {
 createBill,
 getSharedBill,
 updateBill,
 deleteBill
} from './lib/bills';
import Nav from './components/Nav';
import Home from './components/Home';
import BillWizard, { blankBill } from './components/BillWizard';
import Summary from './components/Summary';
import History from './components/History';
import Settings from './components/Settings';
const OWNER_KEY = 'splitmate.owners.v1';
function loadOwners() {
 try {
   return JSON.parse(localStorage.getItem(OWNER_KEY)) || {};
 } catch {
   return {};
 }
}
export default function App() {
 const [data, setData] = useState(load);
 const [owners, setOwners] = useState(loadOwners);
 const [view, setView] = useState({ name: 'home' });
 const [sharedBill, setSharedBill] = useState(null);
 const [loading, setLoading] = useState(false);
 const [error, setError] = useState('');
 useEffect(() => {
   save(data);
 }, [data]);
 useEffect(() => {
   localStorage.setItem(OWNER_KEY, JSON.stringify(owners));
 }, [owners]);
 useEffect(() => {
   const match = window.location.pathname.match(/^\/b\/([0-9a-f-]+)\/?$/i);
   if (!match) return;
   let cancelled = false;
   async function loadShared() {
     setLoading(true);
     try {
       const result = await getSharedBill(match[1]);
       if (!cancelled) {
         if (!result || !result.bill_data) {
           setError('Bill not found.');
         } else {
           setSharedBill(result.bill_data);
           setView({ name: 'shared' });
         }
       }
     } catch (err) {
       if (!cancelled) setError(err.message || 'Could not load this bill.');
     } finally {
       if (!cancelled) setLoading(false);
     }
   }
   loadShared();
   return () => { cancelled = true; };
 }, []);
 const go = (name, extra = {}) => {
   setView({ name, ...extra });
   window.scrollTo(0, 0);
 };
 const setPool = (people) => {
   setData((d) => ({ ...d, people }));
 };
 const saveBill = async (bill) => {
   try {
     let savedBill = bill;
     let owner = owners[bill.id];
     if (owner) {
       await updateBill(
         owner.share_token,
         owner.edit_token,
         bill
       );
     } else {
       const result = await createBill(bill);
       savedBill = { ...bill, id: result.id };
       owner = {
         share_token: result.share_token,
         edit_token: result.edit_token
       };
       setOwners((current) => ({
         ...current,
         [result.id]: owner
       }));
     }
     setData((d) => ({
       ...d,
       transactions: [
         savedBill,
         ...d.transactions.filter((t) => t.id !== savedBill.id)
       ]
     }));
     go('summary', { id: savedBill.id });
   } catch (err) {
     alert('Could not save bill: ' + err.message);
   }
 };
 const togglePaid = async (billId, pid) => {
   const bill = data.transactions.find((t) => t.id === billId);
   if (!bill) return;
   const updated = {
     ...bill,
     paid: {
       ...(bill.paid || {}),
       [pid]: !(bill.paid && bill.paid[pid])
     }
   };
   setData((d) => ({
     ...d,
     transactions: d.transactions.map((t) =>
t.id === billId ? updated : t
     )
   }));
   const owner = owners[billId];
   if (owner) {
     try {
       await updateBill(
         owner.share_token,
         owner.edit_token,
         updated
       );
     } catch (err) {
       alert('Could not update payment status: ' + err.message);
     }
   }
 };
 const edit = (bill) => go('create', { bill });
 const duplicate = (bill) =>
   go('create', {
     bill: {
       ...bill,
       id: uid(),
       name: bill.name + ' (copy)',
       paid: {},
       createdAt: Date.now()
     }
   });
 const remove = async (bill) => {
   if (!(await askConfirm('Delete "' + bill.name + '"?'))) return;
   const owner = owners[bill.id];
   try {
     if (owner) {
       await deleteBill(owner.share_token, owner.edit_token);
     }
     setData((d) => ({
       ...d,
       transactions: d.transactions.filter((t) => t.id !== bill.id)
     }));
     setOwners((current) => {
       const next = { ...current };
       delete next[bill.id];
       return next;
     });
     go('history');
   } catch (err) {
     alert('Could not delete bill: ' + err.message);
   }
 };
 if (window.location.pathname.startsWith('/b/')) {
 return (
<main className="page">
<h2>Shared Bill Debug</h2>
<p>Loading: {String(loading)}</p>
<p>Error: {error || 'None'}</p>
<p>Bill loaded: {String(!!sharedBill)}</p>
</main>
 );
}
 if (loading) {
   return <main className="page">Loading shared bill...</main>;
 }
 if (error) {
   return <main className="page">{error}</main>;
 }
 if (view.name === 'shared') {
   return sharedBill
     ? <Summary bill={sharedBill} readOnly />
     : <main className="page">Bill not found.</main>;
 }
 const bill = view.name === 'summary'
   ? data.transactions.find((t) => t.id === view.id)
   : null;
 const owner = bill ? owners[bill.id] : null;
 const shareUrl = owner
   ? `${window.location.origin}/b/${owner.share_token}`
   : '';
 const active = { summary: 'history' }[view.name] || view.name;
 return (
<>
<Nav active={active} go={go} />
<main>
       {view.name === 'home' && (
<Home transactions={data.transactions} go={go} />
       )}
       {view.name === 'create' && (
<BillWizard
           key={view.bill?.id || 'new'}
           initial={view.bill || blankBill()}
           pool={data.people}
           setPool={setPool}
           onSave={saveBill}
           onCancel={() => go('home')}
         />
       )}
       {view.name === 'summary' && (
         bill
           ? <Summary
               bill={bill}
               go={go}
               shareUrl={shareUrl}
               onTogglePaid={togglePaid}
               onEdit={edit}
               onDuplicate={duplicate}
               onDelete={remove}
             />
           : <History
               transactions={data.transactions}
               go={go}
               onEdit={edit}
               onDuplicate={duplicate}
               onDelete={remove}
             />
       )}
       {view.name === 'history' && (
<History
           transactions={data.transactions}
           go={go}
           onEdit={edit}
           onDuplicate={duplicate}
           onDelete={remove}
         />
       )}
       {view.name === 'settings' && (
<Settings
           data={data}
           onResetTx={async () =>
             (await askConfirm(
               'Delete all saved transactions? This cannot be undone.',
               'Reset'
             )) && setData((d) => ({ ...d, transactions: [] }))
           }
           onResetPeople={async () =>
             (await askConfirm(
               'Clear saved participants?',
               'Clear'
             )) && setData((d) => ({ ...d, people: [] }))
           }
         />
       )}
</main>
</>
 );
}
