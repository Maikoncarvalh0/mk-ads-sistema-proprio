// Camada de dados: cada entidade (Client, Task, ...) vira uma tabela no Supabase.
// Mantém a mesma interface que as telas já usavam no Base44:
//   list(sort, limit) · filter(query, sort, limit) · get(id) · create(data) · update(id, data) · delete(id) · bulkCreate(list)
// Campos que não existem como coluna vão para a coluna "extra" (jsonb), então nada se perde.
import { supabase } from '@/lib/supabase';
import { SCHEMA } from './schema.generated';

const META = ['id', 'created_date', 'updated_date', 'created_by'];

function info(name) {
  const s = SCHEMA[name];
  if (!s) throw new Error(`Entidade desconhecida: ${name}`);
  return s;
}

export function fromRow(row) {
  if (!row) return null;
  const { extra, ...rest } = row;
  return { ...(extra || {}), ...rest };
}

function toRow(name, data, existingExtra = {}) {
  const { columns } = info(name);
  const row = {};
  const extra = { ...existingExtra };
  for (const [k, v] of Object.entries(data || {})) {
    if (k === 'id' || k === 'created_date' || k === 'updated_date') continue;
    if (k === 'created_by') { row.created_by = v; continue; }
    if (k in columns) {
      const t = columns[k];
      // datas vazias viram null (o Postgres recusa "")
      row[k] = (v === '' && (t === 'date' || t === 'timestamptz' || t === 'numeric')) ? null : v;
    } else {
      extra[k] = v;
    }
  }
  row.extra = extra;
  return row;
}

function splitSort(sort) {
  if (!sort) return null;
  const desc = sort.startsWith('-');
  return { field: desc ? sort.slice(1) : sort, desc };
}

function sortLocal(items, sort) {
  const s = splitSort(sort);
  if (!s) return items;
  return [...items].sort((a, b) => {
    const av = a[s.field] ?? ''; const bv = b[s.field] ?? '';
    if (av < bv) return s.desc ? 1 : -1;
    if (av > bv) return s.desc ? -1 : 1;
    return 0;
  });
}

async function currentEmail() {
  const { data } = await supabase.auth.getUser();
  return data?.user?.email || null;
}

export function makeEntity(name) {
  const { table, columns } = info(name);
  const isColumn = (f) => f in columns || META.includes(f);

  async function run(query = {}, sort, limit) {
    let q = supabase.from(table).select('*');
    const local = {};
    for (const [k, v] of Object.entries(query || {})) {
      if (isColumn(k) && (v === null || typeof v !== 'object')) q = v === null ? q.is(k, null) : q.eq(k, v);
      else local[k] = v;
    }
    const s = splitSort(sort);
    if (s && isColumn(s.field)) q = q.order(s.field, { ascending: !s.desc, nullsFirst: false });
    if (typeof limit === 'number' && !Object.keys(local).length) q = q.limit(limit);
    const { data, error } = await q;
    if (error) throw error;
    let items = (data || []).map(fromRow);
    if (Object.keys(local).length) {
      items = items.filter((it) => Object.entries(local).every(([k, v]) => JSON.stringify(it[k]) === JSON.stringify(v)));
    }
    if (s && !isColumn(s.field)) items = sortLocal(items, sort);
    return typeof limit === 'number' ? items.slice(0, limit) : items;
  }

  return {
    list: (sort, limit) => run({}, sort, limit),
    filter: (query, sort, limit) => run(query, sort, limit),
    async get(id) {
      const { data, error } = await supabase.from(table).select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return fromRow(data);
    },
    async create(data) {
      const row = toRow(name, data);
      if (data?.id) row.id = String(data.id);
      if (!row.created_by) row.created_by = await currentEmail();
      const { data: out, error } = await supabase.from(table).insert(row).select().single();
      if (error) throw error;
      return fromRow(out);
    },
    async bulkCreate(list = []) {
      const email = await currentEmail();
      const raw = list.map((d) => ({ ...toRow(name, d), created_by: d?.created_by || email }));
      // O Supabase exige as mesmas chaves em todas as linhas de um envio em lote
      const keys = [...new Set(raw.flatMap(Object.keys))];
      const rows = raw.map((r) => Object.fromEntries(keys.map((k) => [k, r[k] ?? (k === 'extra' ? {} : null)])));
      const { data, error } = await supabase.from(table).insert(rows).select();
      if (error) throw error;
      return (data || []).map(fromRow);
    },
    async update(id, data) {
      const { data: cur, error: e1 } = await supabase.from(table).select('extra').eq('id', id).maybeSingle();
      if (e1) throw e1;
      const row = toRow(name, data, cur?.extra || {});
      const { data: out, error } = await supabase.from(table).update(row).eq('id', id).select().single();
      if (error) throw error;
      return fromRow(out);
    },
    async delete(id) {
      const { error } = await supabase.from(table).delete().eq('id', id);
      if (error) throw error;
      return true;
    },
  };
}
