import { useLiveRefresh } from '@/lib/live';
import React, { useState, useEffect, useMemo } from 'react';
import { Note } from '@/entities/Note';
import { Plus, Search, ClipboardEdit, StickyNote } from 'lucide-react';
import NoteCard from '../components/notes/NoteCard';
import NoteEditor from '../components/notes/NoteEditor';
import ConfirmationModal from '../components/shared/ConfirmationModal';
import withAuth from '../components/auth/withAuth';

const COLOR_FILTERS = [
  { key: 'all',     label: 'Todas'   },
  { key: 'default', label: 'Padrão'  },
  { key: 'blue',    label: 'Azul'    },
  { key: 'green',   label: 'Verde'   },
  { key: 'yellow',  label: 'Amarelo' },
  { key: 'purple',  label: 'Roxo'    },
  { key: 'red',     label: 'Vermelho'},
];

const COLOR_DOTS = {
  default: 'rgba(255,255,255,0.50)',
  blue:    '#60a5fa',
  green:   '#34d399',
  yellow:  '#fbbf24',
  purple:  '#a78bfa',
  red:     '#f87171',
};

function AnotacoesPage() {
  const [notes, setNotes]           = useState([]);
  const [isLoading, setIsLoading]   = useState(true);
  const [selectedNote, setSelectedNote] = useState(null);
  const [isEditing, setIsEditing]   = useState(false);
  const [search, setSearch]         = useState('');
  const [colorFilter, setColorFilter] = useState('all');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [noteToDelete, setNoteToDelete] = useState(null);
  const [isNarrow, setIsNarrow] = useState(() => typeof window !== 'undefined' && window.innerWidth < 900);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 900px)');
    const onChange = () => setIsNarrow(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const fetchNotes = async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const data = await Note.list('-updated_date');
      setNotes(data);
    } catch (e) { console.error(e); }
    finally { setIsLoading(false); }
  };

  useEffect(() => { fetchNotes(); }, []);

  // Tempo real: recarrega em silêncio quando outra pessoa (ou o Claude) muda algo

  useLiveRefresh(["notes"], () => fetchNotes(true));

  // Filtered notes
  const filtered = useMemo(() => {
    return notes.filter(n => {
      const matchColor = colorFilter === 'all' || (n.color || 'default') === colorFilter;
      const q = search.toLowerCase();
      const matchSearch = !q ||
        (n.title || '').toLowerCase().includes(q) ||
        (n.content || '').replace(/<[^>]+>/g, ' ').toLowerCase().includes(q);
      return matchColor && matchSearch;
    });
  }, [notes, search, colorFilter]);

  const handleNewNote = () => {
    setSelectedNote(null);
    setIsEditing(true);
  };

  const handleEditNote = (note) => {
    setSelectedNote(note);
    setIsEditing(true);
  };

  const handleDeleteClick = (noteId) => {
    setNoteToDelete(noteId);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (noteToDelete) {
      await Note.delete(noteToDelete);
      if (selectedNote?.id === noteToDelete) { setSelectedNote(null); setIsEditing(false); }
      await fetchNotes();
      setNoteToDelete(null);
      setIsDeleteModalOpen(false);
    }
  };

  const handlePersist = async (data) => {
    if (selectedNote) {
      await Note.update(selectedNote.id, data);
      setSelectedNote(prev => ({ ...prev, ...data }));
      return;
    }
    const created = await Note.create(data);
    setSelectedNote(created);
  };

  const handleCloseEditor = () => {
    setIsEditing(false);
    setSelectedNote(null);
    fetchNotes();
  };


  return (
    <div style={{ display: 'flex', gap: 18, height: '100%', minHeight: 0 }}>

      {/* ── LEFT PANEL — note list ── */}
      <div style={{
        width: isEditing ? 300 : '100%',
        minWidth: isEditing ? 260 : undefined,
        maxWidth: isEditing ? 320 : undefined,
        display: isNarrow && isEditing ? 'none' : 'flex',
        flexDirection: 'column',
        gap: 12,
        transition: 'width 0.25s ease',
        flexShrink: 0,
      }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <StickyNote size={18} style={{ color: 'rgba(255,255,255,0.40)' }} />
            <h1 style={{
              fontFamily: 'Montserrat, system-ui, sans-serif',
              fontWeight: 800, fontSize: 18,
              letterSpacing: '-0.03em', color: '#fff',
            }}>
              Anotações
            </h1>
            <span style={{
              fontSize: 11, fontWeight: 600, color: 'rgba(255,255,255,0.35)',
              background: 'rgba(255,255,255,0.07)',
              border: '1px solid rgba(255,255,255,0.10)',
              borderRadius: 20, padding: '1px 8px',
            }}>
              {filtered.length}
            </span>
          </div>
          <button
            onClick={handleNewNote}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'rgba(255,255,255,0.90)',
              border: 'none', borderRadius: 10,
              padding: '7px 14px',
              cursor: 'pointer', color: '#0E0F12',
              fontSize: 12.5, fontWeight: 700,
              fontFamily: 'Inter, system-ui, sans-serif',
            }}
          >
            <Plus size={14} />
            Nova
          </button>
        </div>

        {/* Search */}
        <div style={{ position: 'relative' }}>
          <Search size={13} style={{
            position: 'absolute', left: 11, top: '50%',
            transform: 'translateY(-50%)',
            color: 'rgba(255,255,255,0.30)', pointerEvents: 'none',
          }} />
          <input
            placeholder="Buscar anotações…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 10, padding: '8px 12px 8px 32px',
              color: '#fff', fontSize: 12.5, outline: 'none',
              fontFamily: 'Inter, system-ui, sans-serif',
            }}
            onFocus={e => e.target.style.borderColor = 'rgba(255,255,255,0.20)'}
            onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
          />
        </div>

        {/* Color filter pills */}
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {COLOR_FILTERS.map(f => (
            <button
              key={f.key}
              onClick={() => setColorFilter(f.key)}
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                background: colorFilter === f.key ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.03)',
                border: `1px solid ${colorFilter === f.key ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.07)'}`,
                borderRadius: 20, padding: '4px 10px',
                cursor: 'pointer', fontSize: 11, fontWeight: 500,
                color: colorFilter === f.key ? 'rgba(255,255,255,0.90)' : 'rgba(255,255,255,0.40)',
                transition: 'all 0.15s',
              }}
            >
              {f.key !== 'all' && (
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: COLOR_DOTS[f.key], display: 'inline-block' }} />
              )}
              {f.label}
            </button>
          ))}
        </div>

        {/* Notes list */}
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, paddingRight: 2 }}>
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} style={{
                height: 82, borderRadius: 12,
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.06)',
                animation: 'pulse 1.5s ease-in-out infinite',
              }} />
            ))
          ) : filtered.length === 0 ? (
            <div style={{
              background: 'rgba(22,24,29,0.72)',
              backdropFilter: 'blur(22px)',
              border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: 16, padding: '3rem 1.5rem',
              textAlign: 'center',
            }}>
              <ClipboardEdit size={36} style={{ margin: '0 auto 12px', color: 'rgba(255,255,255,0.12)' }} />
              <p style={{ fontWeight: 600, color: 'rgba(255,255,255,0.45)', marginBottom: 4, fontSize: 13 }}>
                {search ? 'Nenhum resultado' : 'Nenhuma anotação'}
              </p>
              <p style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.22)' }}>
                {search ? 'Tente outro termo.' : 'Clique em "Nova" para começar.'}
              </p>
            </div>
          ) : (
            filtered.map(note => (
              <NoteCard
                key={note.id}
                note={note}
                onEdit={() => handleEditNote(note)}
                onDelete={() => handleDeleteClick(note.id)}
                isActive={selectedNote?.id === note.id && isEditing}
              />
            ))
          )}
        </div>
      </div>

      {/* ── RIGHT PANEL — editor ── */}
      {isEditing && (
        <div style={{ flex: 1, minWidth: 0 }}>
          <NoteEditor
            note={selectedNote}
            onPersist={handlePersist}
            onClose={handleCloseEditor}
          />
        </div>
      )}

      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Excluir Anotação"
        description="Tem certeza que deseja excluir esta anotação? Esta ação é irreversível."
      />
    </div>
  );
}

export default withAuth(AnotacoesPage);