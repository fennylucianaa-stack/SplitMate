import { useState, useEffect } from 'react';
import { load, save } from './utils/storage';
import { uid } from './utils/money';
import { askConfirm } from './utils/dialog';
import { supabase } from './lib/supabase';
import {
 createBill,
 getSharedBill,
 updateBill,
 deleteBill,
} from './lib/bills';
import Nav from './components/Nav';
import Home from './components/Home';
import BillWizard, { blankBill } from './components/BillWizard';
import Summary from './components/Summary';
import History from './components/History';
import Settings from './components/Settings';
const OWNER_KEY = 'splitmate.owners.v1';
// Load saved owner tokens
function loadOwners() {
 try {
   return JSON.parse(localStorage.getItem(OWNER_KEY)) || {};
 } catch {
   return {};
 }
}
export default function App() {
 // Main application data
 const [data, setData] = useState(() => {
   const saved = load();
   return {
     ...saved,
     people: Array.isArray(saved?.people)
       ? saved.people
       : [],
     transactions: Array.isArray(saved?.transactions)
       ? saved.transactions
       : [],
   };
 });
 const [owners, setOwners] = useState(loadOwners);
 const [view, setView] = useState({ name: 'home' });
 const [sharedBill, setSharedBill] = useState(null);
 const [loading, setLoading] = useState(false);
 const [error, setError] = useState('');
 // Update participant pool
 const setPool = (update) => {
 setData((current) => {
   const nextPeople =
     typeof update === 'function'
       ? update(current.people)
       : update;
   return {
     ...current,
     people: Array.isArray(nextPeople)
       ? nextPeople
       : current.people,
   };
 });
};
 // Save application data
 useEffect(() => {
   save(data);
 }, [data]);
 // Save owner tokens
 useEffect(() => {
   localStorage.setItem(
     OWNER_KEY,
     JSON.stringify(owners)
   );
 }, [owners]);
 // Load shared bill from URL
 useEffect(() => {
   const match = window.location.pathname.match(
     /^\/b\/([0-9a-f-]+)\/?$/i
   );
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
       if (!cancelled) {
         setError(
           err.message || 'Could not load this bill.'
         );
       }
     } finally {
       if (!cancelled) {
         setLoading(false);
       }
     }
   }
   loadShared();
   return () => {
     cancelled = true;
   };
 }, []);
 // Navigation
 const go = (name, extra = {}) => {
   setView({ name, ...extra });
   window.scrollTo(0, 0);
 };
 // Save or update bill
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
       savedBill = {
         ...bill,
         id: result.id,
       };
       owner = {
         share_token: result.share_token,
         edit_token: result.edit_token,
       };
       setOwners((current) => ({
         ...current,
         [result.id]: owner,
       }));
     }
     setData((current) => ({
       ...current,
       transactions: [
         savedBill,
         ...current.transactions.filter(
           (t) => t.id !== savedBill.id
         ),
       ],
     }));
     go('summary', { id: savedBill.id });
   } catch (err) {
     alert('Could not save bill: ' + err.message);
   }
 };
 // Toggle payment status
 const togglePaid = async (billId, pid) => {
   const bill = data.transactions.find(
     (t) => t.id === billId
   );
   if (!bill) return;
   const updated = {
     ...bill,
     paid: {
       ...(bill.paid || {}),
       [pid]: !(bill.paid && bill.paid[pid]),
     },
   };
   setData((current) => ({
     ...current,
     transactions: current.transactions.map((t) =>
t.id === billId ? updated : t
     ),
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
       alert(
         'Could not update payment status: ' + err.message
       );
     }
   }
 };
 // Edit bill
 const edit = (bill) => {
   go('create', { bill });
 };
 // Duplicate bill
 const duplicate = (bill) => {
   go('create', {
     bill: {
       ...bill,
       id: uid(),
       name: bill.name + ' (copy)',
       paid: {},
       createdAt: Date.now(),
     },
   });
 };
 // Delete bill
 const remove = async (bill) => {
   if (
     !(await askConfirm(
       'Delete "' + bill.name + '"?'
     ))
   ) {
     return;
   }
   const owner = owners[bill.id];
   try {
     if (owner) {
       await deleteBill(
         owner.share_token,
         owner.edit_token
       );
     }
     setData((current) => ({
       ...current,
       transactions: current.transactions.filter(
         (t) => t.id !== bill.id
       ),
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
 // Loading shared bill
 if (loading) {
   return (
<main className="page">
       Loading shared bill...
</main>
   );
 }
 // Error state
 if (error) {
   return (
<main className="page">
       {error}
</main>
   );
 }
 // Shared bill page
 if (view.name === 'shared') {
   return (
<>
<Nav
         active="history"
         go={go}
         hideTabs
       />
<div className="shared-summary">
         {sharedBill ? (
<Summary
             bill={sharedBill}
             readOnly
           />
         ) : (
<main className="page">
             Bill not found.
</main>
         )}
</div>
</>
   );
 }
 // Current selected bill
 const bill =
   view.name === 'summary'
     ? data.transactions.find(
         (t) => t.id === view.id
       )
     : null;
 const owner = bill ? owners[bill.id] : null;
 const shareUrl = owner
   ? `${window.location.origin}/b/${owner.share_token}`
   : '';
 const active =
   { summary: 'history' }[view.name] || view.name;
 return (
<>
<Nav
       active={active}
       go={go}
     />
<main>
       {/* HOME */}
       {view.name === 'home' && (
<Home
           transactions={data.transactions}
           go={go}
         />
       )}
       {/* CREATE BILL */}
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
       {/* BILL SUMMARY */}
       {view.name === 'summary' && (
         bill ? (
<Summary
             bill={bill}
             go={go}
             shareUrl={shareUrl}
             onTogglePaid={togglePaid}
             onEdit={edit}
             onDuplicate={duplicate}
             onDelete={remove}
           />
         ) : (
<History
             transactions={data.transactions}
             go={go}
             onEdit={edit}
             onDuplicate={duplicate}
             onDelete={remove}
           />
         )
       )}
       {/* HISTORY */}
       {view.name === 'history' && (
<History
           transactions={data.transactions}
           go={go}
           onEdit={edit}
           onDuplicate={duplicate}
           onDelete={remove}
         />
       )}
       {/* SETTINGS */}
       {view.name === 'settings' && (
<Settings
           data={data}
           onResetTx={async () => {
             const confirmed = await askConfirm(
               'Delete all saved transactions? This cannot be undone.',
               'Reset'
             );
             if (confirmed) {
               setData((current) => ({
                 ...current,
                 transactions: [],
               }));
             }
           }}
           onResetPeople={async () => {
             const confirmed = await askConfirm(
               'Clear saved participants?',
               'Clear'
             );
             if (confirmed) {
               setData((current) => ({
                 ...current,
                 people: [],
               }));
             }
           }}
         />
       )}
</main>
</>
 );
}
