import { useLiveRefresh } from '@/lib/live';
import React, { useState, useEffect } from "react";
import { Client } from "@/entities/Client";
import { Plus, Edit, Trash, MoreHorizontal, Phone, Mail, Search, Filter } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ClientModal from "../components/clients/ClientModal";
import withAuth from '../components/auth/withAuth';
import { useUserPermissions } from '../components/auth/withPermissions';
import { addMonths, differenceInCalendarDays, set } from 'date-fns';
import { parseLocalDate } from '@/utils';

// ── Monochromatic status config ───────────────────────────────────────────────
const statusConfig = {
  active:   { label: 'Ativo',    dot: 'status-dot status-dot-green'  },
  inactive: { label: 'Inativo',  dot: 'status-dot status-dot-white'  },
  prospect: { label: 'Prospect', dot: 'status-dot status-dot-yellow' },
  churned:  { label: 'Perdido',  dot: 'status-dot status-dot-red'    },
};

// ── Mono badge ────────────────────────────────────────────────────────────────
const MonoBadge = ({ children, variant = 'default' }) => {
  const styles = {
    default: { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.55)', border: '1px solid rgba(255,255,255,0.10)' },
    warning: { background: 'rgba(253,224,71,0.08)', color: 'rgba(253,224,71,0.80)', border: '1px solid rgba(253,224,71,0.18)' },
    danger:  { background: 'rgba(252,165,165,0.08)', color: 'rgba(252,165,165,0.80)', border: '1px solid rgba(252,165,165,0.18)' },
    success: { background: 'rgba(134,239,172,0.08)', color: 'rgba(134,239,172,0.80)', border: '1px solid rgba(134,239,172,0.18)' },
  };

  return (
    <span style={{
      ...styles[variant],
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '2px 9px', borderRadius: 99,
      fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '0.02em',
    }}>
      {children}
    </span>
  );
};

// ── Mk select style ───────────────────────────────────────────────────────────
const selectContentStyle = {
  background: 'rgba(17,18,22,0.97)',
  backdropFilter: 'blur(16px)',
  border: '1px solid rgba(255,255,255,0.09)',
  borderRadius: 12,
};
const selectItemStyle = { color: 'rgba(255,255,255,0.75)', fontSize: '0.875rem' };

