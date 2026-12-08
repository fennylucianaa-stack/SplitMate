import { fmt } from './money.js';
export const dateText = (d) => {
  const x = new Date(d);
  return isNaN(x) ? String(d || '') : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};

const payBlock = (b) => {
  const h = b.participants.find((p) => p.id === b.hostId);
  if (!h) return '';
  const bca = b.bca && b.bca.number ? '\nBCA ' + b.bca.number + (b.bca.name ? ' a.n. ' + b.bca.name : '') : '';
  return '\n\nTRANSFER TO HOST: ' + h.name + bca;
};

export function summaryText(b, r) {
  const rows = r.people.map((p, i) => (i + 1) + '. ' + p.name + ' – ' + fmt(p.final)).join('\n');
  return 'SPLITMATE – BILL SUMMARY\n\nRestaurant: ' + b.name + '\nDate: ' + dateText(b.date) +
    '\n\nPAYMENT BREAKDOWN:\n\n' + rows + '\n\nGRAND TOTAL: ' + fmt(r.grand) + payBlock(b) + '\n\nThank you for using SplitMate!';
}
export function personText(b, p) {
  const items = p.items.map((i) => '- ' + i.name + ': ' + fmt(i.amount)).join('\n');
  return 'SPLITMATE – YOUR PAYMENT\n\nRestaurant: ' + b.name + '\nDate: ' + dateText(b.date) + '\n\n' + p.name +
    (items ? '\n' + items : '') + '\n\nAMOUNT TO PAY: ' + fmt(p.final) + payBlock(b) + '\n\nThank you for using SplitMate!';
}
export const whatsappUrl = (text) => 'https://wa.me/?text=' + encodeURIComponent(text);
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select();
    const ok = document.execCommand('copy'); t.remove(); return ok;
  }
}
