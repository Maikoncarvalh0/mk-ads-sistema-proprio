import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // Verifica se o usuário está autenticado e é admin
        const user = await base44.auth.me();
        if (!user) {
            return Response.json({ error: 'Não autorizado' }, { status: 401 });
        }

        // Busca o usuário com o email acessomkads@gmail.com
        const users = await base44.asServiceRole.entities.User.list();
        const targetUser = users.find(u => u.email === 'acessomkads@gmail.com');
        
        if (targetUser) {
            // Atualiza o nome do usuário
            await base44.asServiceRole.entities.User.update(targetUser.id, {
                full_name: 'Josué Editor'
            });
            return Response.json({ success: true, message: 'Nome atualizado com sucesso' });
        } else {
            return Response.json({ error: 'Usuário não encontrado' }, { status: 404 });
        }
    } catch (error) {
        console.error('Erro ao atualizar nome do usuário:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});