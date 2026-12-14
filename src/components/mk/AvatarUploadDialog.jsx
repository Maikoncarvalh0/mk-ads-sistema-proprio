import React, { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { User } from '@/entities/User';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import UserAvatar from './UserAvatar';

// Recorta a imagem no centro em quadrado e reduz para 400x400 (JPEG leve)
async function squareJpeg(file, size = 400) {
  const img = await new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = URL.createObjectURL(file);
  });
  const side = Math.min(img.width, img.height);
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
  URL.revokeObjectURL(img.src);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
}

export default function AvatarUploadDialog({ open, onOpenChange, user, onSaved }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [blob, setBlob] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const qc = useQueryClient();

  const pick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const b = await squareJpeg(file);
      setBlob(b);
      setPreview(URL.createObjectURL(b));
    } catch {
      setError('Não consegui abrir essa imagem. Tente uma foto JPG ou PNG.');
    }
  };

  const save = async (remove = false) => {
    setBusy(true); setError(null);
    try {
      let url = null;
      if (!remove) {
        const path = `avatars/${user.id}-${Date.now()}.jpg`;
        const { error: upErr } = await supabase.storage.from('arquivos').upload(path, blob, { contentType: 'image/jpeg' });
        if (upErr) throw upErr;
        url = supabase.storage.from('arquivos').getPublicUrl(path).data.publicUrl;
      }
      await User.updateMyUserData({ avatar_url: url });
      await qc.invalidateQueries({ queryKey: ['mk-team'] });
      onSaved?.(url);
      setPreview(null); setBlob(null);
      onOpenChange(false);
    } catch (err) {
      setError(err.message || 'Não foi possível salvar a foto.');
    } finally {
      setBusy(false);
    }
  };

  const btn = (primary) => ({
    padding: '11px 16px', borderRadius: 10, cursor: busy ? 'wait' : 'pointer', fontWeight: 600, fontSize: 14,
    fontFamily: 'Montserrat, sans-serif', border: primary ? 'none' : '1px solid rgba(197,203,214,0.18)',
    background: primary ? 'linear-gradient(135deg, #F3F4F7 0%, #C5CBD6 45%, #8F98AA 70%, #E8ECF4 100%)' : 'transparent',
    color: primary ? '#0B0B0D' : '#E8ECF4', opacity: busy ? 0.7 : 1,
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!busy) { onOpenChange(v); setPreview(null); setBlob(null); setError(null); } }}>
      <DialogContent className="sm:max-w-sm text-white" style={{ background: '#111216', border: '1px solid rgba(197,203,214,0.12)' }}>
        <DialogHeader>
          <DialogTitle style={{ fontFamily: 'Montserrat, sans-serif' }}>Foto de perfil</DialogTitle>
        </DialogHeader>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, padding: '8px 0 4px' }}>
          {preview
            ? <img src={preview} alt="Prévia" style={{ width: 120, height: 120, borderRadius: 36, objectFit: 'cover', border: '1px solid rgba(197,203,214,0.22)' }} />
            : <UserAvatar user={user} size={120} radius={36} />}
          <p style={{ fontSize: 12.5, color: 'rgba(232,236,244,0.5)', textAlign: 'center', margin: 0 }}>
            A foto aparece nas suas tarefas, no menu e nos relatórios.
          </p>
          <input ref={inputRef} type="file" accept="image/*" onChange={pick} style={{ display: 'none' }} />
          {error && <p style={{ fontSize: 13, color: '#FCA5A5', margin: 0 }}>{error}</p>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
            {preview ? (
              <>
                <button style={btn(true)} disabled={busy} onClick={() => save(false)}>{busy ? 'Salvando…' : 'Salvar foto'}</button>
                <button style={btn(false)} disabled={busy} onClick={() => inputRef.current?.click()}>Escolher outra</button>
              </>
            ) : (
              <>
                <button style={btn(true)} disabled={busy} onClick={() => inputRef.current?.click()}>Escolher foto</button>
                {user?.avatar_url && <button style={btn(false)} disabled={busy} onClick={() => save(true)}>Remover foto</button>}
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
