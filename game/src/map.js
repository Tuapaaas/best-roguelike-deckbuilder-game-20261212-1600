// The branching tower map: 9 floors of connected rooms ending in the boss.
// Node kinds: battle, elite, rest, shop, event, boss.

export const NODE_META = {
  battle: { icon: '⚔', label: 'Battle', color: '#ff7a3c' },
  elite: { icon: '♛', label: 'Elite', color: '#ff4d6d' },
  rest: { icon: '☾', label: 'Rest', color: '#3fd0c9' },
  shop: { icon: '⬢', label: 'Shop', color: '#ffb02e' },
  event: { icon: '?', label: 'Event', color: '#b78bff' },
  boss: { icon: '♨', label: 'BOSS', color: '#ff3b30' },
};

export const FLOORS = 9;

export function generateMap(rng) {
  const floors = [];
  for (let f = 0; f < FLOORS; f++) {
    const width = f === FLOORS - 1 ? 1 : rng.int(3, 4);
    const row = [];
    for (let i = 0; i < width; i++) {
      row.push({ id: `${f}-${i}`, floor: f, col: i, kind: 'battle', next: [], visited: false });
    }
    floors.push(row);
  }
  // Connect each node to 1-2 nodes on the floor above (nearby columns).
  for (let f = 0; f < FLOORS - 1; f++) {
    const cur = floors[f];
    const above = floors[f + 1];
    for (const node of cur) {
      const targets = above
        .map((n, i) => ({ n, i, d: Math.abs(i / Math.max(1, above.length - 1) - node.col / Math.max(1, cur.length - 1)) }))
        .sort((a, b) => a.d - b.d);
      node.next.push(targets[0].n.id);
      if (targets[1] && rng.chance(0.55)) node.next.push(targets[1].n.id);
    }
    // Ensure every node above is reachable from somewhere.
    for (const up of above) {
      if (!cur.some((n) => n.next.includes(up.id))) {
        rng.pick(cur).next.push(up.id);
      }
    }
    for (const node of cur) node.next = [...new Set(node.next)];
  }
  // Assign kinds with pacing rules.
  for (let f = 0; f < FLOORS; f++) {
    for (const node of floors[f]) {
      if (f === FLOORS - 1) node.kind = 'boss';
      else if (f === 0) node.kind = 'battle';
      else if (f === FLOORS - 2) node.kind = rng.weighted([['rest', 55], ['shop', 25], ['event', 20]]);
      else if (f === 4) node.kind = rng.weighted([['battle', 45], ['rest', 20], ['shop', 15], ['event', 20]]);
      else {
        node.kind = rng.weighted([
          ['battle', 46], ['elite', f >= 3 ? 14 : 0], ['rest', 13],
          ['shop', 12], ['event', 15],
        ].filter(([, w]) => w > 0));
      }
    }
  }
  // Guarantee at least one shop and one rest in the middle floors.
  const mid = floors.slice(2, 7).flat();
  if (!mid.some((n) => n.kind === 'shop')) rng.pick(mid).kind = 'shop';
  if (!mid.some((n) => n.kind === 'rest')) rng.pick(mid).kind = 'rest';
  return floors;
}

export function nodeById(floors, id) {
  for (const row of floors) {
    const found = row.find((n) => n.id === id);
    if (found) return found;
  }
  return null;
}

export function reachableNodes(floors, currentId) {
  if (!currentId) return floors[0].map((n) => n.id);
  const cur = nodeById(floors, currentId);
  return cur ? cur.next.slice() : [];
}

export function nodePosition(node, floors, width, height) {
  const row = floors[node.floor];
  const cx = width / 2 + 46;
  const x = cx + (node.col - (row.length - 1) / 2) * 162;
  const y = height - 34 - (node.floor / (FLOORS - 1)) * (height - 96);
  return { x, y };
}
