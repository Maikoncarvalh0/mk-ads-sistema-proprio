import { useLiveRefresh } from '@/lib/live';
import React, { useState, useEffect } from 'react';
import { MindMap } from '@/entities/MindMap';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus, Trash2, GitBranch } from 'lucide-react';
import withAuth from '@/components/auth/withAuth';
import MindMapEditor from '@/components/mindmap/MindMapEditor';
import { layoutTree, NODE_H, branchColor } from '@/components/mindmap/layout';

const uid = () => `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

function MapPreview({ map }) {
  const nodes = map.nodes || [];
  const { positions, colors } = layoutTree(nodes);
  const entries = Object.entries(positions);
  if (!entries.length) {
    return (
      <div style={{ height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.18)', fontSize: '0.75rem' }}>
        Mapa vazio
      </div>
    );
  }
  const minX = Math.min(...entries.map(([, p]) => p.x));
  const maxX = Math.max(...entries.map(([, p]) => p.x + p.w));
  const maxY = Math.max(...entries.map(([, p]) => p.y + NODE_H));
  const scale = Math.min(1, 320 / (maxX - minX), 110 / maxY);


  return (
    <div style={{ height: 120, position: 'relative', overflow: 'hidden', background: '#0B0B0D', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.05) 1px, transparent 1px)', backgroundSize: '18px 18px' }} />
      <div style={{ position: 'absolute', left: 14, top: 10, transform: `scale(${scale})`, transformOrigin: '0 0' }}>
        {nodes.map(node => {
          if (!node.parentId) return null;
          const p = positions[node.parentId];
          const c = positions[node.id];
          if (!p || !c) return null;
          const x1 = p.x + p.w, y1 = p.y + NODE_H / 2;
          const x2 = c.x, y2 = c.y + NODE_H / 2;
          const mid = (x1 + x2) / 2;
          return (
            <svg key={`e-${node.id}`} style={{ position: 'absolute', left: 0, top: 0, width: 1, height: 1, overflow: 'visible' }}>
              <path d={`M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`} fill="none" stroke={branchColor(colors, node)} strokeOpacity={0.45} strokeWidth={1.6} />
            </svg>
          );
        })}
        {nodes.map(node => {
          const p = positions[node.id];
          if (!p) return null;
          const isRoot = !node.parentId;
          return (
            <div key={node.id} style={{
              position: 'absolute', left: p.x, top: p.y, width: p.w, height: NODE_H,
              borderRadius: isRoot ? 12 : 9,
              background: isRoot ? 'rgba(255,255,255,0.12)' : 'rgba(20,22,27,0.95)',
              border: '1px solid rgba(255,255,255,0.12)',
              display: 'flex', alignItems: 'center', gap: 6, padding: '0 8px', overflow: 'hidden',
            }}>
              <div style={{ width: 3, height: '55%', borderRadius: 2, background: branchColor(colors, node), flexShrink: 0 }} />
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{node.text}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MapaMentalPage() {
  const [maps, setMaps] = useState([]);
  const [currentMap, setCurrentMap] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => { loadMaps(); }, []);

  // Tempo real: recarrega em silêncio quando outra pessoa (ou o Claude) muda algo

  useLiveRefresh(["mind_maps"], () => loadMaps(true));

  const loadMaps = async (silent = false) => {
    try {
      const data = await MindMap.list('-created_date');
      setMaps(data);
    } catch (e) { console.error(e); }
    finally { setIsLoading(false); }
  };

  const createMap = async () => {
    if (!newTitle.trim() || isCreating) return;
    setIsCreating(true);
    try {
      const root = { id: uid(), text: newTitle.trim(), parentId: null, x: 0, y: 0 };
      const map = await MindMap.create({ title: newTitle.trim(), nodes: [root] });
      setShowNew(false);
      setNewTitle('');
      setCurrentMap(map);
      await loadMaps();
    } catch (e) { console.error(e); }
    finally { setIsCreating(false); }
  };

  const deleteMap = async (mapId) => {
    if (!confirm('Excluir este mapa?')) return;
    try {
      await MindMap.delete(mapId);
      await loadMaps();
    } catch (e) { console.error(e); }
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ height: 60, borderRadius: 14 }} className="shimmer-loading" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 16 }}>
          {[...Array(3)].map((_, i) => <div key={i} style={{ height: 190, borderRadius: 18 }} className="shimmer-loading" />)}
        </div>
      </div>
    );
  }

  if (currentMap) {
    return (
      <MindMapEditor
        map={currentMap}
        onBack={() => { setCurrentMap(null); loadMaps(); }}
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, animation: 'blurReveal 0.5s ease both' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontFamily: 'Montserrat, system-ui, sans-serif', fontSize: 'clamp(1.25rem,2.5vw,1.625rem)', fontWeight: 700, letterSpacing: '-0.028em', color: '#fff', display: 'flex', alignItems: 'center', gap: 10 }}>
            <GitBranch size={20} style={{ color: 'rgba(255,255,255,0.4)' }} />
            Mapas Mentais
          </h1>
          <p style={{ fontSize: '0.8125rem', color: 'rgba(255,255,255,0.32)', marginTop: 3 }}>
            Organize ideias em árvore: tópico, subtópico e detalhe
          </p>
        </div>
        <button onClick={() => setShowNew(true)} className="glass-btn-primary" style={{ gap: 7 }}>
          <Plus size={15} /> Novo Mapa
        </button>
      </div>

      {maps.length === 0 ? (
        <div className="mk-empty">
          <GitBranch size={44} style={{ margin: '0 auto 14px', color: 'rgba(255,255,255,0.12)' }} />
          <p style={{ fontWeight: 600, color: 'rgba(255,255,255,0.55)', marginBottom: 6 }}>Nenhum mapa mental ainda</p>
          <button onClick={() => setShowNew(true)} className="glass-btn-primary" style={{ gap: 7, marginTop: 8 }}>
            <Plus size={14} /> Criar primeiro mapa
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
          {maps.map((map, mi) => {
            const nodeCount = (map.nodes || []).length;
            return (
              <div
                key={map.id}
                onClick={() => setCurrentMap(map)}
                style={{
                  background: 'rgba(22,24,29,0.72)', border: '1px solid rgba(255,255,255,0.09)',
                  borderRadius: 16, overflow: 'hidden', cursor: 'pointer',
                  transition: 'transform 0.2s ease, border-color 0.2s ease',
                  animation: `blurReveal 0.5s ease ${mi * 50}ms both`,
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.18)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.09)'; }}
              >
                <MapPreview map={map} />
                <div style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#fff', letterSpacing: '-0.02em', marginBottom: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{map.title}</p>
                    <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.3)' }}>
                      {nodeCount} {nodeCount === 1 ? 'tópico' : 'tópicos'}
                    </p>
                  </div>
                  <button
                    onClick={e => { e.stopPropagation(); deleteMap(map.id); }}
                    style={{ width: 30, height: 30, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: '1px solid transparent', color: 'rgba(255,255,255,0.22)', cursor: 'pointer', flexShrink: 0 }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(252,129,129,0.1)'; e.currentTarget.style.borderColor = 'rgba(252,129,129,0.25)'; e.currentTarget.style.color = 'rgba(252,129,129,0.8)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.22)'; }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={showNew} onOpenChange={setShowNew}>
        <DialogContent className="text-white sm:max-w-[420px]" style={{ background: 'rgba(17,18,22,0.97)', backdropFilter: 'blur(24px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 16 }}>
          <DialogHeader>
            <DialogTitle style={{ fontFamily: 'Montserrat, system-ui, sans-serif', fontWeight: 700, letterSpacing: '-0.02em' }}>Novo Mapa Mental</DialogTitle>
          </DialogHeader>
          <div style={{ padding: '12px 0' }}>
            <input
              autoFocus
              placeholder="Qual é a ideia central?"
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && createMap()}
              style={{
                width: '100%', padding: '10px 14px', background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10,
                color: '#fff', fontSize: '0.9375rem', fontFamily: 'inherit', outline: 'none',
              }}
            />
          </div>
          <DialogFooter>
            <button onClick={() => setShowNew(false)} className="glass-btn">Cancelar</button>
            <button onClick={createMap} disabled={isCreating} className="glass-btn-primary" style={{ gap: 7 }}>
              <Plus size={14} /> {isCreating ? 'Criando...' : 'Criar'}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default withAuth(MapaMentalPage);