// All money is integer rupiah. Allocation uses BigInt so large totals never lose precision.
export const fmt = (n) => (n < 0 ? '-' : '') + 'Rp' + Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const parseMoney = (s) => parseInt(String(s).replace(/\D/g, ''), 10) || 0;
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

// Largest-remainder allocation: splits `total` by integer `weights`; result always sums to total.
// Ties on remainder go to the lowest index, so output is deterministic.
export function allocate(total, weights) {
  const n = weights.length;
  if (!n) return [];
  const sum = weights.reduce((a, b) => a + b, 0);
  const w = sum > 0 ? weights : weights.map(() => 1);
  const S = BigInt(sum > 0 ? sum : n), T = BigInt(total);
  const base = [], rem = [];
  let used = 0n;
  w.forEach((x, i) => { const p = T * BigInt(x); base[i] = p / S; rem[i] = p % S; used += base[i]; });
  const left = Number(T - used);
  [...w.keys()]
    .sort((a, b) => (rem[a] > rem[b] ? -1 : rem[a] < rem[b] ? 1 : a - b))
    .slice(0, left)
    .forEach((i) => { base[i] += 1n; });
  return base.map(Number);
}

// round(amount * basisPoints / 10000), half up, integer-only
export const percentOf = (amount, bps) => Number((BigInt(amount) * BigInt(bps) * 2n + 10000n) / 20000n);
export const toBps = (pct) => Math.max(0, Math.round((Number(pct) || 0) * 100));
