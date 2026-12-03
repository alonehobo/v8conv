// Feature order from precedence counts: { name: { n, after: { other: count } } }.

/** Topological order over the majority "a seen before b" relation; ties keep first-seen order. */
export function mergeOrder(pairs) {
  const names = Object.keys(pairs || {});
  const cnt = (a, b) => pairs[b]?.after?.[a] || 0; // a seen before b
  const before = (a, b) => cnt(a, b) > cnt(b, a);
  const out = [];
  const left = new Set(names);
  while (left.size) {
    const free = names.filter((a) => left.has(a) && ![...left].some((b) => b !== a && before(b, a)));
    const pick = free[0] ?? names.find((a) => left.has(a));
    out.push(pick);
    left.delete(pick);
  }
  return out;
}
