// Servidor MCP do MK Ads Sistema — www.mksistema.com/mcp
// Cada pessoa conecta o próprio Claude e entra com o próprio login do sistema (OAuth do Supabase).
// Tudo que o Claude faz aqui roda COM O TOKEN DA PESSOA: as mesmas regras de acesso (RLS) do site valem,
// e o que for criado fica no nome dela.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY;
const TZ = 'America/Sao_Paulo';

// ── utilidades ───────────────────────────────────────────────────────────────
const fromRow = (r) => (r ? { ...(r.extra || {}), ...r, extra: undefined } : r);
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
const ok = (data, text) => ({
  content: [{ type: 'text', text: text ?? JSON.stringify(data, null, 2) }],
  structuredContent: Array.isArray(data) ? { itens: data } : data,
});
const fail = (msg) => ({ isError: true, content: [{ type: 'text', text: msg }] });

// "2026-12-16 14:00" ou "2026-12-16T14:00" sem fuso → horário de Brasília (-03:00)
function toTimestamp(v) {
  if (!v) return v;
  let s = String(v).trim().replace(' ', 'T');
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) s += 'T00:00:00';
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)) s += ':00';
  if (!/[zZ]|[+-]\d{2}:?\d{2}$/.test(s)) s += '-03:00';
  return s;
}
const hojeISO = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
function addDays(isoDate, n) {
  const d = new Date(`${isoDate}T12:00:00-03:00`); d.setDate(d.getDate() + n);
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);
}

async function resolveClientId(sb, nomeOuId) {
  if (!nomeOuId) return undefined;
  const { data: byId } = await sb.from('clients').select('id').eq('id', nomeOuId).maybeSingle();
  if (byId) return byId.id;
  const { data } = await sb.from('clients').select('id, name, company').or(`name.ilike.%${nomeOuId}%,company.ilike.%${nomeOuId}%`).limit(2);
  if (!data?.length) throw new Error(`Cliente "${nomeOuId}" não encontrado. Use listar_clientes para ver os nomes.`);
  if (data.length > 1) throw new Error(`Mais de um cliente com "${nomeOuId}": ${data.map((c) => c.name || c.company).join(', ')}. Seja mais específico.`);
  return data[0].id;
}

async function resolveEmail(sb, pessoa, fallback) {
  if (!pessoa) return fallback;
  if (pessoa.includes('@')) return pessoa.toLowerCase();
  const { data } = await sb.from('profiles').select('email, full_name').ilike('full_name', `%${pessoa}%`).limit(2);
  if (!data?.length) throw new Error(`Pessoa "${pessoa}" não encontrada na equipe.`);
  if (data.length > 1) throw new Error(`Mais de uma pessoa com "${pessoa}": ${data.map((p) => p.full_name).join(', ')}.`);
  return data[0].email;
}

async function attachClientNames(sb, rows) {
  const ids = [...new Set(rows.map((r) => r.client_id).filter(Boolean))];
  if (!ids.length) return rows;
  const { data } = await sb.from('clients').select('id, name, company').in('id', ids);
  const map = Object.fromEntries((data || []).map((c) => [c.id, c.name || c.company]));
  return rows.map((r) => ({ ...r, cliente: r.client_id ? map[r.client_id] : undefined }));
}

