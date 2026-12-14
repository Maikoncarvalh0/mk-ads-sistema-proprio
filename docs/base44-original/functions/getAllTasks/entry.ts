import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // Verifica se o usuário está autenticado
        const user = await base44.auth.me();
        if (!user) {
            return Response.json({ error: 'Não autorizado' }, { status: 401 });
        }

        // Usa service role para pegar todos os dados
        const [tasks, clients, users, subscriptions] = await Promise.all([
            base44.asServiceRole.entities.Task.list('-created_date'),
            base44.asServiceRole.entities.Client.list('-created_date'),
            base44.asServiceRole.entities.User.list(),
            base44.asServiceRole.entities.ClientPackageSubscription.list()
        ]);

        return Response.json({
            tasks,
            clients,
            users,
            subscriptions
        });
    } catch (error) {
        console.error('Erro ao buscar dados:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});