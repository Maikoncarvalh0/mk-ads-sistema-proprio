// As rotas correspondem ao que o App.jsx gera: /${pageName}
const pageRoutes: Record<string, string> = {
  Dashboard: "/",
};

export function createPageUrl(pageName: string) {
  return pageRoutes[pageName] || "/" + pageName.replace(/ /g, "-");
}

/**
 * Converte string de data (YYYY-MM-DD) em Date local SEM deslocamento de fuso.
 * new Date("2024-03-20") interpreta como UTC → no Brasil (UTC-3) vira 19/03.
 */
export function parseLocalDate(dateStr: any) {
  if (!dateStr) return null;
  if (dateStr instanceof Date) return dateStr;
  const str = String(dateStr);
  if (str.includes("T") && (str.includes("Z") || str.includes("+") || str.match(/\d{2}:\d{2}:\d{2}-\d/))) {
    return new Date(str);
  }
  const parts = str.split("T")[0].split("-");
  if (parts.length === 3) {
    return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
  }
  return new Date(str);
}