function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [filteredClients, setFilteredClients] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const { permissions } = useUserPermissions();

  useEffect(() => { loadClients(); }, []);

  // Tempo real: recarrega em silêncio quando outra pessoa (ou o Claude) muda algo

  useLiveRefresh(["clients"], () => loadClients(true));

  useEffect(() => {
    let filtered = clients;
    if (searchTerm) {
      filtered = filtered.filter(c =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.company && c.company.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    if (statusFilter !== "all") filtered = filtered.filter(c => c.status === statusFilter);
    setFilteredClients(filtered);
  }, [clients, searchTerm, statusFilter]);

  const loadClients = async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      setClients(await Client.list('-created_date'));
    } catch {} finally { setIsLoading(false); }
  };

  const handleDelete = async (clientId) => {
    if (window.confirm("Tem certeza que deseja excluir este cliente?")) {
      await Client.delete(clientId);
      loadClients();
    }
  };

  const handleSaveClient = async (clientData) => {
    if (selectedClient) await Client.update(selectedClient.id, clientData);
    else await Client.create(clientData);
    await loadClients();
    setIsModalOpen(false);
    setSelectedClient(null);
  };

  const openClientModal = (client = null) => {
    setSelectedClient(client);
    setIsModalOpen(true);
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ height: 64, borderRadius: 14 }} className="shimmer-loading" />
        <div style={{ height: 400, borderRadius: 18 }} className="shimmer-loading" />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, animation: 'blurReveal 0.55s cubic-bezier(0.22,1,0.36,1) both' }}>

      {/* ── Toolbar ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Search */}
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.25)', pointerEvents: 'none' }} />
            <input
              placeholder="Buscar clientes..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              style={{
                paddingLeft: 36, paddingRight: 14, paddingTop: 8, paddingBottom: 8,
                background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: 10, color: 'rgba(255,255,255,0.85)', fontSize: '0.875rem',
                fontFamily: 'inherit', letterSpacing: '-0.01em', outline: 'none', width: 260,
                transition: 'all 0.15s ease',
              }}
              onFocus={e => { e.target.style.borderColor = 'rgba(255,255,255,0.22)'; e.target.style.background = 'rgba(255,255,255,0.06)'; }}
              onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.08)'; e.target.style.background = 'rgba(255,255,255,0.04)'; }}
            />
          </div>

          {/* Status filter */}
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger style={{
              background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 10, color: 'rgba(255,255,255,0.65)', fontSize: '0.875rem',
              padding: '8px 12px', width: 140,
            }}>
              <Filter size={13} style={{ marginRight: 6 }} />
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent style={selectContentStyle}>
              {[['all','Todos'],['active','Ativo'],['inactive','Inativo'],['prospect','Prospect'],['churned','Perdido']].map(([v,l]) => (
                <SelectItem key={v} value={v} style={selectItemStyle}>{l}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* New client button */}
        <button
          onClick={() => openClientModal()}
          className="glass-btn-primary"
          style={{ gap: 8 }}
        >
          <Plus size={15} />
          Novo Cliente
        </button>
      </div>

      {/* ── Table card ── */}
      <div style={{
        background: 'rgba(22,24,29,0.72)',
        backdropFilter: 'blur(22px) saturate(180%)',
        WebkitBackdropFilter: 'blur(22px) saturate(180%)',
        border: '1px solid rgba(255,255,255,0.09)',
        borderRadius: 18, overflow: 'hidden',
      }}>
        <table className="mk-table">
          <thead>
            <tr>
              <th>Cliente</th>
              {permissions?.canViewClientContacts && <th>Contato</th>}
              {permissions?.canViewClientFinancials && (
                <>
                  <th>Orçamento Mensal</th>
                  <th>Próximo Pagamento</th>
                  <th>Fim do Contrato</th>
                </>
              )}
              <th>Status</th>
              <th style={{ width: 48 }} />
            </tr>
          </thead>
          <tbody>
            {filteredClients.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ textAlign: 'center', padding: '3rem', color: 'rgba(255,255,255,0.22)' }}>
                  Nenhum cliente encontrado
                </td>
              </tr>
            ) : filteredClients.map(client => {
              const today = new Date();
              today.setHours(0, 0, 0, 0);
              const contractEndDate = client.contract_end_date ? parseLocalDate(client.contract_end_date) : null;
              const daysUntilEnd = contractEndDate ? Math.ceil((contractEndDate - today) / 86400000) : null;
              const isExpiringSoon = daysUntilEnd !== null && daysUntilEnd <= 30 && daysUntilEnd > 0;
              const isExpired = daysUntilEnd !== null && daysUntilEnd < 0;

              let nextPaymentDate = null, daysUntilPayment = null, paymentStatus = 'normal';
              if (client.payment_day) {
                let pDate = set(today, { date: client.payment_day });
                if (pDate < today) pDate = addMonths(pDate, 1);
                nextPaymentDate = pDate;
                daysUntilPayment = differenceInCalendarDays(nextPaymentDate, today);
                if (daysUntilPayment <= 7 && daysUntilPayment >= 0) paymentStatus = 'due_soon';
              }

              const cfg = statusConfig[client.status] || statusConfig.inactive;
              const initial = (client.company || client.name || '?').charAt(0).toUpperCase();

              return (
                <tr key={client.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      {/* Avatar — monochrome */}
                      <div style={{
                        width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)',
                        color: 'rgba(255,255,255,0.80)', fontWeight: 700, fontSize: '0.875rem',
                      }}>
                        {initial}
                      </div>
                      <div>
                        <p style={{ fontWeight: 600, color: 'rgba(255,255,255,0.88)', fontSize: '0.875rem' }}>
                          {client.company || client.name}
                        </p>
                        {permissions?.canViewClientContacts && (
                          <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.35)', marginTop: 1 }}>
                            {client.company ? client.name : client.email}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  {permissions?.canViewClientContacts && (
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'rgba(255,255,255,0.55)', fontSize: '0.8125rem' }}>
                          <Mail size={12} style={{ flexShrink: 0 }} /> {client.email}
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'rgba(255,255,255,0.55)', fontSize: '0.8125rem' }}>
                          <Phone size={12} style={{ flexShrink: 0 }} /> {client.phone}
                        </span>
                      </div>
                    </td>
                  )}

                  {permissions?.canViewClientFinancials && (
                    <>
                      <td style={{ color: 'rgba(255,255,255,0.70)', fontSize: '0.875rem' }}>
                        R$ {client.monthly_budget?.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '—'}
                      </td>

                      <td>
                        {nextPaymentDate ? (
                          <div>
                            <p style={{ fontSize: '0.875rem', fontWeight: 600, color: paymentStatus === 'due_soon' ? 'rgba(253,224,71,0.85)' : 'rgba(255,255,255,0.70)' }}>
                              {nextPaymentDate.toLocaleDateString('pt-BR')}
                            </p>
                            <p style={{ fontSize: '0.75rem', color: paymentStatus === 'due_soon' ? 'rgba(253,224,71,0.60)' : 'rgba(255,255,255,0.28)', marginTop: 2 }}>
                              {daysUntilPayment > 0 ? `${daysUntilPayment} dias` : 'Vence hoje'}
                            </p>
                          </div>
                        ) : (
                          <span style={{ color: 'rgba(255,255,255,0.22)', fontSize: '0.8125rem' }}>—</span>
                        )}
                      </td>

                      <td>
                        {contractEndDate ? (
                          <div>
                            <p style={{ fontSize: '0.875rem', fontWeight: 600, color: isExpired ? 'rgba(252,165,165,0.85)' : isExpiringSoon ? 'rgba(253,224,71,0.85)' : 'rgba(255,255,255,0.70)' }}>
                              {contractEndDate.toLocaleDateString('pt-BR')}
                            </p>
                            <p style={{ fontSize: '0.75rem', marginTop: 2, color: isExpired ? 'rgba(252,165,165,0.60)' : isExpiringSoon ? 'rgba(253,224,71,0.60)' : 'rgba(255,255,255,0.28)' }}>
                              {isExpired ? `Vencido há ${Math.abs(daysUntilEnd)} dias` : daysUntilEnd === 0 ? 'Vence hoje' : `${daysUntilEnd} dias`}
                            </p>
                          </div>
                        ) : (
                          <span style={{ color: 'rgba(255,255,255,0.22)', fontSize: '0.8125rem' }}>—</span>
                        )}
                      </td>
                    </>
                  )}

                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <MonoBadge variant={client.status === 'active' ? 'success' : client.status === 'churned' ? 'danger' : client.status === 'prospect' ? 'warning' : 'default'}>
                        <span className={cfg.dot} />
                        {cfg.label}
                      </MonoBadge>
                      {isExpired && <MonoBadge variant="danger">Contrato Vencido</MonoBadge>}
                      {isExpiringSoon && <MonoBadge variant="warning">Vence em Breve</MonoBadge>}
                    </div>
                  </td>

                  <td>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button style={{
                          width: 32, height: 32, borderRadius: 8,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          background: 'transparent', border: '1px solid rgba(255,255,255,0.07)',
                          color: 'rgba(255,255,255,0.40)', cursor: 'pointer', transition: 'all 0.12s ease',
                        }}
                          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = 'rgba(255,255,255,0.70)'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.40)'; }}
                        >
                          <MoreHorizontal size={15} />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" style={{ background: 'rgba(17,18,22,0.97)', backdropFilter: 'blur(16px)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 12, minWidth: 140 }}>
                        <DropdownMenuItem
                          onClick={() => openClientModal(client)}
                          style={{ color: 'rgba(255,255,255,0.70)', fontSize: '0.875rem', cursor: 'pointer' }}
                          onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        >
                          <Edit size={14} style={{ marginRight: 8 }} /> Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDelete(client.id)}
                          style={{ color: 'rgba(252,165,165,0.80)', fontSize: '0.875rem', cursor: 'pointer' }}
                          onMouseEnter={e => e.currentTarget.style.background = 'rgba(252,165,165,0.06)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        >
                          <Trash size={14} style={{ marginRight: 8 }} /> Excluir
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ClientModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveClient}
        client={selectedClient}
      />
    </div>
  );
}

export default withAuth(ClientsPage);
