import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { User } from '@/entities/User';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import UserAvatar from './UserAvatar';

const VIEW = 260;      // tamanho da área de recorte na tela
const OUT = 512;       // tamanho final da foto salva
const MAX_ZOOM = 4;

function loadImage(src, crossOrigin) {
  return new Promise((resolve, reject) => {
    const i = new Image();
    if (crossOrigin) i.crossOrigin = 'anonymous';
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = src;
  });
}

// Reduz a original para no máximo 1600px (guardada para poder reenquadrar depois)
function downscale(img, max = 1600) {
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export default function AvatarUploadDialog({ open, onOpenChange, user, onSaved }) {
  const inputRef = useRef(null);
  const [img, setImg] = useState(null);           // HTMLImageElement em edição
  const [srcFile, setSrcFile] = useState(null);   // arquivo novo (null = reenquadrando a original salva)
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 }); // canto superior esquerdo da imagem dentro da área
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const drag = useRef(null);
  const pinch = useRef(null);
  const qc = useQueryClient();

  const base = img ? VIEW / Math.min(img.naturalWidth, img.naturalHeight) : 1;
  const dispW = img ? img.naturalWidth * base * zoom : 0;
  const dispH = img ? img.naturalHeight * base * zoom : 0;

  const fit = useCallback((x, y, z = zoom) => {
    if (!img) return { x, y };
    const w = img.naturalWidth * base * z, h = img.naturalHeight * base * z;
    return { x: clamp(x, VIEW - w, 0), y: clamp(y, VIEW - h, 0) };
  }, [img, base, zoom]);

  const startEdit = (image, file) => {
    const b = VIEW / Math.min(image.naturalWidth, image.naturalHeight);
    setImg(image); setSrcFile(file); setZoom(1);
    setPos({ x: (VIEW - image.naturalWidth * b) / 2, y: (VIEW - image.naturalHeight * b) / 2 });
  };

  const reset = () => { setImg(null); setSrcFile(null); setError(null); setZoom(1); };

  useEffect(() => { if (!open) reset(); }, [open]);

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const url = URL.createObjectURL(file);
      startEdit(await loadImage(url), file);
    } catch {
      setError('Não consegui abrir essa imagem. Tente uma foto JPG ou PNG.');
    }
  };

  const reframe = async () => {
    setError(null);
    try {
      startEdit(await loadImage(user.avatar_original_url, true), null);
    } catch {
      setError('Não consegui abrir a foto original. Escolha a foto de novo.');
    }
  };

  // Zoom mantendo o ponto central (ou o ponto do cursor) no lugar
  const zoomTo = (z, cx = VIEW / 2, cy = VIEW / 2) => {
    const nz = clamp(z, 1, MAX_ZOOM);
    const k = nz / zoom;
    const nx = cx - (cx - pos.x) * k;
    const ny = cy - (cy - pos.y) * k;
    setZoom(nz);
    setPos(fit(nx, ny, nz));
  };

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, px: pos.x, py: pos.y };
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || pinch.current) return;
    setPos(fit(d.px + (e.clientX - d.sx), d.py + (e.clientY - d.sy)));
  };
  const onPointerUp = () => { drag.current = null; };

  // Rodinha do mouse (listener não-passivo para não rolar a página junto)
  const areaRef = useRef(null);
  const wheelRef = useRef(null);
  wheelRef.current = (e) => {
    e.preventDefault();
    const r = areaRef.current.getBoundingClientRect();
    zoomTo(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08), e.clientX - r.left, e.clientY - r.top);
  };
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const h = (e) => wheelRef.current(e);
    el.addEventListener('wheel', h, { passive: false });
    return () => el.removeEventListener('wheel', h);
  }, [img]);

  // Pinça no celular
  const onTouchStart = (e) => {
    if (e.touches.length === 2) {
      const [a, b] = e.touches;
      pinch.current = { dist: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), zoom };
    }
  };
  const onTouchMove = (e) => {
    if (e.touches.length === 2 && pinch.current) {
      e.preventDefault();
      const [a, b] = e.touches;
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      zoomTo(pinch.current.zoom * (dist / pinch.current.dist));
    }
  };
  const onTouchEnd = (e) => { if (e.touches.length < 2) pinch.current = null; };

  const cropBlob = () => {
    const scale = base * zoom;
    const c = document.createElement('canvas');
    c.width = OUT; c.height = OUT;
    const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, -pos.x / scale, -pos.y / scale, VIEW / scale, VIEW / scale, 0, 0, OUT, OUT);
    return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
  };

  const upload = async (path, blob) => {
    const { error: upErr } = await supabase.storage.from('arquivos').upload(path, blob, { contentType: 'image/jpeg' });
    if (upErr) throw upErr;
    return supabase.storage.from('arquivos').getPublicUrl(path).data.publicUrl;
  };

  const save = async () => {
    setBusy(true); setError(null);
    try {
      const stamp = Date.now();
      const data = { avatar_url: await upload(`avatars/${user.id}-${stamp}.jpg`, await cropBlob()) };
      if (srcFile) data.avatar_original_url = await upload(`avatars/originais/${user.id}-${stamp}.jpg`, await downscale(img));
      await User.updateMyUserData(data);
      await qc.invalidateQueries({ queryKey: ['mk-team'] });
      onSaved?.(data);
      onOpenChange(false);
    } catch (err) {
      setError(err.message || 'Não foi possível salvar a foto.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true); setError(null);
    try {
      const data = { avatar_url: null, avatar_original_url: null };
      await User.updateMyUserData(data);
      await qc.invalidateQueries({ queryKey: ['mk-team'] });
      onSaved?.(data);
      onOpenChange(false);
    } catch (err) {
      setError(err.message || 'Não foi possível remover a foto.');
    } finally {
      setBusy(false);
    }
  };

  const btn = (primary) => ({
    padding: '11px 16px', borderRadius: 10, cursor: busy ? 'wait' : 'pointer', fontWeight: 600, fontSize: 14,
    fontFamily: 'Montserrat, sans-serif', border: primary ? 'none' : '1px solid rgba(197,203,214,0.18)',
    background: primary ? 'linear-gradient(135deg, #F3F4F7 0%, #C5CBD6 45%, #8F98AA 70%, #E8ECF4 100%)' : 'transparent',
    color: primary ? '#0B0B0D' : '#E8ECF4', opacity: busy ? 0.7 : 1, width: '100%',
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!busy) onOpenChange(v); }}>
      <DialogContent className="sm:max-w-sm text-white" style={{ background: '#111216', border: '1px solid rgba(197,203,214,0.12)' }}>
        <DialogHeader>
          <DialogTitle style={{ fontFamily: 'Montserrat, sans-serif' }}>{img ? 'Ajustar foto' : 'Foto de perfil'}</DialogTitle>
        </DialogHeader>

        <input ref={inputRef} type="file" accept="image/*" onChange={pick} style={{ display: 'none' }} />

        {img ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, padding: '4px 0' }}>
            {/* Área de recorte: arraste para posicionar, rodinha/pinça para zoom */}
            <div
              onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
              ref={areaRef} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}
              style={{
                width: VIEW, height: VIEW, position: 'relative', overflow: 'hidden', borderRadius: 16,
                cursor: drag.current ? 'grabbing' : 'grab', touchAction: 'none', userSelect: 'none',
                background: '#0B0B0D', border: '1px solid rgba(197,203,214,0.18)',
              }}
            >
              <img src={img.src} alt="" draggable={false} style={{
                position: 'absolute', left: pos.x, top: pos.y, width: dispW, height: dispH,
                maxWidth: 'none', pointerEvents: 'none',
              }} />
              {/* Moldura: mostra o recorte final arredondado e as linhas de terço */}
              <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', borderRadius: 16,
                boxShadow: 'inset 0 0 0 9999px rgba(11,11,13,0)', outline: '1px solid rgba(255,255,255,0.25)' }} />
              <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none',
                backgroundImage: 'linear-gradient(rgba(255,255,255,0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.14) 1px, transparent 1px)',
                backgroundSize: `${VIEW / 3}px ${VIEW / 3}px`, backgroundPosition: `${VIEW / 3}px ${VIEW / 3}px` }} />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: VIEW }}>
              <span style={{ fontSize: 16, color: 'rgba(232,236,244,0.5)' }}>−</span>
              <input type="range" min={1} max={MAX_ZOOM} step={0.01} value={zoom}
                onChange={(e) => zoomTo(parseFloat(e.target.value))}
                aria-label="Zoom" style={{ flex: 1, accentColor: '#C5CBD6' }} />
              <span style={{ fontSize: 16, color: 'rgba(232,236,244,0.5)' }}>+</span>
            </div>
            <p style={{ fontSize: 12.5, color: 'rgba(232,236,244,0.5)', textAlign: 'center', margin: 0 }}>
              Arraste para posicionar e use o zoom para enquadrar.
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 12, color: 'rgba(232,236,244,0.45)' }}>Prévia</span>
              <CropPreview img={img} pos={pos} scale={base * zoom} size={40} />
              <CropPreview img={img} pos={pos} scale={base * zoom} size={32} round />
            </div>

            {error && <p style={{ fontSize: 13, color: '#FCA5A5', margin: 0 }}>{error}</p>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
              <button style={btn(true)} disabled={busy} onClick={save}>{busy ? 'Salvando…' : 'Salvar foto'}</button>
              <button style={btn(false)} disabled={busy} onClick={() => inputRef.current?.click()}>Escolher outra</button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, padding: '8px 0 4px' }}>
            <UserAvatar user={user} size={120} radius={36} />
            <p style={{ fontSize: 12.5, color: 'rgba(232,236,244,0.5)', textAlign: 'center', margin: 0 }}>
              A foto aparece nas suas tarefas, no menu e nos relatórios.
            </p>
            {error && <p style={{ fontSize: 13, color: '#FCA5A5', margin: 0 }}>{error}</p>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
              <button style={btn(true)} disabled={busy} onClick={() => inputRef.current?.click()}>Escolher foto</button>
              {user?.avatar_original_url && <button style={btn(false)} disabled={busy} onClick={reframe}>Ajustar enquadramento</button>}
              {user?.avatar_url && <button style={btn(false)} disabled={busy} onClick={remove}>Remover foto</button>}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Miniatura ao vivo do recorte, no tamanho em que aparece no sistema
function CropPreview({ img, pos, scale, size, round }) {
  const k = size / VIEW;
  return (
    <div style={{ width: size, height: size, borderRadius: round ? size / 2 : Math.round(size * 0.32), overflow: 'hidden',
      position: 'relative', border: '1px solid rgba(197,203,214,0.22)', background: '#16181D' }}>
      <img src={img.src} alt="" style={{ position: 'absolute', left: pos.x * k, top: pos.y * k,
        width: img.naturalWidth * scale * k, height: img.naturalHeight * scale * k, maxWidth: 'none' }} />
    </div>
  );
}
