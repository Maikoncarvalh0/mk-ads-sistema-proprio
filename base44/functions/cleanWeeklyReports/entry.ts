import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';
import { startOfWeek } from "npm:date-fns@2.30.0";

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Esta função deve ser executada por um cron job (ex: todo domingo às 23:59)
    
    // Pega o início da semana ATUAL (segunda-feira)
    const startOfCurrentWeek = startOfWeek(new Date(), { weekStartsOn: 1 });
    
    // Busca todas as tarefas concluídas do usuário restrito
    const completedTasks = await base44.asServiceRole.entities.Task.filter({
      assigned_to: 'acessomkads@gmail.com',
      status: 'completed'
    });
    
    // Filtra para encontrar tarefas concluídas ANTES do início desta semana
    const tasksToDelete = completedTasks.filter(task => {
      if (!task.completion_date) return false;
      const completionDate = new Date(task.completion_date);
      // Deleta apenas se a data de conclusão for anterior à segunda-feira desta semana
      return completionDate < startOfCurrentWeek;
    });
    
    // Deleta as tarefas antigas
    if (tasksToDelete.length > 0) {
        for (const task of tasksToDelete) {
          await base44.asServiceRole.entities.Task.delete(task.id);
        }
    }
    
    return new Response(JSON.stringify({
      message: `Limpeza semanal executada. ${tasksToDelete.length} tarefas antigas removidas.`,
      deletedCount: tasksToDelete.length
    }), { 
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
    
  } catch (error) {
    console.error('Erro na limpeza semanal:', error);
    return new Response(JSON.stringify({ 
      error: error.message 
    }), { 
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
});