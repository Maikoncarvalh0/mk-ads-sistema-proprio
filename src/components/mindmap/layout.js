export const NODE_H = 42;
export const COL_STEP = 300;
export const V_GAP = 14;

const BRANCH_COLORS = [
  '#63B3ED', '#9AE6B4', '#F6AD55', '#FC8181',
  '#B794F6', '#81E6D9', '#F6E05E', '#F687B3',
];

export function measureWidth(text) {
  const len = (text || '').length;
  return Math.min(280, Math.max(150, 34 + len * 7.4));
}

export function buildChildrenMap(nodes) {
  const childrenOf = new Map();
  nodes.forEach(n => {
    if (!n.parentId) return;
    if (!childrenOf.has(n.parentId)) childrenOf.set(n.parentId, []);
    childrenOf.get(n.parentId).push(n);
  });
  return childrenOf;
}

export function layoutTree(nodes) {
  const root = nodes.find(n => !n.parentId);
  if (!root) return { positions: {}, childrenOf: new Map(), colors: {} };

  const childrenOf = buildChildrenMap(nodes);
  const positions = {};
  let cursorY = 0;

  const place = (node, depth) => {
    const w = measureWidth(node.text);
    const kids = childrenOf.get(node.id) || [];
    let y;
    if (kids.length === 0) {
      y = cursorY;
      cursorY += NODE_H + V_GAP;
    } else {
      const ys = kids.map(k => place(k, depth + 1));
      y = (ys[0] + ys[ys.length - 1]) / 2;
    }
    positions[node.id] = { x: depth * COL_STEP, y, w };
    return y;
  };

  place(root, 0);

  const minY = Math.min(...Object.values(positions).map(p => p.y));
  Object.values(positions).forEach(p => { p.y -= minY; });

  const colors = {};
  (childrenOf.get(root.id) || []).forEach((child, i) => {
    const color = BRANCH_COLORS[i % BRANCH_COLORS.length];
    const paint = (id) => {
      colors[id] = color;
      (childrenOf.get(id) || []).forEach(k => paint(k.id));
    };
    paint(child.id);
  });

  return { positions, childrenOf, colors, root };
}

export function descendantsOf(childrenOf, id) {
  const out = [id];
  (childrenOf.get(id) || []).forEach(child => out.push(...descendantsOf(childrenOf, child.id)));
  return out;
}

export function countDescendants(childrenOf, id) {
  return descendantsOf(childrenOf, id).length - 1;
}

export function branchColor(colors, node) {
  return colors[node.id] || 'rgba(255,255,255,0.7)';
}

export function edgePath(parentPos, childPos) {
  const sx = parentPos.x + parentPos.w;
  const sy = parentPos.y + NODE_H / 2;
  const ex = childPos.x;
  const ey = childPos.y + NODE_H / 2;
  const midX = (sx + ex) / 2;
  return `M ${sx} ${sy} C ${midX} ${sy}, ${midX} ${ey}, ${ex} ${ey}`;
}