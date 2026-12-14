import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { MindMap } from '@/entities/MindMap';
import {
  Plus, ArrowLeft, ZoomIn, ZoomOut, Maximize2, Trash2,
  ChevronRight, ChevronDown, Undo2, Check, Loader2, Pencil,
} from 'lucide-react';
import {
  NODE_H, layoutTree, descendantsOf, countDescendants,
  branchColor, edgePath,
} from './layout';

const uid = () => `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export default function MindMapEditor({ map, onBack }) {
  const [nodes, setNodes] = useState(map.nodes?.length ? map.nodes : []);
  const [selectedId, setSelectedId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 40, y: 40 });
  const [panning, setPanning] = useState(null);
  const [status, setStatus] = useState('saved');
  const [undoStack, setUndoStack] = useState([]);

  const canvasRef = useRef(null);
  const inputRef = useRef(null);
  const firstRender = useRef(true);

  const fullChildren = useMemo(() => {
    const map = new Map();
    nodes.forEach(n => {
      if (!n.parentId) return;
      if (!map.has(n.parentId)) map.set(n.parentId, []);
      map.get(n.parentId).push(n);
    });
    return map;
  }, [nodes]);

  const { positions, colors } = useMemo(() => {
    const hidden = new Set();
    collapsed.forEach(id => {
      descendantsOf(fullChildren, id).slice(1).forEach(d => hidden.add(d));
    });
    const visible = nodes.filter(n => !hidden.has(n.id));
    return layoutTree(visible);
  }, [nodes, collapsed, fullChildren]);

  const selected = nodes.find(n => n.id === selectedId) || null;

  useEffect(() => {
    if (editingId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingId]);

  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    if (!map?.id) return;
    setStatus('saving');
    const timer = setTimeout(async () => {
      try {
        await MindMap.update(map.id, {
          nodes: nodes.map(n => {
            const p = positions[n.id];
            return p ? { ...n, x: Math.round(p.x), y: Math.round(p.y) } : n;
          }),
        });
        setStatus('saved');
      } catch {
        setStatus('error');
      }
    }, 900);
    return () => clearTimeout(timer);
  }, [nodes, positions, map?.id]);

  const mutate = useCallback((next) => {
    setUndoStack(s => [...s.slice(-40), nodes]);
    setNodes(next);
    setStatus('dirty');
  }, [nodes]);

  const undo = useCallback(() => {
    setUndoStack(stack => {
      if (!stack.length) return stack;
      const prev = stack[stack.length - 1];
      setNodes(prev);
      setEditingId(null);
      setStatus('dirty');
      return stack.slice(0, -1);
    });
  }, []);

  const addNode = useCallback((parentId, text = 'Nova ideia') => {
    if (!parentId) return;
    const node = { id: uid(), text, parentId };
    mutate([...nodes, node]);
    setCollapsed(prev => {
      if (!prev.has(parentId)) return prev;
      const next = new Set(prev);
      next.delete(parentId);
      return next;
    });
    setSelectedId(node.id);
    setEditText(text);
    setEditingId(node.id);
  }, [nodes, mutate]);

  const addSibling = useCallback((nodeId) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;
    if (!node.parentId) { addNode(node.id); return; }
    addNode(node.parentId);
  }, [nodes, addNode]);

  const removeNode = useCallback((nodeId) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node || !node.parentId) return;
    const doomed = descendantsOf(fullChildren, nodeId);
    mutate(nodes.filter(n => !doomed.includes(n.id)));
    setSelectedId(node.parentId);
    setEditingId(null);
  }, [nodes, fullChildren, mutate]);

  const commitEdit = useCallback(() => {
    if (editingId) {
      const text = editText.trim();
      if (text) {
        mutate(nodes.map(n => (n.id === editingId ? { ...n, text } : n)));
      } else {
        const node = nodes.find(n => n.id === editingId);
        if (node && !node.parentId) {
          mutate(nodes.map(n => (n.id === editingId ? { ...n, text: 'Ideia central' } : n)));
        }
      }
    }
    setEditingId(null);
  }, [editingId, editText, nodes, mutate]);

  const startEdit = useCallback((node) => {
    setSelectedId(node.id);
    setEditText(node.text);
    setEditingId(node.id);
  }, []);

  const toggleCollapse = useCallback((id) => {
    setCollapsed(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const moveSelection = useCallback((direction) => {
    if (!selected) return;
    const siblings = fullChildren.get(selected.parentId) || [];
    const idx = siblings.findIndex(n => n.id === selected.id);
    if (direction === 'up' && idx > 0) setSelectedId(siblings[idx - 1].id);
    if (direction === 'down' && idx >= 0 && idx < siblings.length - 1) setSelectedId(siblings[idx + 1].id);
    if (direction === 'left' && selected.parentId) setSelectedId(selected.parentId);
    if (direction === 'right') {
      const kids = fullChildren.get(selected.id) || [];
      if (kids.length) setSelectedId(kids[0].id);
    }
  }, [selected, fullChildren]);

  const handleKeyDown = (e) => {
    if (editingId) return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    if (!selected) return;

    if (e.key === 'Tab') { e.preventDefault(); addNode(selected.id); }
    else if (e.key === 'Enter') { e.preventDefault(); addSibling(selected.id); }
    else if (e.key === 'F2') { e.preventDefault(); startEdit(selected); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeNode(selected.id); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveSelection('up'); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); moveSelection('down'); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); moveSelection('left'); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); moveSelection('right'); }
    else if (e.key === ' ') { e.preventDefault(); toggleCollapse(selected.id); }
  };

  const fitView = useCallback(() => {
    const el = canvasRef.current;
    if (!el) return;
    const entries = Object.values(positions);
    if (!entries.length) return;
    const rect = el.getBoundingClientRect();
    const minX = Math.min(...entries.map(p => p.x));
    const maxX = Math.max(...entries.map(p => p.x + p.w));
    const minY = Math.min(...entries.map(p => p.y));
    const maxY = Math.max(...entries.map(p => p.y + NODE_H));
    const w = maxX - minX + 120;
    const h = maxY - minY + 120;
    const nextZoom = Math.min(rect.width / w, rect.height / h, 1.2);
    setZoom(nextZoom);
    setPan({
      x: (rect.width - w * nextZoom) / 2 - (minX - 60) * nextZoom,
      y: (rect.height - h * nextZoom) / 2 - (minY - 60) * nextZoom,
    });
  }, [positions]);

  const onWheel = (e) => {
    e.preventDefault();
    setZoom(z => Math.min(2.2, Math.max(0.3, z * (e.deltaY > 0 ? 0.92 : 1.08))));
  };

  const onBackgroundDown = (e) => {
    if (editingId) { commitEdit(); return; }
    if (e.target.closest('[data-node]')) return;
    setSelectedId(null);
    setPanning({ startX: e.clientX - pan.x, startY: e.clientY - pan.y });
  };

  const onMove = (e) => {
    if (!panning) return;
    setPan({ x: e.clientX - panning.startX, y: e.clientY - panning.startY });
  };

  const onTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    setPanning({ startX: t.clientX - pan.x, startY: t.clientY - pan.y });
  };

  const onTouchMove = (e) => {
    if (!panning || e.touches.length !== 1) return;
    const t = e.touches[0];
    setPan({ x: t.clientX - panning.startX, y: t.clientY - panning.startY });
  };

  const root = nodes.find(n => !n.parentId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: 'calc(100vh - 150px)' }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8,
        padding: '10px 12px', background: 'rgba(22,24,29,0.85)', backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <button onClick={onBack} className="glass-btn" style={{ gap: 6, fontSize: '0.8125rem' }}>
            <ArrowLeft size={14} /> Mapas
          </button>
          <span style={{ fontFamily: 'Montserrat, system-ui, sans-serif', fontWeight: 600, fontSize: '0.9375rem', color: 'rgba(255,255,255,0.9)', letterSpacing: '-0.02em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {map.title}
          </span>
          <span style={{ fontSize: '0.6875rem', color: 'rgba(255,255,255,0.3)', display: 'flex', alignItems: 'center', gap: 4 }}>
            {status === 'saving' && <><Loader2 size={11} className="animate-spin" /> salvando</>}
            {status === 'saved' && <><Check size={11} /> salvo</>}
            {status === 'dirty' && 'editando'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            onClick={() => addNode(selectedId || root?.id)}
            className="glass-btn-primary" style={{ gap: 6, fontSize: '0.8125rem', padding: '7px 12px' }}
          >
            <Plus size={14} /> {selected ? 'Subtópico' : 'Tópico'}
          </button>
          {selected && selected.parentId && (
            <>
              <button onClick={() => startEdit(selected)} className="glass-btn" style={{ gap: 5, fontSize: '0.8125rem', padding: '7px 10px' }}>
                <Pencil size={12} />
              </button>
              <button
                onClick={() => removeNode(selected.id)}
                style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 10px', borderRadius: 8, fontSize: '0.8125rem', background: 'rgba(252,129,129,0.08)', border: '1px solid rgba(252,129,129,0.2)', color: 'rgba(252,129,129,0.85)', cursor: 'pointer' }}
              >
                <Trash2 size={13} />
              </button>
            </>
          )}
          <button onClick={undo} disabled={!undoStack.length} className="glass-btn" style={{ gap: 5, fontSize: '0.8125rem', padding: '7px 10px', opacity: undoStack.length ? 1 : 0.4 }}>
            <Undo2 size={13} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 2, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 9, padding: '2px 3px' }}>
            <button onClick={() => setZoom(z => Math.max(0.3, z - 0.1))} style={{ width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 6, background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer' }}><ZoomOut size={13} /></button>
            <span style={{ fontSize: '0.6875rem', color: 'rgba(255,255,255,0.45)', minWidth: 32, textAlign: 'center' }}>{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom(z => Math.min(2.2, z + 0.1))} style={{ width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 6, background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer' }}><ZoomIn size={13} /></button>
          </div>
          <button onClick={fitView} style={{ width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.45)', cursor: 'pointer' }} title="Ajustar à tela">
            <Maximize2 size={13} />
          </button>
        </div>
      </div>

      <div
        ref={canvasRef}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onWheel={onWheel}
        onMouseDown={onBackgroundDown}
        onMouseMove={onMove}
        onMouseUp={() => setPanning(null)}
        onMouseLeave={() => setPanning(null)}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={() => setPanning(null)}
        style={{
          flex: 1, position: 'relative', overflow: 'hidden', borderRadius: 16,
          border: '1px solid rgba(255,255,255,0.07)', background: '#0B0B0D',
          backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.045) 1px, transparent 1px)',
          backgroundSize: `${22 * zoom}px ${22 * zoom}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
          cursor: panning ? 'grabbing' : 'grab', outline: 'none', touchAction: 'none',
        }}
      >
        <div style={{ position: 'absolute', inset: 0, transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: '0 0' }}>
          <svg style={{ position: 'absolute', inset: 0, width: 1, height: 1, overflow: 'visible', pointerEvents: 'none' }}>
            {nodes.map(node => {
              if (!node.parentId) return null;
              const p = positions[node.parentId];
              const c = positions[node.id];
              if (!p || !c) return null;
              const color = branchColor(colors, node);
              const active = selectedId === node.id || selectedId === node.parentId;
              return (
                <path
                  key={`e-${node.id}`}
                  d={edgePath(p, c)}
                  fill="none"
                  stroke={color}
                  strokeOpacity={active ? 0.85 : 0.4}
                  strokeWidth={active ? 2.4 : 1.8}
                  strokeLinecap="round"
                />
              );
            })}
          </svg>

          {nodes.map(node => {
            const p = positions[node.id];
            if (!p) return null;
            const isRoot = !node.parentId;
            const isSelected = selectedId === node.id;
            const isEditing = editingId === node.id;
            const color = branchColor(colors, node);
            const kids = fullChildren.get(node.id) || [];
            const isCollapsed = collapsed.has(node.id);

            return (
              <div
                key={node.id}
                data-node
                onClick={(e) => { e.stopPropagation(); setSelectedId(node.id); canvasRef.current?.focus(); }}
                onDoubleClick={(e) => { e.stopPropagation(); startEdit(node); }}
                style={{
                  position: 'absolute', left: p.x, top: p.y, width: p.w, height: NODE_H,
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: isRoot ? '0 12px' : '0 10px',
                  borderRadius: isRoot ? 13 : 10,
                  background: isRoot ? 'rgba(255,255,255,0.10)' : 'rgba(20,22,27,0.95)',
                  border: `1px solid ${isSelected ? color : 'rgba(255,255,255,0.10)'}`,
                  boxShadow: isSelected ? `0 0 0 3px ${color}22` : '0 6px 18px rgba(0,0,0,0.35)',
                  cursor: 'text',
                }}
              >
                <div style={{ width: isRoot ? 4 : 3, height: '58%', borderRadius: 3, background: color, flexShrink: 0 }} />

                {isEditing ? (
                  <input
                    ref={inputRef}
                    value={editText}
                    onChange={e => setEditText(e.target.value)}
                    onBlur={commitEdit}
                    onClick={e => e.stopPropagation()}
                    onKeyDown={e => {
                      if (e.key === 'Enter') { e.preventDefault(); commitEdit(); addSibling(node.id); }
                      else if (e.key === 'Tab') { e.preventDefault(); commitEdit(); addNode(node.id); }
                      else if (e.key === 'Escape') { setEditingId(null); }
                    }}
                    style={{
                      flex: 1, minWidth: 0, background: 'transparent', border: 'none', outline: 'none',
                      color: '#fff', fontSize: isRoot ? '0.875rem' : '0.8125rem',
                      fontWeight: isRoot ? 700 : 500, fontFamily: 'Inter, system-ui, sans-serif',
                    }}
                  />
                ) : (
                  <span style={{
                    flex: 1, minWidth: 0, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis',
                    color: isRoot ? '#fff' : 'rgba(255,255,255,0.88)',
                    fontSize: isRoot ? '0.875rem' : '0.8125rem',
                    fontWeight: isRoot ? 700 : 500, fontFamily: 'Inter, system-ui, sans-serif',
                  }}>
                    {node.text}
                  </span>
                )}

                {kids.length > 0 && (
                  <button
                    onMouseDown={e => e.stopPropagation()}
                    onClick={e => { e.stopPropagation(); toggleCollapse(node.id); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0,
                      padding: '2px 5px', borderRadius: 6, cursor: 'pointer',
                      background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.09)',
                      color: 'rgba(255,255,255,0.6)', fontSize: '0.625rem', fontWeight: 600,
                    }}
                    title={isCollapsed ? 'Expandir' : 'Recolher'}
                  >
                    {isCollapsed ? <ChevronRight size={11} /> : <ChevronDown size={11} />}
                    {countDescendants(fullChildren, node.id)}
                  </button>
                )}

                {isSelected && !isEditing && (
                  <button
                    onMouseDown={e => e.stopPropagation()}
                    onClick={e => { e.stopPropagation(); addNode(node.id); }}
                    style={{ width: 20, height: 20, borderRadius: 5, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.10)', border: 'none', color: 'rgba(255,255,255,0.8)', cursor: 'pointer', flexShrink: 0 }}
                    title="Adicionar subtópico (Tab)"
                  >
                    <Plus size={12} />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div style={{
          position: 'absolute', bottom: 12, left: 12, padding: '6px 10px', borderRadius: 9,
          background: 'rgba(15,16,20,0.85)', border: '1px solid rgba(255,255,255,0.07)',
          fontSize: '0.625rem', color: 'rgba(255,255,255,0.32)', lineHeight: 1.8, pointerEvents: 'none',
        }}>
          <div>Tab → subtópico · Enter → novo tópico</div>
          <div>F2 ou duplo toque → editar · Delete → excluir</div>
          <div>Setas → navegar · arraste o fundo → mover</div>
        </div>
      </div>
    </div>
  );
}