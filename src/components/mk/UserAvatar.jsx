import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { User } from '@/entities/User';

// Lista da equipe (perfis) compartilhada por todas as telas — busca uma vez e reaproveita
export function useTeam() {
  return useQuery({
    queryKey: ['mk-team'],
    queryFn: () => User.list(),
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Foto do usuário (ou a inicial, se ainda não tiver foto).
 * Passe `user` (objeto com full_name/email/avatar_url) ou só `email`.
 */
export default function UserAvatar({ user, email, size = 32, radius, title, style }) {
  const { data: team = [] } = useTeam();
  const key = (email || user?.email || '').toLowerCase();
  const profile = team.find((p) => (p.email || '').toLowerCase() === key) || {};
  const merged = { ...profile, ...(user || {}) };
  const url = merged.avatar_url || profile.avatar_url;
  const name = merged.full_name || key || '?';
  const initial = name.trim().charAt(0).toUpperCase() || '?';
  const r = radius ?? Math.round(size * 0.32);

  return (
    <div
      title={title ?? name}
      style={{
        width: size, height: size, borderRadius: r, flexShrink: 0, overflow: 'hidden',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: url ? '#16181D' : 'linear-gradient(135deg, #E8ECF4 0%, #C5CBD6 50%, #8F98AA 100%)',
        border: '1px solid rgba(197,203,214,0.22)',
        color: '#0B0B0D', fontFamily: 'Montserrat, sans-serif', fontWeight: 700,
        fontSize: Math.max(10, Math.round(size * 0.4)),
        boxShadow: '0 2px 10px rgba(0,0,0,0.35)',
        ...style,
      }}
    >
      {url
        ? <img src={url} alt={name} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        : initial}
    </div>
  );
}
