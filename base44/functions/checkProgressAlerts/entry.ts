import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';
import { getISOWeek, format, isAfter, startOfDay } from 'npm:date-fns@3.6.0';

Deno.serve(async (req) => {
    const base44 = createClientFromRequest(req);
    const serviceRole = base44.asServiceRole;

    try {
        const now = new Date();
        const currentWeekISO = `${format(now, 'yyyy')}-W${getISOWeek(now)}`;
        const currentDay = format(now, 'EEEE').toLowerCase();
        const currentHour = now.getHours();

        // Buscar todas as metas semanais ativas
        const weeklyGoals = await serviceRole.entities.WeeklyGoal.filter({
            week_iso: currentWeekISO,
            is_locked: false
        });

        // Buscar clientes e usuários
        const clients = await serviceRole.entities.Client.list();
        const users = await serviceRole.entities.User.list();

        const alertsToSend = [];

        for (const goal of weeklyGoals) {
            const client = clients.find(c => c.id === goal.client_id);
            if (!client) continue;

            // Calcular progresso atual
            const totalTargets = Object.values(goal.targets).reduce((sum, val) => sum + val, 0);
            const totalDelivered = Object.values(goal.delivered || {}).reduce((sum, val) => sum + val, 0);
            const progressPercentage = totalTargets > 0 ? (totalDelivered / totalTargets) * 100 : 0;

            // Determinar tipo de alerta
            let alertType = null;
            let alertMessage = '';

            // Alerta diário às 17:00 para clientes < 60%
            if (currentHour === 17 && progressPercentage < 60) {
                alertType = 'daily_low_progress';
                alertMessage = `Cliente ${client.name} está com ${progressPercentage.toFixed(1)}% da meta semanal concluída. Meta: ${totalDelivered}/${totalTargets} entregáveis.`;
            }

            // Alerta de sexta-feira às 12:00 para reforço
            if (currentDay === 'friday' && currentHour === 12 && progressPercentage < 100) {
                alertType = 'friday_reminder';
                alertMessage = `REFORÇO: Cliente ${client.name} precisa de atenção! Progresso: ${progressPercentage.toFixed(1)}%. Restam ${totalTargets - totalDelivered} entregáveis para completar a semana.`;
            }

            if (alertType) {
                // Encontrar responsáveis do cliente (usuários atribuídos às tarefas)
                const clientTasks = await serviceRole.entities.Task.filter({
                    client_id: client.id,
                    semana_iso: currentWeekISO
                });

                const responsibleEmails = [...new Set(clientTasks.map(t => t.assigned_to).filter(Boolean))];

                for (const email of responsibleEmails) {
                    const user = users.find(u => u.email === email);
                    if (user) {
                        alertsToSend.push({
                            user_email: email,
                            user_name: user.full_name,
                            client_name: client.name,
                            message: alertMessage,
                            progress_percentage: progressPercentage,
                            alert_type: alertType
                        });
                    }
                }
            }
        }

        // Enviar alertas
        const sentAlerts = [];
        for (const alert of alertsToSend) {
            try {
                // Enviar notificação no sistema
                await serviceRole.entities.Notification.create({
                    user_email: alert.user_email,
                    title: alert.alert_type === 'friday_reminder' ? '⚠️ REFORÇO - Meta Semanal' : '📊 Alerta de Progresso',
                    description: alert.message,
                    link_to: '/tasks' // Link para a página de tarefas
                });

                // Enviar email usando a integração Core
                await serviceRole.integrations.Core.SendEmail({
                    to: alert.user_email,
                    subject: `MK ADS - ${alert.alert_type === 'friday_reminder' ? 'REFORÇO' : 'Alerta'} de Progresso: ${alert.client_name}`,
                    body: `
Olá ${alert.user_name},

${alert.message}

Acesse o sistema para verificar as tarefas pendentes e manter o cronograma em dia.

---
MK ADS Sistema de Planejamento
                    `,
                    from_name: "MK ADS Sistema"
                });

                sentAlerts.push({
                    user: alert.user_email,
                    client: alert.client_name,
                    type: alert.alert_type,
                    progress: alert.progress_percentage
                });

            } catch (error) {
                console.error(`Erro ao enviar alerta para ${alert.user_email}:`, error);
            }
        }

        return new Response(JSON.stringify({
            status: "success",
            alerts_checked: weeklyGoals.length,
            alerts_sent: sentAlerts.length,
            sent_alerts: sentAlerts,
            timestamp: now.toISOString()
        }), { status: 200 });

    } catch (error) {
        console.error("Erro no sistema de alertas:", error);
        return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    }
});