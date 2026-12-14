import { createClient } from 'npm:@base44/sdk@0.1.0';

const base44 = createClient({
    appId: Deno.env.get('BASE44_APP_ID'),
});

// Função para escapar caracteres especiais para CSV
const escapeCsvField = (field) => {
    if (field === null || field === undefined) {
        return '';
    }
    const stringField = String(field);
    // Se o campo contém vírgula, aspas ou quebra de linha, o coloca entre aspas
    if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
        // Aspas duplas dentro do campo são duplicadas
        return `"${stringField.replace(/"/g, '""')}"`;
    }
    return stringField;
};

Deno.serve(async (req) => {
    try {
        // 1. Autenticar usuário
        const authHeader = req.headers.get('Authorization');
        if (!authHeader) return new Response('Unauthorized', { status: 401 });
        
        const token = authHeader.split(' ')[1];
        base44.auth.setToken(token);
        const user = await base44.auth.me();
        if (!user) return new Response('Unauthorized', { status: 401 });

        // 2. Buscar dados necessários
        const [transactions, categories] = await Promise.all([
            base44.entities.FinancialTransaction.list('-transaction_date'),
            base44.entities.FinancialCategory.list()
        ]);

        const categoryMap = categories.reduce((acc, cat) => {
            acc[cat.id] = cat.name;
            return acc;
        }, {});

        // 3. Gerar o conteúdo CSV
        const headers = [
            'Data',
            'Descrição',
            'Tipo',
            'Valor',
            'Categoria',
            'Status'
        ];

        const csvRows = transactions.map(t => {
            const row = [
                t.transaction_date ? new Date(t.transaction_date).toLocaleDateString('pt-BR') : '',
                t.description || '',
                t.type === 'income' ? 'Receita' : 'Despesa',
                t.amount ? t.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2, useGrouping: false }).replace('.', ',') : '0,00',
                categoryMap[t.category_id] || 'N/A',
                t.status === 'paid' ? 'Pago' : 'Pendente'
            ];
            return row.map(escapeCsvField).join(',');
        });

        const csvContent = [
            headers.join(','),
            ...csvRows
        ].join('\n');

        // 4. Retornar o arquivo CSV
        return new Response(csvContent, {
            status: 200,
            headers: {
                'Content-Type': 'text/csv;charset=utf-8',
                'Content-Disposition': 'attachment; filename="relatorio_financeiro.csv"'
            }
        });

    } catch (error) {
        console.error("Erro ao gerar relatório CSV:", error);
        return new Response(JSON.stringify({ error: error.message, stack: error.stack }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
});