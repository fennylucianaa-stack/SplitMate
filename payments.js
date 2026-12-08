// The host paid the restaurant up front, so the host's own share counts as paid.
export const isPaid = (b, id) => id === b.hostId || !!(b.paid && b.paid[id]);
export function paidStats(b) {
  const total = b.participants.length;
  const paid = b.participants.filter((p) => isPaid(b, p.id)).length;
  return { paid, total, all: total > 0 && paid === total };
}
