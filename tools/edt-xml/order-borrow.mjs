// The place of a feature a context never had, borrowed from contexts of the same kind that had it:
// the feature goes right after the nearest of its predecessors there that the context knows
// (УТ 11.6: a chart of characteristic types' tabular section takes lineNumberLength after attributes
// from those of catalogs and documents). The most frequent verdict of the siblings wins.

/**
 * @param {string} name feature
 * @param {Map<string, number>} rank the context's own order
 * @param {string[][]} siblings learned orders of contexts of the same kind
 * @returns {number|undefined} a rank between the predecessor and the next feature
 */
export function borrowedRank(name, rank, siblings) {
  const votes = new Map();
  for (const order of siblings) {
    const at = order.indexOf(name);
    if (at < 0) continue;
    let pred;
    for (let i = at - 1; i >= 0; i--) if (rank.has(order[i])) { pred = order[i]; break; }
    const key = pred ?? '';
    votes.set(key, (votes.get(key) || 0) + 1);
  }
  if (!votes.size) return undefined;
  const [pred] = [...votes].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
  return pred ? rank.get(pred) + 0.5 : -0.5;
}