// ── servidor (um por requisição, com o login da pessoa) ─────────────────────
function buildServer(sb, me) {
  const server = new McpServer(
    { name: 'mk-ads-sistema', version: '1.0.0' },
    { instructions: `Sistema de gestão da agência MK Ads (Querência-MT). Você está conectado como ${me.full_name} (${me.email}). Datas e horas estão no fuso de Brasília (America/Sao_Paulo). Hoje é ${hojeISO()}. Para criar algo ligado a um cliente, informe o nome do cliente; para atribuir tarefa a alguém, informe o nome ou e-mail da pessoa da equipe.` },
  );

  const RO = { readOnlyHint: true, openWorldHint: false };
  const WR = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
  const DEL = { readOnlyHint: false, destructiveHint: true, openWorldHint: false };

  server.registerTool('quem_sou_eu', {
    title: 'Quem sou eu', description: 'Mostra com qual usuário do MK Ads Sistema este Claude está conectado.',
    inputSchema: {}, annotations: RO,
  }, async () => ok({ nome: me.full_name, email: me.email, papel: me.role }));

  // ── Agenda ────────────────────────────────────────────────────────────────
  server.registerTool('listar_compromissos', {
    title: 'Listar compromissos da Agenda MK',
    description: 'Lista compromissos/eventos da Agenda MK (reuniões, gravações, ligações, prazos) entre duas datas. Sem datas: de hoje até 7 dias.',
    inputSchema: {
      de: z.string().optional().describe('Data inicial AAAA-MM-DD'),
      ate: z.string().optional().describe('Data final AAAA-MM-DD (inclusiva)'),
      cliente: z.string().optional().describe('Filtrar por nome do cliente'),
    },
    annotations: RO,
  }, async ({ de, ate, cliente }) => {
    const ini = de || hojeISO(); const fim = ate || addDays(ini, 7);
    let q = sb.from('events').select('*').gte('start_date', toTimestamp(ini)).lt('start_date', toTimestamp(addDays(fim, 1))).order('start_date');
    if (cliente) q = q.eq('client_id', await resolveClientId(sb, cliente));
    const { data, error } = await q;
    if (error) return fail(error.message);
    const rows = await attachClientNames(sb, (data || []).map(fromRow));
    return ok(rows.map((e) => clean({ id: e.id, titulo: e.title, inicio: e.start_date, fim: e.end_date, dia_todo: e.all_day, tipo: e.event_type, cliente: e.cliente, local: e.location, status: e.status, descricao: e.description, criado_por: e.created_by })));
  });

  const eventFields = {
    titulo: z.string().describe('Título do compromisso'),
    inicio: z.string().describe('Início: "AAAA-MM-DD HH:MM" (horário de Brasília) ou só "AAAA-MM-DD" se for dia inteiro'),
    fim: z.string().optional().describe('Término. Se omitido: 1 hora depois do início (ou o mesmo dia, se dia inteiro)'),
    dia_todo: z.boolean().optional(),
    tipo: z.enum(['meeting', 'deadline', 'call', 'presentation', 'recording', 'internal', 'other']).optional()
      .describe('meeting=reunião, recording=gravação, call=ligação, deadline=prazo, presentation=apresentação, internal=interno'),
    cliente: z.string().optional().describe('Nome do cliente relacionado'),
    local: z.string().optional(),
    descricao: z.string().optional(),
  };

  server.registerTool('criar_compromisso', {
    title: 'Criar compromisso na Agenda MK',
    description: 'Cria um compromisso na Agenda MK do sistema, em nome do usuário conectado.',
    inputSchema: eventFields, annotations: WR,
  }, async (a) => {
    try {
      const allDay = a.dia_todo ?? /^\d{4}-\d{2}-\d{2}$/.test(a.inicio.trim());
      const start = toTimestamp(a.inicio);
      const end = a.fim ? toTimestamp(a.fim) : allDay ? toTimestamp(a.inicio.slice(0, 10) + 'T23:59') : new Date(new Date(start).getTime() + 3600e3).toISOString();
      const row = clean({
        title: a.titulo, start_date: start, end_date: end, all_day: allDay, event_type: a.tipo || 'meeting',
        client_id: await resolveClientId(sb, a.cliente), location: a.local, description: a.descricao,
        status: 'confirmed', created_by: me.email,
      });
      const { data, error } = await sb.from('events').insert(row).select().single();
      if (error) return fail(error.message);
      return ok({ id: data.id, titulo: data.title, inicio: data.start_date, fim: data.end_date }, `Compromisso criado: ${data.title} (${data.start_date}).`);
    } catch (e) { return fail(e.message); }
  });

  server.registerTool('atualizar_compromisso', {
    title: 'Atualizar compromisso',
    description: 'Altera um compromisso existente (use o id de listar_compromissos). Só envie os campos que mudam.',
    inputSchema: { id: z.string(), ...Object.fromEntries(Object.entries(eventFields).map(([k, v]) => [k, v.optional()])),
      status: z.enum(['confirmed', 'tentative', 'cancelled']).optional() },
    annotations: WR,
  }, async (a) => {
    try {
      const row = clean({
        title: a.titulo, start_date: a.inicio && toTimestamp(a.inicio), end_date: a.fim && toTimestamp(a.fim),
        all_day: a.dia_todo, event_type: a.tipo, location: a.local, description: a.descricao, status: a.status,
        client_id: a.cliente ? await resolveClientId(sb, a.cliente) : undefined,
      });
      const { data, error } = await sb.from('events').update(row).eq('id', a.id).select().maybeSingle();
      if (error) return fail(error.message);
      if (!data) return fail('Compromisso não encontrado.');
      return ok({ id: data.id, titulo: data.title, inicio: data.start_date, fim: data.end_date, status: data.status }, 'Compromisso atualizado.');
    } catch (e) { return fail(e.message); }
  });

  server.registerTool('excluir_compromisso', {
    title: 'Excluir compromisso', description: 'Apaga um compromisso da Agenda MK. Confirme com o usuário antes.',
    inputSchema: { id: z.string() }, annotations: DEL,
  }, async ({ id }) => {
    const { data, error } = await sb.from('events').delete().eq('id', id).select('id, title');
    if (error) return fail(error.message);
    if (!data?.length) return fail('Compromisso não encontrado.');
    return ok({ excluido: data[0].title }, `Compromisso "${data[0].title}" excluído.`);
  });

  // ── Tarefas ───────────────────────────────────────────────────────────────
  const statusTarefa = z.enum(['pending', 'in_progress', 'completed']);
  server.registerTool('listar_tarefas', {
    title: 'Listar tarefas',
    description: 'Lista tarefas do quadro de Tarefas. Filtros opcionais: status (pending=pendente, in_progress=em andamento, completed=concluída), responsável, cliente, prazo até.',
    inputSchema: {
      status: statusTarefa.optional(),
      responsavel: z.string().optional().describe('Nome ou e-mail. Use "eu" para as minhas.'),
      cliente: z.string().optional(),
      prazo_ate: z.string().optional().describe('AAAA-MM-DD'),
    },
    annotations: RO,
  }, async (a) => {
    try {
      let q = sb.from('tasks').select('*').order('due_date', { ascending: true, nullsFirst: false });
      if (a.status) q = q.eq('status', a.status); else q = q.neq('status', 'completed');
      if (a.responsavel) q = q.eq('assigned_to', a.responsavel === 'eu' ? me.email : await resolveEmail(sb, a.responsavel));
      if (a.cliente) q = q.eq('client_id', await resolveClientId(sb, a.cliente));
      if (a.prazo_ate) q = q.lte('due_date', a.prazo_ate);
      const { data, error } = await q.limit(200);
      if (error) return fail(error.message);
      const rows = await attachClientNames(sb, (data || []).map(fromRow));
      return ok(rows.map((t) => clean({ id: t.id, titulo: t.title, status: t.status, prioridade: t.priority, responsavel: t.assigned_to, cliente: t.cliente, prazo: t.due_date, descricao: t.description })));
    } catch (e) { return fail(e.message); }
  });

  server.registerTool('criar_tarefa', {
    title: 'Criar tarefa', description: 'Cria uma tarefa no quadro de Tarefas. Sem responsável, fica para o usuário conectado.',
    inputSchema: {
      titulo: z.string(), descricao: z.string().optional(),
      prioridade: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
      prazo: z.string().optional().describe('AAAA-MM-DD'),
      responsavel: z.string().optional().describe('Nome ou e-mail de alguém da equipe'),
      cliente: z.string().optional(),
      categoria: z.string().optional().describe('Uma de: social_media, advertising, design, customer_service, prospecting, video_editing, other — ou qualquer categoria escrita (ex.: Fotografia)'),
    },
    annotations: WR,
  }, async (a) => {
    try {
      const row = clean({
        title: a.titulo, description: a.descricao, priority: a.prioridade || 'medium', due_date: a.prazo,
        assigned_to: await resolveEmail(sb, a.responsavel, me.email), client_id: await resolveClientId(sb, a.cliente),
        category: a.categoria || 'other', status: 'pending', created_by: me.email,
      });
      const { data, error } = await sb.from('tasks').insert(row).select().single();
      if (error) return fail(error.message);
      return ok({ id: data.id, titulo: data.title, responsavel: data.assigned_to, prazo: data.due_date }, `Tarefa criada: ${data.title}.`);
    } catch (e) { return fail(e.message); }
  });

  server.registerTool('atualizar_tarefa', {
    title: 'Atualizar tarefa', description: 'Muda status, prazo, prioridade, responsável ou texto de uma tarefa (use o id de listar_tarefas).',
    inputSchema: {
      id: z.string(), status: statusTarefa.optional(), titulo: z.string().optional(), descricao: z.string().optional(),
      prioridade: z.enum(['low', 'medium', 'high', 'urgent']).optional(), prazo: z.string().optional(), responsavel: z.string().optional(),
    },
    annotations: WR,
  }, async (a) => {
    try {
      const row = clean({
        status: a.status, title: a.titulo, description: a.descricao, priority: a.prioridade, due_date: a.prazo,
        assigned_to: a.responsavel ? await resolveEmail(sb, a.responsavel) : undefined,
        completion_date: a.status === 'completed' ? hojeISO() : undefined,
      });
      const { data, error } = await sb.from('tasks').update(row).eq('id', a.id).select().maybeSingle();
      if (error) return fail(error.message);
      if (!data) return fail('Tarefa não encontrada.');
      return ok({ id: data.id, titulo: data.title, status: data.status }, 'Tarefa atualizada.');
    } catch (e) { return fail(e.message); }
  });

  // ── Clientes ──────────────────────────────────────────────────────────────
  server.registerTool('listar_clientes', {
    title: 'Listar clientes', description: 'Lista clientes da agência, com busca opcional por nome.',
    inputSchema: { busca: z.string().optional(), status: z.enum(['active', 'inactive', 'prospect', 'churned']).optional() },
    annotations: RO,
  }, async ({ busca, status }) => {
    let q = sb.from('clients').select('*').order('name');
    if (busca) q = q.or(`name.ilike.%${busca}%,company.ilike.%${busca}%`);
    if (status) q = q.eq('status', status);
    const { data, error } = await q.limit(200);
    if (error) return fail(error.message);
    return ok((data || []).map(fromRow).map((c) => clean({ id: c.id, nome: c.name, empresa: c.company, status: c.status, telefone: c.phone, email: c.email, mensalidade: c.monthly_budget, dia_pagamento: c.payment_day, observacoes: c.notes })));
  });

  // ── Posts das redes ───────────────────────────────────────────────────────
  server.registerTool('listar_posts', {
    title: 'Listar posts do Calendário Social', description: 'Lista posts agendados do Calendário Social entre datas (padrão: próximos 14 dias).',
    inputSchema: { de: z.string().optional(), ate: z.string().optional(), cliente: z.string().optional() },
    annotations: RO,
  }, async ({ de, ate, cliente }) => {
    try {
      const ini = de || hojeISO(); const fim = ate || addDays(ini, 14);
      let q = sb.from('social_media_posts').select('*').gte('scheduled_date', toTimestamp(ini)).lt('scheduled_date', toTimestamp(addDays(fim, 1))).order('scheduled_date');
      if (cliente) q = q.eq('client_id', await resolveClientId(sb, cliente));
      const { data, error } = await q;
      if (error) return fail(error.message);
      const rows = await attachClientNames(sb, (data || []).map(fromRow));
      return ok(rows.map((p) => clean({ id: p.id, titulo: p.title, cliente: p.cliente, plataforma: p.platform, tipo: p.post_type, data: p.scheduled_date, status: p.status })));
    } catch (e) { return fail(e.message); }
  });

  // ── Financeiro ────────────────────────────────────────────────────────────
  server.registerTool('resumo_financeiro', {
    title: 'Resumo financeiro do mês', description: 'Entradas, saídas, saldo e contas pendentes de um mês (padrão: mês atual).',
    inputSchema: { mes: z.string().optional().describe('AAAA-MM') }, annotations: RO,
  }, async ({ mes }) => {
    const m = mes || hojeISO().slice(0, 7);
    const ini = `${m}-01`; const [y, mm] = m.split('-').map(Number);
    const fim = new Date(Date.UTC(y, mm, 1)).toISOString().slice(0, 10);
    const { data, error } = await sb.from('financial_transactions').select('*').gte('transaction_date', ini).lt('transaction_date', fim);
    if (error) return fail(error.message);
    const rows = (data || []).map(fromRow);
    const soma = (f) => rows.filter(f).reduce((s, t) => s + Number(t.amount || 0), 0);
    const entradas = soma((t) => t.type === 'income' && t.status !== 'pending');
    const saidas = soma((t) => t.type === 'expense' && t.status !== 'pending');
    return ok({ mes: m, entradas, saidas, saldo: entradas - saidas,
      a_receber: soma((t) => t.type === 'income' && t.status === 'pending'),
      a_pagar: soma((t) => t.type === 'expense' && t.status === 'pending'), lancamentos: rows.length });
  });

  server.registerTool('lancar_transacao', {
    title: 'Lançar entrada ou saída no Financeiro', description: 'Registra uma entrada (income) ou saída (expense) no Financeiro. Confirme valor e descrição com o usuário antes.',
    inputSchema: {
      tipo: z.enum(['income', 'expense']), valor: z.number().positive(), descricao: z.string(),
      data: z.string().optional().describe('AAAA-MM-DD (padrão: hoje)'),
      status: z.enum(['paid', 'pending']).optional(), forma_pagamento: z.enum(['pix', 'boleto', 'credit_card', 'debit_card', 'transfer', 'cash']).optional(),
      cliente: z.string().optional(), observacoes: z.string().optional(),
    },
    annotations: WR,
  }, async (a) => {
    try {
      const row = clean({ type: a.tipo, amount: a.valor, description: a.descricao, transaction_date: a.data || hojeISO(),
        status: a.status || 'paid', payment_method: a.forma_pagamento, client_id: await resolveClientId(sb, a.cliente),
        notes: a.observacoes, created_by: me.email });
      const { data, error } = await sb.from('financial_transactions').insert(row).select().single();
      if (error) return fail(error.message);
      return ok({ id: data.id, tipo: data.type, valor: data.amount, descricao: data.description }, 'Lançamento registrado.');
    } catch (e) { return fail(e.message); }
  });

  return server;
}

