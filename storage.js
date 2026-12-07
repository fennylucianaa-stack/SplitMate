// localStorage only: data stays in this browser. Swap load/save for an API client later.
const KEY = 'splitmate.v1';
const empty = () => ({ transactions: [], people: [] });
export function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (!d || typeof d !== 'object') return empty();
    return {
      transactions: Array.isArray(d.transactions) ? d.transactions.filter((t) => t && t.id && Array.isArray(t.participants) && Array.isArray(t.items)) : [],
      people: Array.isArray(d.people) ? d.people.filter((p) => p && p.id && p.name) : [],
    };
  } catch { return empty(); }
}
export function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* storage full or blocked */ } }
