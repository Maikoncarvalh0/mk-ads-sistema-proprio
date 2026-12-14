import { base44 } from '@/api/base44Client';

export async function getAllTasks() {
  const response = await base44.functions.invoke('getAllTasks', {});
  return { data: response.data };
}