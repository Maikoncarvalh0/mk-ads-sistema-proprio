
import { useLiveRefresh } from '@/lib/live';
import React, { useState, useEffect, useMemo } from 'react';
import { FinancialTransaction } from '@/entities/FinancialTransaction';
import { FinancialCategory } from '@/entities/FinancialCategory';
import { Client } from '@/entities/Client';
import { Plus, Download, Filter, Search, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import SummaryCards from '../components/finance/SummaryCards';
import CashFlowChart from '../components/finance/CashFlowChart';
import TransactionsTable from '../components/finance/TransactionsTable';
import TransactionModal from '../components/finance/TransactionModal';
import ConfirmationModal from '../components/shared/ConfirmationModal';
import { startOfMonth, endOfMonth, eachDayOfInterval, format, parseISO } from 'date-fns';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { exportFinancialReport } from '@/functions/exportFinancialReport';
import withAuth from '../components/auth/withAuth';
import { withPagePermissions } from '../components/auth/withPermissions';

function FinancePage() {
    const [transactions, setTransactions] = useState([]);
    const [categories, setCategories] = useState([]);
    const [clients, setClients] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [selectedTransaction, setSelectedTransaction] = useState(null);
    const [transactionToDelete, setTransactionToDelete] = useState(null);
    const [isExporting, setIsExporting] = useState(false);

    // Estados para filtros
    const [filters, setFilters] = useState({
        search: '',
        type: 'all',
        status: 'all',
        category: 'all'
    });
    const [showFilters, setShowFilters] = useState(false);

    const fetchData = async (silent = false) => {
        if (!silent) setIsLoading(true);
        try {
            const [transData, catData, clientData] = await Promise.all([
                FinancialTransaction.list('-transaction_date'),
                FinancialCategory.list(),
                Client.list()
            ]);
            setTransactions(transData);
            setCategories(catData);
            setClients(clientData);
        } catch (error) {
            console.error("Erro ao carregar dados financeiros:", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);
    // Tempo real: recarrega em silêncio quando outra pessoa (ou o Claude) muda algo
    useLiveRefresh(["financial_transactions", "financial_categories", "clients"], () => fetchData(true));

    const handleSaveTransaction = async (dataFromModal) => {
        // A responsabilidade desta função é formatar os dados para a API e enviá-los.
        // A validação de campos obrigatórios já ocorre no modal.
        try {
            const payload = {
                description: dataFromModal.description.trim(),
                amount: parseFloat(dataFromModal.amount),
                type: dataFromModal.type,
                category_id: dataFromModal.category_id,
                transaction_date: format(dataFromModal.transaction_date, 'yyyy-MM-dd'),
                status: dataFromModal.status || 'paid',
                payment_method: dataFromModal.payment_method || 'pix',
                client_id: dataFromModal.client_id || null,
                notes: dataFromModal.notes ? dataFromModal.notes.trim() : null,
                // Formata a data de vencimento se ela existir
                due_date: dataFromModal.due_date ? format(dataFromModal.due_date, 'yyyy-MM-dd') : null,
            };

            if (selectedTransaction) {
                await FinancialTransaction.update(selectedTransaction.id, payload);
            } else {
                await FinancialTransaction.create(payload);
            }
            
            await fetchData();
            setIsModalOpen(false);
            setSelectedTransaction(null);
        } catch (error) {
            console.error("Erro na API ao salvar transação:", error);
            // Re-lança o erro para o modal poder tratar (mostrar o alerta)
            throw error;
        }
    };
    
    const handleDeleteClick = (transaction) => {
        setTransactionToDelete(transaction);
        setIsDeleteModalOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (transactionToDelete) {
            await FinancialTransaction.delete(transactionToDelete.id);
            await fetchData(); // Re-fetch all data to ensure consistency after delete
            setTransactionToDelete(null);
            setIsDeleteModalOpen(false);
        }
    };

    const handleStatusChange = async (transaction, newStatus) => {
        await FinancialTransaction.update(transaction.id, { status: newStatus });
        await fetchData(); // Re-fetch all data to ensure consistency after status change
    };

    const openModal = (transaction = null) => {
        setSelectedTransaction(transaction);
        setIsModalOpen(true);
    };
    
    const handleExport = async () => {
        setIsExporting(true);
        try {
            const { data } = await exportFinancialReport();
            const blob = new Blob([data], { type: 'text/csv;charset=utf-8;' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'relatorio_financeiro.csv';
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            a.remove();
        } catch (error) {
            console.error("Erro ao exportar relatório:", error);
            alert("Não foi possível gerar o relatório. Tente novamente.");
        } finally {
            setIsExporting(false);
        }
    };

    const filteredTransactions = useMemo(() => {
        return transactions.filter(transaction => {
            const matchesSearch = !filters.search ||
                transaction.description.toLowerCase().includes(filters.search.toLowerCase());

            const matchesType = filters.type === 'all' || transaction.type === filters.type;
            const matchesStatus = filters.status === 'all' || transaction.status === filters.status;
            // Ensure category_id is compared correctly (it might be a number, filters.category will be string)
            const matchesCategory = filters.category === 'all' || String(transaction.category_id) === filters.category;

            return matchesSearch && matchesType && matchesStatus && matchesCategory;
        });
    }, [transactions, filters]);

    const monthlyMetrics = useMemo(() => {
        const now = new Date();
        const monthStart = startOfMonth(now);
        const monthEnd = endOfMonth(now);

        const currentMonthTransactions = transactions.filter(t => {
            const tDate = parseISO(t.transaction_date);
            return tDate >= monthStart && tDate <= monthEnd;
        });

        const income = currentMonthTransactions
            .filter(t => t.type === 'income' && t.status === 'paid')
            .reduce((sum, t) => sum + t.amount, 0);

        const expenses = currentMonthTransactions
            .filter(t => t.type === 'expense' && t.status === 'paid')
            .reduce((sum, t) => sum + t.amount, 0);

        const balance = transactions
            .filter(t => t.status === 'paid')
            .reduce((sum, t) => sum + (t.type === 'income' ? t.amount : -t.amount), 0);

        return { income, expenses, balance };
    }, [transactions]);

    const categoryMap = useMemo(() => {
        return categories.reduce((acc, cat) => {
            acc[cat.id] = cat.name;
            return acc;
        }, {});
    }, [categories]);

    const mkSel = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 10, color: 'rgba(255,255,255,0.75)', fontSize: '0.875rem' };
    const mkSelC = { background: 'rgba(17,18,22,0.97)', backdropFilter: 'blur(16px)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 12 };


    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, animation: 'blurReveal 0.55s cubic-bezier(0.22,1,0.36,1) both' }}>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <h1 style={{ fontSize: 'clamp(1.25rem,2.5vw,1.625rem)', fontWeight: 800, letterSpacing: '-0.04em', color: '#fff' }}>Financeiro</h1>
                <div style={{ display: 'flex', gap: 10 }}>
                    <button className="glass-btn" onClick={handleExport} disabled={isExporting} style={{ gap: 7 }}>
                        {isExporting ? <><span className="mk-spinner mk-spinner-sm" />Exportando...</> : <><Download size={14} />Exportar</>}
                    </button>
                    <button className="glass-btn-primary" onClick={() => openModal()} style={{ gap: 7 }}>
                        <Plus size={15} />Nova Transação
                    </button>
                </div>
            </div>

            <SummaryCards metrics={monthlyMetrics} />

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 14 }}>
                <CashFlowChart transactions={transactions} />
                <div />
            </div>

            {/* Transactions card */}
            <div style={{ background: 'rgba(22,24,29,0.72)', backdropFilter: 'blur(22px) saturate(180%)', WebkitBackdropFilter: 'blur(22px) saturate(180%)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 18, overflow: 'hidden' }}>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <p style={{ fontWeight: 700, color: 'rgba(255,255,255,0.88)', fontSize: '0.9375rem', letterSpacing: '-0.025em', marginBottom: 12 }}>
                        Histórico de Transações
                    </p>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <div style={{ position: 'relative' }}>
                            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.25)', pointerEvents: 'none' }} />
                            <input
                                placeholder="Buscar transações..."
                                value={filters.search}
                                onChange={e => setFilters(prev => ({ ...prev, search: e.target.value }))}
                                style={{ paddingLeft: 36, paddingRight: 14, paddingTop: 8, paddingBottom: 8, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, color: 'rgba(255,255,255,0.85)', fontSize: '0.875rem', fontFamily: 'inherit', letterSpacing: '-0.01em', outline: 'none', width: 280, transition: 'all 0.15s ease' }}
                                onFocus={e => { e.target.style.borderColor = 'rgba(255,255,255,0.22)'; }}
                                onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.08)'; }}
                            />
                        </div>
                        <button className="glass-btn" onClick={() => setShowFilters(!showFilters)} style={{ gap: 6 }}>
                            <Filter size={14} />Filtros
                        </button>
                    </div>

                    {showFilters && (
                        <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 10 }}>
                            <Select value={filters.type} onValueChange={v => setFilters(prev => ({ ...prev, type: v }))}>
                                <SelectTrigger style={mkSel}><SelectValue placeholder="Tipo" /></SelectTrigger>
                                <SelectContent style={mkSelC}>
                                    {[['all','Todos'],['income','Receita'],['expense','Despesa']].map(([v,l]) => <SelectItem key={v} value={v} style={{ color:'rgba(255,255,255,0.75)',fontSize:'0.875rem' }}>{l}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <Select value={filters.status} onValueChange={v => setFilters(prev => ({ ...prev, status: v }))}>
                                <SelectTrigger style={mkSel}><SelectValue placeholder="Status" /></SelectTrigger>
                                <SelectContent style={mkSelC}>
                                    {[['all','Todos'],['paid','Pago'],['pending','Pendente']].map(([v,l]) => <SelectItem key={v} value={v} style={{ color:'rgba(255,255,255,0.75)',fontSize:'0.875rem' }}>{l}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <Select value={filters.category} onValueChange={v => setFilters(prev => ({ ...prev, category: v }))}>
                                <SelectTrigger style={mkSel}><SelectValue placeholder="Categoria" /></SelectTrigger>
                                <SelectContent style={mkSelC}>
                                    <SelectItem value="all" style={{ color:'rgba(255,255,255,0.75)',fontSize:'0.875rem' }}>Todas</SelectItem>
                                    {categories.map(cat => <SelectItem key={cat.id} value={String(cat.id)} style={{ color:'rgba(255,255,255,0.75)',fontSize:'0.875rem' }}>{cat.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <button className="glass-btn" onClick={() => setFilters({ search: '', type: 'all', status: 'all', category: 'all' })} style={{ fontSize: '0.8125rem' }}>
                                Limpar filtros
                            </button>
                        </div>
                    )}
                </div>
                <div>
                    <TransactionsTable
                        transactions={filteredTransactions}
                        categoryMap={categoryMap}
                        onEdit={openModal}
                        onDelete={handleDeleteClick}
                        onStatusChange={handleStatusChange}
                    />
                </div>
            </div>

            <TransactionModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={handleSaveTransaction}
                transaction={selectedTransaction}
                categories={categories}
                clients={clients}
            />

            <ConfirmationModal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={handleConfirmDelete}
                title="Excluir Transação"
                description="Tem certeza que deseja excluir esta transação? Esta ação não pode ser desfeita."
            />
        </div>
    );
}

export default withAuth(withPagePermissions(FinancePage));
