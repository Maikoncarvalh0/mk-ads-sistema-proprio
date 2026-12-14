import React, { useState, useEffect, useRef, useCallback } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { Mic, MicOff, Save, Palette, X, Check, Loader2 } from 'lucide-react';

const NOTE_COLORS = [
  { key: 'default', label: 'Padrão',   color: 'rgba(255,255,255,0.50)' },
  { key: 'blue',    label: 'Azul',     color: '#60a5fa' },
  { key: 'green',   label: 'Verde',    color: '#34d399' },
  { key: 'yellow',  label: 'Amarelo',  color: '#fbbf24' },
  { key: 'purple',  label: 'Roxo',     color: '#a78bfa' },
  { key: 'red',     label: 'Vermelho', color: '#f87171' },
];

const QUILL_MODULES = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike', 'blockquote'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['link', 'image'],
    ['clean'],
  ],
};

const plainText = (html) => (html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').trim();

export default function NoteEditor({ note, onPersist, onClose }) {
  const [title, setTitle]   = useState('');
  const [content, setContent] = useState('');
  const [color, setColor]   = useState('default');
  const [status, setStatus] = useState('saved');
  const [isListening, setIsListening] = useState(false);
  const [showColors, setShowColors] = useState(false);

  const payload = useRef({ title: '', content: '', color: 'default' });
  const dirty = useRef(false);
  const skip = useRef(true);
  const recognitionRef = useRef(null);

  useEffect(() => {
    skip.current = true;
    dirty.current = false;
    setTitle(note?.title || '');
    setContent(note?.content || '');
    setColor(note?.color || 'default');
    setStatus('saved');
  }, [note?.id]);

  useEffect(() => {
    payload.current = { title, content, color };
  }, [title, content, color]);

  const persist = useCallback(async () => {
    const p = payload.current;
    if (!p.title.trim() && !plainText(p.content)) return;
    if (!dirty.current) return;
    setStatus('saving');
    try {
      await onPersist(p);
      dirty.current = false;
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  }, [onPersist]);

  useEffect(() => {
    if (skip.current) { skip.current = false; return; }
    dirty.current = true;
    setStatus('dirty');
    const timer = setTimeout(persist, 900);
    return () => clearTimeout(timer);
  }, [title, content, color, persist]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        persist();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [persist]);

  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.continuous = true;
    rec.lang = 'pt-BR';
    rec.interimResults = true;
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) {
          setContent(prev => prev + ' ' + e.results[i][0].transcript);
        }
      }
    };
    rec.onerror = () => setIsListening(false);
    recognitionRef.current = rec;
    return () => rec.stop();
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) return;
    if (isListening) { recognitionRef.current.stop(); setIsListening(false); }
    else { recognitionRef.current.start(); setIsListening(true); }
  };

  const handleClose = async () => {
    await persist();
    onClose();
  };

  const accentColor = NOTE_COLORS.find(c => c.key === color)?.color || 'rgba(255,255,255,0.50)';
  const words = plainText(content).split(/\s+/).filter(Boolean).length;

  return (
    <div style={{
      background: 'rgba(14,14,18,0.85)',
      backdropFilter: 'blur(24px)',
      WebkitBackdropFilter: 'blur(24px)',
      borderRadius: 16,
      border: '1px solid rgba(255,255,255,0.08)',
      borderTop: `3px solid ${accentColor}`,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      height: 'calc(100vh - 180px)',
      minHeight: 380,
    }}>

      {/* Toolbar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
        padding: '10px 14px', borderBottom: '1px solid rgba(255,255,255,0.06)',
        background: 'rgba(255,255,255,0.02)', flexShrink: 0,
      }}>
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setShowColors(v => !v)}
            title="Cor da nota"
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.10)',
              borderRadius: 8, padding: '5px 10px', cursor: 'pointer',
              color: 'rgba(255,255,255,0.6)', fontSize: 12,
            }}
          >
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: accentColor, display: 'inline-block' }} />
            <Palette size={12} />
          </button>

          {showColors && (
            <div style={{
              position: 'absolute', top: '115%', left: 0, zIndex: 50,
              background: 'rgba(20,20,24,0.98)', backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12,
              padding: '10px 12px', display: 'flex', gap: 8,
              boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
            }}>
              {NOTE_COLORS.map(c => (
                <button
                  key={c.key}
                  title={c.label}
                  onClick={() => { setColor(c.key); setShowColors(false); }}
                  style={{
                    width: 22, height: 22, borderRadius: '50%', background: c.color,
                    border: color === c.key ? '2px solid #fff' : '2px solid transparent',
                    cursor: 'pointer', padding: 0, boxShadow: `0 0 8px ${c.color}80`,
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.32)', display: 'flex', alignItems: 'center', gap: 4 }}>
            {status === 'saving' && <><Loader2 size={11} className="animate-spin" /> salvando</>}
            {status === 'saved'  && <><Check size={11} /> salvo</>}
            {status === 'dirty'  && 'editando…'}
            {status === 'error'  && <span style={{ color: 'rgba(252,129,129,0.9)' }}>erro ao salvar</span>}
          </span>

          {recognitionRef.current && (
            <button
              onClick={toggleListening}
              title="Ditado por voz"
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                background: isListening ? 'rgba(248,113,113,0.15)' : 'rgba(255,255,255,0.05)',
                border: `1px solid ${isListening ? 'rgba(248,113,113,0.4)' : 'rgba(255,255,255,0.10)'}`,
                borderRadius: 8, padding: '5px 10px', cursor: 'pointer',
                color: isListening ? '#f87171' : 'rgba(255,255,255,0.5)', fontSize: 12,
              }}
            >
              {isListening ? <MicOff size={13} /> : <Mic size={13} />}
              {isListening ? 'Parar' : 'Voz'}
            </button>
          )}

          <button
            onClick={persist}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'rgba(255,255,255,0.92)', border: 'none', borderRadius: 8,
              padding: '5px 14px', cursor: 'pointer', color: '#0E0F12', fontSize: 12, fontWeight: 700,
            }}
          >
            <Save size={13} /> Salvar
          </button>

          <button
            onClick={handleClose}
            title="Fechar"
            style={{
              width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.10)',
              borderRadius: 8, cursor: 'pointer', color: 'rgba(255,255,255,0.5)',
            }}
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Title */}
      <div style={{ padding: '16px 20px 0', flexShrink: 0 }}>
        <input
          placeholder="Título da anotação…"
          value={title}
          onChange={e => setTitle(e.target.value)}
          style={{
            width: '100%', background: 'transparent', border: 'none',
            borderBottom: '1px solid rgba(255,255,255,0.08)', outline: 'none',
            color: '#fff', fontFamily: 'Montserrat, system-ui, sans-serif',
            fontWeight: 800, fontSize: 22, letterSpacing: '-0.03em', paddingBottom: 12,
          }}
          onFocus={e => e.target.style.borderBottomColor = 'rgba(255,255,255,0.25)'}
          onBlur={e => e.target.style.borderBottomColor = 'rgba(255,255,255,0.08)'}
        />
      </div>

      {/* Editor */}
      <div className="note-quill-wrapper" style={{ flex: 1, minHeight: 0, padding: '0 4px' }}>
        <ReactQuill
          theme="snow"
          value={content}
          onChange={setContent}
          modules={QUILL_MODULES}
          placeholder="Comece a escrever…"
        />
      </div>

      {/* Footer */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '6px 16px', borderTop: '1px solid rgba(255,255,255,0.06)',
        fontSize: 11, color: 'rgba(255,255,255,0.28)', flexShrink: 0,
      }}>
        <span>{words} {words === 1 ? 'palavra' : 'palavras'}</span>
        <span>Salva sozinho · Ctrl+S</span>
      </div>
    </div>
  );
}