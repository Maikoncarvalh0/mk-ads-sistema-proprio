// Categorias de tarefa: as fixas + as que a equipe escrever (salvas como o próprio texto).
export const DEFAULT_CATEGORIES = {
  social_media: "Mídias Sociais",
  advertising: "Tráfego Pago",
  design: "Design",
  customer_service: "Atendimento",
  prospecting: "Prospecção",
  video_editing: "Edição de Vídeo",
  other: "Outro",
};

export const categoryLabel = (v) => (v ? DEFAULT_CATEGORIES[v] || v : "");

// Categorias escritas à mão já usadas em alguma tarefa (sem repetir, em ordem alfabética)
export function customCategoriesFrom(tasks = []) {
  const seen = new Map();
  for (const t of tasks) {
    const c = (t?.category || "").trim();
    if (c && !DEFAULT_CATEGORIES[c] && !seen.has(c.toLowerCase())) seen.set(c.toLowerCase(), c);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

// Se a pessoa escrever o nome de uma fixa ("design"), usa a fixa
export function normalizeCategory(text) {
  const t = (text || "").trim().replace(/\s+/g, " ");
  if (!t) return "";
  const hit = Object.entries(DEFAULT_CATEGORIES).find(([k, l]) => l.toLowerCase() === t.toLowerCase() || k === t);
  return hit ? hit[0] : t;
}

// Cores das categorias — tons que não se confundem com as da prioridade
// (azul = baixa, amarelo = média, laranja = alta, vermelho = urgente).
const FIXED_COLORS = {
  social_media: "#f472b6",     // rosa
  advertising: "#34d399",      // verde
  design: "#a78bfa",           // violeta
  customer_service: "#22d3ee", // ciano
  prospecting: "#a3e635",      // verde-limão
  video_editing: "#e879f9",    // magenta
  other: "#9ca3af",            // cinza
};
// Para as categorias escritas à mão: sempre a mesma cor para o mesmo nome
const CUSTOM_PALETTE = ["#2dd4bf", "#818cf8", "#99f6e4", "#c7d2fe", "#5eead4", "#a5b4fc"]; // turquesa e anil, em tons diferentes

export function categoryColor(v) {
  if (!v) return FIXED_COLORS.other;
  if (FIXED_COLORS[v]) return FIXED_COLORS[v];
  let h = 0;
  for (const ch of v.trim().toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return CUSTOM_PALETTE[h % CUSTOM_PALETTE.length];
}

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
};

// Estilo do selo da categoria (mesmo formato do selo de prioridade)
export function categoryBadgeStyle(v) {
  const c = categoryColor(v), rgb = hexToRgb(c);
  return { background: `rgba(${rgb},0.13)`, color: `rgba(${rgb},0.95)`, border: `1px solid rgba(${rgb},0.28)` };
}
