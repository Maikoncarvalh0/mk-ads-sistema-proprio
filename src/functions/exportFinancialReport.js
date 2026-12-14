import { base44 } from '@/api/base44Client';

export async function exportFinancialReport() {
  const response = await base44.functions.invoke('exportFinancialReport', {});
  return { data: response.data };
}