// Usuário logado (Supabase Auth) + perfil na tabela "profiles"
import { supabase } from '@/lib/supabase';
import { fromRow, makeEntity } from './base';

const Profiles = makeEntity('User');

async function me() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) {
    const err = new Error('auth_required');
    err.status = 401;
    throw err;
  }
  const u = data.user;
  const { data: row } = await supabase.from('profiles').select('*').eq('id', u.id).maybeSingle();
  const p = fromRow(row) || {};
  return {
    ...p,
    id: u.id,
    email: u.email,
    full_name: p.full_name || u.user_metadata?.full_name || u.email?.split('@')[0],
    role: p.role || 'user',
  };
}

export const User = {
  me,
  async list() { return Profiles.list(); },
  login() { window.location.href = '/login'; },
  async logout(redirectUrl) {
    await supabase.auth.signOut();
    window.location.href = redirectUrl || '/login';
  },
  get: (id) => Profiles.get(id),
  update: (id, data) => Profiles.update(id, data),
  async updateMyUserData(data) {
    const u = await me();
    return Profiles.update(u.id, data);
  },
  delete: (id) => Profiles.delete(id),
};
