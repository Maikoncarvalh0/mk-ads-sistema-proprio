import React, { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Calendar as CalendarIcon } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

const paymentMethods = {
    pix: "Pix",
    boleto: "Boleto",
    credit_card: "Cartão de Crédito",
    debit_card: "Cartão de Débito",
    transfer: "Transferência",
    cash: "Dinheiro"
};

export default function TransactionModal({ isOpen, onClose, onSave, transaction, categories, clients }) {
    const [currentTransaction, setCurrentTransaction] = useState({});
    const [type, setType] = useState('expense');
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (transaction) {
            setCurrentTransaction({
                ...transaction,
                transaction_date: transaction.transaction_date ? parseISO(transaction.transaction_date) : new Date(),
                due_date: transaction.due_date ? parseISO(transaction.due_date) : null,
            });
            setType(transaction.type);
        } else {
            setCurrentTransaction({
                description: "",
                amount: "",
                type: "expense",
                category_id: "",
                transaction_date: new Date(),
                due_date: null,
                status: "paid",
                payment_method: "pix",
                client_id: "",
                notes: ""
            });
            setType("expense");
        }
        setIsSaving(false);
    }, [transaction, isOpen]);
    
    const handleSave = async () => {
        if (isSaving) return;
        
        // Validação mais detalhada
        if (!currentTransaction.description?.trim() || !currentTransaction.amount || parseFloat(currentTransaction.amount) <= 0 || !currentTransaction.category_id) {
            alert("Por favor, preencha todos os campos obrigatórios: Descrição, Valor e Categoria.");
            return;
        }

        setIsSaving(true);
        
        try {
            // Passa o objeto de estado diretamente para a função pai, que irá formatar os dados.
            await onSave({ ...currentTransaction, type });
        } catch (error) {
            console.error('Falha na chamada onSave:', error);
            alert('Erro ao salvar. Verifique os dados e tente novamente.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleValueChange = (field, value) => {
        setCurrentTransaction(prev => ({ ...prev, [field]: value }));
    };

    const filteredCategories = useMemo(() => {
        // 1. Remove duplicatas baseadas no nome da categoria
        const uniqueCategories = Array.from(new Map(categories.map(cat => [cat.name, cat])).values());
        
        // 2. Filtra as categorias únicas pelo tipo (entrada/saída)
        return uniqueCategories.filter(c => c.type === type);
    }, [categories, type]);

    if (!isOpen) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="text-white sm:max-w-[600px] max-h-[90vh] overflow-hidden" style={{ background: 'rgba(17,18,22,0.97)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)', border: '1px solid rgba(255,255,255,0.10)', borderRadius: 16 }}>
                <DialogHeader className="border-b border-white/10 pb-4">
                    <DialogTitle className="text-xl font-bold text-white">
                        {transaction ? "Editar Lançamento" : "Novo Lançamento"}
                    </DialogTitle>
                </DialogHeader>
                <div className="grid gap-6 py-4 max-h-[60vh] overflow-y-auto pr-4">
                    <div className="flex gap-2 p-1 rounded-lg bg-black/20">
                        <Button 
                            onClick={() => setType('expense')} 
                            className={`flex-1 transition-all ${type === 'expense' ? 'bg-red-500/80 text-white shadow-md' : 'bg-transparent text-slate-300 hover:bg-slate-700/50'}`}
                            disabled={isSaving}
                        >
                            Saída
                        </Button>
                        <Button 
                            onClick={() => setType('income')} 
                            className={`flex-1 transition-all ${type === 'income' ? 'bg-green-500/80 text-white shadow-md' : 'bg-transparent text-slate-300 hover:bg-slate-700/50'}`}
                            disabled={isSaving}
                        >
                            Entrada
                        </Button>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="description" className="text-white font-medium">Descrição *</Label>
                        <Input 
                            id="description" 
                            value={currentTransaction.description || ""} 
                            onChange={(e) => handleValueChange("description", e.target.value)} 
                            className="glass-effect border-white/20 text-white placeholder:text-slate-400 focus:border-white/30 bg-black/20" 
                            placeholder="Descreva a transação"
                            disabled={isSaving}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="amount" className="text-white font-medium">Valor (R$) *</Label>
                            <Input 
                                id="amount" 
                                type="number" 
                                step="0.01"
                                min="0.01"
                                value={currentTransaction.amount || ""} 
                                onChange={(e) => handleValueChange("amount", e.target.value)} 
                                className="glass-effect border-white/20 text-white placeholder:text-slate-400 focus:border-white/30 bg-black/20" 
                                placeholder="0,00"
                                disabled={isSaving}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="category_id" className="text-white font-medium">Categoria *</Label>
                            <Select value={currentTransaction.category_id || ""} onValueChange={(v) => handleValueChange("category_id", v)} disabled={isSaving}>
                                <SelectTrigger className="glass-effect border-white/20 text-white focus:border-white/30 bg-black/20">
                                    <SelectValue placeholder="Selecione uma categoria" />
                                </SelectTrigger>
                                <SelectContent style={{ background: "rgba(17,18,22,0.98)", backdropFilter: "blur(20px)", border: "1px solid rgba(255,255,255,0.10)" }}>
                                    {filteredCategories.map(cat => 
                                        <SelectItem key={cat.id} value={cat.id} className="text-white hover:bg-white/10">
                                            {cat.name}
                                        </SelectItem>
                                    )}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                       <div className="grid gap-2">
                           <Label className="text-white font-medium">Data da Transação *</Label>
                           <Popover>
                               <PopoverTrigger asChild>
                                   <Button variant="outline" className="glass-effect border-white/20 text-white hover:bg-white/10 justify-start text-left font-normal bg-black/20" disabled={isSaving}>
                                       <CalendarIcon className="mr-2 h-4 w-4" />
                                       {currentTransaction.transaction_date ? 
                                           format(currentTransaction.transaction_date, "PPP", { locale: ptBR }) : 
                                           <span>Escolha uma data</span>
                                       }
                                   </Button>
                               </PopoverTrigger>
                               <PopoverContent className="w-auto p-0 glass-effect border-white/20 bg-black/80 backdrop-blur-xl">
                                   <Calendar 
                                       mode="single" 
                                       selected={currentTransaction.transaction_date} 
                                       onSelect={(d) => handleValueChange("transaction_date", d)} 
                                       initialFocus 
                                       className="text-white [&_td]:text-white [&_th]:text-white [&_button]:text-white [&_.rdp-caption_button]:text-white [&_.rdp-button_span]:text-white [&_.rdp-day_selected]:bg-white [&_.rdp-day_selected]:text-black [&_.rdp-day_today]:border-white/40 [&_.rdp-day_hover]:bg-slate-600"
                                   />
                               </PopoverContent>
                           </Popover>
                       </div>
                       <div className="grid gap-2">
                           <Label className="text-white font-medium">Data de Vencimento</Label>
                           <Popover>
                               <PopoverTrigger asChild>
                                   <Button variant="outline" className="glass-effect border-white/20 text-white hover:bg-white/10 justify-start text-left font-normal bg-black/20" disabled={isSaving}>
                                       <CalendarIcon className="mr-2 h-4 w-4" />
                                       {currentTransaction.due_date ? 
                                           format(currentTransaction.due_date, "PPP", { locale: ptBR }) : 
                                           <span>Opcional</span>
                                       }
                                   </Button>
                               </PopoverTrigger>
                               <PopoverContent className="w-auto p-0 glass-effect border-white/20 bg-black/80 backdrop-blur-xl">
                                   <Calendar 
                                       mode="single" 
                                       selected={currentTransaction.due_date} 
                                       onSelect={(d) => handleValueChange("due_date", d)} 
                                       className="text-white [&_td]:text-white [&_th]:text-white [&_button]:text-white [&_.rdp-caption_button]:text-white [&_.rdp-button_span]:text-white [&_.rdp-day_selected]:bg-white [&_.rdp-day_selected]:text-black [&_.rdp-day_today]:border-white/40 [&_.rdp-day_hover]:bg-slate-600"
                                   />
                               </PopoverContent>
                           </Popover>
                       </div>
                    </div>
                    <div className="grid gap-2">
                            <Label htmlFor="status" className="text-white font-medium">Status</Label>
                            <Select value={currentTransaction.status || "paid"} onValueChange={(v) => handleValueChange("status", v)} disabled={isSaving}>
                                <SelectTrigger className="glass-effect border-white/20 text-white focus:border-white/30 bg-black/20">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent style={{ background: "rgba(17,18,22,0.98)", backdropFilter: "blur(20px)", border: "1px solid rgba(255,255,255,0.10)" }}>
                                    <SelectItem value="paid" className="text-white hover:bg-white/10">Pago</SelectItem>
                                    <SelectItem value="pending" className="text-white hover:bg-white/10">Pendente</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="payment_method" className="text-white font-medium">Forma de Pagamento</Label>
                            <Select value={currentTransaction.payment_method || "pix"} onValueChange={(v) => handleValueChange("payment_method", v)} disabled={isSaving}>
                                <SelectTrigger className="glass-effect border-white/20 text-white focus:border-white/30 bg-black/20">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent style={{ background: "rgba(17,18,22,0.98)", backdropFilter: "blur(20px)", border: "1px solid rgba(255,255,255,0.10)" }}>
                                    {Object.entries(paymentMethods).map(([value, label]) => 
                                        <SelectItem key={value} value={value} className="text-white hover:bg-white/10">
                                            {label}
                                        </SelectItem>
                                    )}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="client_id" className="text-white font-medium">Cliente (Opcional)</Label>
                            <Select value={currentTransaction.client_id || ""} onValueChange={(v) => handleValueChange("client_id", v)} disabled={isSaving}>
                                <SelectTrigger className="glass-effect border-white/20 text-white focus:border-white/30 bg-black/20">
                                    <SelectValue placeholder="Selecione" />
                                </SelectTrigger>
                                <SelectContent style={{ background: "rgba(17,18,22,0.98)", backdropFilter: "blur(20px)", border: "1px solid rgba(255,255,255,0.10)" }}>
                                    <SelectItem value={null} className="text-white hover:bg-white/10">Nenhum</SelectItem>
                                    {clients.map(c => 
                                        <SelectItem key={c.id} value={c.id} className="text-white hover:bg-white/10">
                                            {c.name}
                                        </SelectItem>
                                    )}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="notes" className="text-white font-medium">Observações</Label>
                        <Textarea 
                            id="notes" 
                            value={currentTransaction.notes || ""} 
                            onChange={(e) => handleValueChange("notes", e.target.value)} 
                            className="glass-effect border-white/20 text-white placeholder:text-slate-400 focus:border-white/30 bg-black/20" 
                            placeholder="Informações adicionais sobre a transação"
                            disabled={isSaving}
                        />
                    </div>
                </div>
                <DialogFooter className="border-t border-white/10 pt-4">
                    <DialogClose asChild>
                        <Button 
                            type="button" 
                            variant="outline" 
                            className="glass-effect border-white/20 text-white hover:bg-white/10 bg-black/20"
                            disabled={isSaving}
                        >
                            Cancelar
                        </Button>
                    </DialogClose>
                    <Button 
                        onClick={handleSave} 
                        disabled={isSaving}
                        className="bg-white text-black hover:bg-white/90 font-semibold disabled:opacity-50"
                    >
                        {isSaving ? "Salvando..." : "Salvar"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}