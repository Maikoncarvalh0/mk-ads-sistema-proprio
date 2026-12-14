
import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';
import { 
  getWeeksInMonth, 
  startOfWeek, 
  getISOWeek, 
  format,
  setHours,
  setMinutes,
  setSeconds
} from 'npm:date-fns@3.6.0';
import { ptBR } from 'npm:date-fns@3.6.0/locale';

// --- Helper Functions ---
const getWeeksForMonth = (date) => {
  return getWeeksInMonth(date, { weekStartsOn: 1 }); // Monday is the first day of the week
};

const getClientPublicationTime = (client) => {
    // Default to 10:00 if not specified
    return client?.publication_rules?.time || "10:00";
};

const getClientPublicationDays = (client) => {
    // Default to Mon, Wed, Fri if not specified
    const defaultDays = [1, 3, 5]; // 1=Mon, 3=Wed, 5=Fri
    const dayMap = { seg: 1, ter: 2, qua: 3, qui: 4, sex: 5, sab: 6, dom: 0 };
    
    if (client?.publication_rules?.days) {
        return client.publication_rules.days.map(d => dayMap[d]).filter(d => d !== undefined);
    }
    return defaultDays;
};


// --- Main Handler ---
Deno.serve(async (req) => {
    const base44 = createClientFromRequest(req);
    const serviceRole = base44.asServiceRole;

    try {
        const { client_id, date_base_str } = await req.json();
        const dateBase = new Date(date_base_str);

        // 1. Fetch necessary data
        const client = await serviceRole.entities.Client.get(client_id);
        const activeSub = (await serviceRole.entities.ClientPackageSubscription.filter({
            client_id: client.id,
            status: 'active'
        }))[0];

        if (!activeSub) {
            return new Response(JSON.stringify({ message: "Nenhuma assinatura de pacote ativa encontrada para este cliente." }), { status: 404 });
        }
        
        const currentMonthStr = format(dateBase, 'yyyy-MM');
        const weeksInMonth = getWeeksForMonth(dateBase);

        // 2. Calculate weekly targets
        const weeklyTargets = {};
        for (const service of activeSub.remaining_services) {
            const monthlyQuota = service.total;
            const baseWeeklyTarget = Math.floor(monthlyQuota / weeksInMonth);
            const remainder = monthlyQuota % weeksInMonth;
            
            // For now, distribute remainder simply. A more complex logic would check week number.
            // This is just a placeholder for the logic.
            weeklyTargets[service.key] = baseWeeklyTarget + (remainder > 0 ? 1 : 0); // Simplified logic
        }

        // 3. Ensure minimum posts
        const totalPostsTarget = Object.values(weeklyTargets).reduce((sum, val) => sum + val, 0);
        if (totalPostsTarget < 3) {
            weeklyTargets['arte_institucional'] = (weeklyTargets['arte_institucional'] || 0) + (3 - totalPostsTarget);
        }
        
        // 4. Create WeeklyGoal entity
        const weekISO = `${format(dateBase, 'yyyy')}-W${getISOWeek(dateBase)}`;
        const weeklyGoal = await serviceRole.entities.WeeklyGoal.create({
            client_id: client.id,
            package_subscription_id: activeSub.id,
            week_iso: weekISO,
            month_reference: currentMonthStr,
            targets: weeklyTargets,
            delivered: {} // Initially zero
        });

        // 5. Generate Tasks and Social Posts
        const publicationDays = getClientPublicationDays(client);
        const publicationTime = getClientPublicationTime(client);
        const [hour, minute] = publicationTime.split(':').map(Number);
        
        const weekStart = startOfWeek(dateBase, { weekStartsOn: 1 });
        let dayPointer = 0;
        
        const createdTasks = [];
        
        for (const [serviceKey, quantity] of Object.entries(weeklyTargets)) {
            for (let i = 0; i < quantity; i++) {
                const dayOffset = publicationDays[dayPointer % publicationDays.length];
                let publicationDate = new Date(weekStart);
                publicationDate.setDate(weekStart.getDate() + dayOffset - 1); // Adjust for week start
                publicationDate = setHours(setMinutes(setSeconds(publicationDate, 0), minute), hour);

                // Create Task
                const task = await serviceRole.entities.Task.create({
                    title: `${serviceKey.replace(/_/g, ' ')} #${i+1} - ${client.name}`,
                    client_id: client.id,
                    status: 'Planejamento',
                    weekly_goal_id: weeklyGoal.id,
                    semana_iso: weekISO, // Adicionando semana_iso na tarefa
                    service_type_key: serviceKey,
                    due_date: format(publicationDate, 'yyyy-MM-dd')
                });
                createdTasks.push(task);

                // Create Social Media Post
                await serviceRole.entities.SocialMediaPost.create({
                    title: `Post Agendado: ${task.title}`,
                    client_id: client.id,
                    platform: 'instagram', // Default, should be configurable
                    post_type: serviceKey.includes('video') ? 'feed_video' : 'feed_image', // Simplified
                    scheduled_date: publicationDate.toISOString(),
                    status: 'to_do'
                });
                
                dayPointer++;
            }
        }

        return new Response(JSON.stringify({ 
          message: "Planejamento semanal gerado com sucesso!",
          weeklyGoal,
          createdTasksCount: createdTasks.length
        }), { status: 200 });

    } catch (error) {
        console.error("Erro no gerador de plano semanal:", error);
        return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    }
});
