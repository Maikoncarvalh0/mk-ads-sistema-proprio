export function cn(...inputs) {
  // Função simples para combinar classes CSS
  return inputs.filter(Boolean).join(' ');
}