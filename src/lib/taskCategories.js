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
