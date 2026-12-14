import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';
import { format, startOfMonth, endOfMonth, eachWeekOfInterval, getISOWeek } from 'npm:date-fns@3.6.0';

Deno.serve(async (req) => {
    const base44 = createClientFromRequest(req);
    const serviceRole = base44.asServiceRole;

    try {
        const { month_reference, client_ids } = await req.json();
        
        if (!month_reference) {
            return new Response(JSON.stringify({ error: "month_reference é obrigatório (formato: YYYY-MM)" }), { status: 400 });
        }

        const monthDate = new Date(`${month_reference}-01`);
        const monthStart = startOfMonth(monthDate);
        const monthEnd = endOfMonth(monthDate);

        // Obter todas as semanas do mês
        const weeksInMonth = eachWeekOfInterval({ start: monthStart, end: monthEnd }, { weekStartsOn: 1 });
        const weekISOsInMonth = weeksInMonth.map(week => `${format(week, 'yyyy')}-W${getISOWeek(week)}`);

        // Filtrar por clientes específicos se fornecido
        const clientFilter = client_ids ? { id: { in: client_ids } } : {};
        const clients = await serviceRole.entities.Client.filter(clientFilter);

        const reports = [];

        for (const client of clients) {
            // Buscar assinatura de pacote ativa do cliente
            const subscription = (await serviceRole.entities.ClientPackageSubscription.filter({
                client_id: client.id,
                status: 'active'
            }))[0];

            if (!subscription) continue;

            // Buscar todas as metas semanais do mês
            const weeklyGoals = await serviceRole.entities.WeeklyGoal.filter({
                client_id: client.id,
                package_subscription_id: subscription.id,
                week_iso: { in: weekISOsInMonth }
            });

            // Calcular totais mensais
            const totalQuotas = subscription.remaining_services.reduce((acc, service) => {
                acc[service.key || service.name] = service.total;
                return acc;
            }, {});

            const totalDelivered = subscription.remaining_services.reduce((acc, service) => {
                acc[service.key || service.name] = service.used;
                return acc;
            }, {});

            // Preparar breakdown semanal
            const weeklyBreakdown = weeklyGoals.map(goal => {
                const weekTargets = Object.values(goal.targets).reduce((sum, val) => sum + val, 0);
                const weekDelivered = Object.values(goal.delivered || {}).reduce((sum, val) => sum + val, 0);
                const completionRate = weekTargets > 0 ? (weekDelivered / weekTargets) * 100 : 0;

                return {
                    week_iso: goal.week_iso,
                    targets: goal.targets,
                    delivered: goal.delivered || {},
                    completion_rate: completionRate
                };
            });

            // Calcular taxa de conclusão geral
            const totalQuotasSum = Object.values(totalQuotas).reduce((sum, val) => sum + val, 0);
            const totalDeliveredSum = Object.values(totalDelivered).reduce((sum, val) => sum + val, 0);
            const completionRate = totalQuotasSum > 0 ? (totalDeliveredSum / totalQuotasSum) * 100 : 0;

            // Calcular carry-over (máximo 2 itens por tipo)
            const carryOverItems = {};
            for (const [key, quota] of Object.entries(totalQuotas)) {
                const delivered = totalDelivered[key] || 0;
                const pending = quota - delivered;
                if (pending > 0 && subscription.carry_over_allowed) {
                    carryOverItems[key] = Math.min(pending, 2); // Máximo 2 carry-over por tipo
                }
            }

            // Criar relatório mensal
            const monthlyReport = await serviceRole.entities.MonthlyReport.create({
                client_id: client.id,
                month_reference,
                package_subscription_id: subscription.id,
                total_quotas: totalQuotas,
                total_delivered: totalDelivered,
                weekly_breakdown: weeklyBreakdown,
                completion_rate: completionRate,
                carry_over_items: carryOverItems,
                is_locked: true,
                locked_date: new Date().toISOString()
            });

            // Bloquear todas as metas semanais do mês
            for (const goal of weeklyGoals) {
                await serviceRole.entities.WeeklyGoal.update(goal.id, { is_locked: true });
            }

            // Aplicar carry-over no próximo mês (se houver)
            if (Object.keys(carryOverItems).length > 0) {
                // Atualizar assinatura para o próximo mês
                const nextMonthServices = subscription.remaining_services.map(service => {
                    const carryOver = carryOverItems[service.key || service.name] || 0;
                    return {
                        ...service,
                        total: service.total + carryOver,
                        used: 0 // Reset para o novo mês
                    };
                });

                await serviceRole.entities.ClientPackageSubscription.update(subscription.id, {
                    remaining_services: nextMonthServices
                });
            } else {
                // Reset simples para o próximo mês
                const resetServices = subscription.remaining_services.map(service => ({
                    ...service,
                    used: 0
                }));

                await serviceRole.entities.ClientPackageSubscription.update(subscription.id, {
                    remaining_services: resetServices
                });
            }

            reports.push({
                client_name: client.name,
                completion_rate: completionRate,
                carry_over_items: carryOverItems,
                report_id: monthlyReport.id
            });
        }

        return new Response(JSON.stringify({
            status: "success",
            month_closed: month_reference,
            clients_processed: reports.length,
            reports: reports,
            timestamp: new Date().toISOString()
        }), { status: 200 });

    } catch (error) {
        console.error("Erro no fechamento mensal:", error);
        return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    }
});