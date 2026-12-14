// Camada de compatibilidade: o código antigo chama `base44.*`.
// Aqui tudo isso passa a usar o backend próprio (Supabase): banco, login, arquivos e funções.
import { supabase } from '@/lib/supabase';
import { makeEntity } from '@/entities/base';
import { User } from '@/entities/User';

const entityCache = {};
const entities = new Proxy({}, {
  get(_, name) {
    if (name === 'User') return User;
    if (!entityCache[name]) entityCache[name] = makeEntity(String(name));
    return entityCache[name];
  },
});

async function invoke(name, params = {}) {
  const { data, error } = await supabase.functions.invoke(name, { body: params });
  if (error) throw error;
  return { data };
}

async function UploadFile({ file }) {
  const ext = (file?.name || 'arquivo').split('.').pop();
  const path = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from('arquivos').upload(path, file, { upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from('arquivos').getPublicUrl(path);
  return { file_url: data.publicUrl, url: data.publicUrl };
}

const Core = {
  // IA (Claude) — função "ia" no Supabase
  InvokeLLM: async (params) => (await invoke('ia', { action: 'llm', ...params })).data,
  GenerateImage: async (params) => (await invoke('ia', { action: 'image', ...params })).data,
  ExtractDataFromUploadedFile: async (params) => (await invoke('ia', { action: 'extract', ...params })).data,
  SendEmail: async (params) => (await invoke('enviar-email', params)).data,
  SendSMS: async () => { throw new Error('Envio de SMS não configurado.'); },
  UploadFile,
};

export const base44 = {
  entities,
  auth: {
    me: () => User.me(),
    logout: (url) => User.logout(url),
    redirectToLogin: () => User.login(),
    updateMe: (data) => User.updateMyUserData(data),
  },
  functions: { invoke },
  integrations: { Core },
  appLogs: { logUserInApp: async () => {} },
};

export default base44;