// ── HTTP (Vercel) ────────────────────────────────────────────────────────────
function origin(req) {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  return `https://${host}`;
}

function unauthorized(req, res, msg = 'Faça login para usar o MK Ads Sistema') {
  res.setHeader('WWW-Authenticate', `Bearer resource_metadata="${origin(req)}/.well-known/oauth-protected-resource/mcp"`);
  res.status(401).json({ error: 'unauthorized', error_description: msg });
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, Mcp-Session-Id, Mcp-Protocol-Version');
  res.setHeader('Access-Control-Expose-Headers', 'WWW-Authenticate, Mcp-Session-Id');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST (MCP Streamable HTTP)' });

  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return unauthorized(req, res);

  const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: u, error } = await sb.auth.getUser(token);
  if (error || !u?.user) return unauthorized(req, res, 'Sessão expirada ou inválida');

  const { data: profile } = await sb.from('profiles').select('full_name, email, role').eq('id', u.user.id).maybeSingle();
  if (!profile || !['admin', 'user'].includes(profile.role)) {
    return res.status(403).json({ error: 'forbidden', error_description: 'Seu usuário ainda não foi aprovado na aba Equipe do sistema.' });
  }

  const server = buildServer(sb, { ...profile, email: profile.email || u.user.email });
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  res.on('close', () => { transport.close(); server.close(); });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
}
