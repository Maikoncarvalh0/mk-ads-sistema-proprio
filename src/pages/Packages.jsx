
import { useLiveRefresh } from '@/lib/live';
import React, { useState, useEffect } from "react";
import { ServicePackage } from "@/entities/ServicePackage";
import { Client } from "@/entities/Client";
import { ClientPackageSubscription } from "@/entities/ClientPackageSubscription";
import { Plus, Package, MoreHorizontal, Edit, Trash, Link as LinkIcon, Minus, Video, Image as ImageIcon, FileText, Instagram, Film, AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import ConfirmationModal from "../components/shared/ConfirmationModal";
import PackageModal from "../components/packages/PackageModal";
import LinkPackageModal from "../components/packages/LinkPackageModal";
import ResetPackageModal from "../components/packages/ResetPackageModal";
import withAuth from '../components/auth/withAuth';
import { useUserPermissions } from '../components/auth/withPermissions'; // Added import

const serviceIcons = {
  'Vídeos': Video, 'Artes': ImageIcon, 'Posts': FileText, 'Stories': Instagram, 'Reels': Film,
  'Videos': Video, 'Arte': ImageIcon, 'Post': FileText, 'Story': Instagram, 'Reel': Film
};

const getServiceIcon = (serviceName) => {
    const key = Object.keys(serviceIcons).find(k => serviceName.toLowerCase().includes(k.toLowerCase()));
    return key ? serviceIcons[key] : Package;
};

function PackagesPage() {
    const [packages, setPackages] = useState([]);
    const [clients, setClients] = useState([]);
    const [subscriptions, setSubscriptions] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const [isPackageModalOpen, setIsPackageModalOpen] = useState(false);
    const [selectedPackage, setSelectedPackage] = useState(null);

    const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
    const [packageToLink, setPackageToLink] = useState(null);
    
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);

    const [isResetModalOpen, setIsResetModalOpen] = useState(false);
    const [subscriptionToReset, setSubscriptionToReset] = useState(null);

    const { permissions } = useUserPermissions(); // Added permissions hook

    useEffect(() => { loadData(); }, []);

    // Tempo real: recarrega em silêncio quando outra pessoa (ou o Claude) muda algo

    useLiveRefresh(["service_packages", "client_package_subscriptions", "clients"], () => loadData(true));

    const loadData = async (silent = false) => {
        if (!silent) setIsLoading(true);
        try {
            const [packagesData, clientsData, subsData] = await Promise.all([
                ServicePackage.list(), Client.list(), ClientPackageSubscription.list()
            ]);
            setPackages(packagesData);
            setClients(clientsData);
            setSubscriptions(subsData);
        } catch (error) {
            console.error("Erro ao carregar dados:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSavePackage = async (data) => {
        if (selectedPackage) {
            await ServicePackage.update(selectedPackage.id, data);
        } else {
            await ServicePackage.create(data);
        }
        await loadData();
        closeModals();
    };

    const handleLinkPackage = async (data) => {
        const pkg = packages.find(p => p.id === data.package_id);
        if (!pkg) return;

        const newSubscription = {
            ...data,
            remaining_services: pkg.included_services.map(s => ({
                name: s.name,
                total: s.quantity,
                used: 0
            }))
        };
        await ClientPackageSubscription.create(newSubscription);
        await loadData();
        closeModals();
    };

    const handleServiceCountChange = async (subscriptionId, serviceName, change) => {
        const sub = subscriptions.find(s => s.id === subscriptionId);
        if (!sub) return;
        
        const updatedServices = sub.remaining_services.map(s => {
            if (s.name === serviceName) {
                const newUsed = s.used + change;
                return { ...s, used: Math.max(0, Math.min(s.total, newUsed)) };
            }
            return s;
        });

        await ClientPackageSubscription.update(sub.id, { remaining_services: updatedServices });
        await loadData();
    };
    
    const handleDeleteClick = (item, type) => {
        setItemToDelete({ item, type });
        setIsDeleteModalOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (!itemToDelete) return;
        const { item, type } = itemToDelete;
        if (type === 'package') {
            await ServicePackage.delete(item.id);
        } else if (type === 'subscription') {
            await ClientPackageSubscription.delete(item.id);
        }
        await loadData();
        closeModals();
    };

    const handleResetClick = (subscription) => {
        setSubscriptionToReset(subscription);
        setIsResetModalOpen(true);
    };

    const handleResetPackage = async (resetData) => {
        if (!subscriptionToReset) return;
        
        await ClientPackageSubscription.update(subscriptionToReset.id, resetData);
        await loadData();
        closeModals();
    };

    const openPackageModal = (pkg = null) => {
        setSelectedPackage(pkg);
        setIsPackageModalOpen(true);
    };

    const openLinkModal = (pkg) => {
        setPackageToLink(pkg);
        setIsLinkModalOpen(true);
    };

    const closeModals = () => {
        setIsPackageModalOpen(false);
        setIsLinkModalOpen(false);
        setIsDeleteModalOpen(false);
        setIsResetModalOpen(false);
        setSelectedPackage(null);
        setPackageToLink(null);
        setItemToDelete(null);
        setSubscriptionToReset(null);
    };

    const getClientName = (id) => clients.find(c => c.id === id)?.name || 'N/A';
    const getPackageName = (id) => packages.find(p => p.id === id)?.name || 'N/A';


    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 40, animation: 'blurReveal 0.55s cubic-bezier(0.22,1,0.36,1) both' }}>
            <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <h1 style={{ fontSize: 'clamp(1.25rem,2.5vw,1.625rem)', fontWeight: 800, letterSpacing: '-0.04em', color: '#fff' }}>Pacotes Vinculados</h1>
                    <button onClick={() => openLinkModal(null)} className="glass-btn-primary" style={{ gap: 7 }}>
                        <LinkIcon size={14} />
                        Vincular Cliente
                    </button>
                </div>
                {subscriptions.length === 0 && !isLoading ? (
                    <div className="mk-empty">
                        <Package size={48} style={{ margin: '0 auto 14px', color: 'rgba(255,255,255,0.15)' }} />
                        <p style={{ fontWeight: 600, color: 'rgba(255,255,255,0.60)', marginBottom: 6 }}>Nenhum pacote vinculado</p>
                        <p style={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.28)' }}>Vincule um modelo de pacote a um cliente para começar.</p>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
                        {subscriptions.map(sub => (
                            <div key={sub.id} style={{ background: 'rgba(22,24,29,0.72)', backdropFilter: 'blur(22px) saturate(180%)', WebkitBackdropFilter: 'blur(22px) saturate(180%)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 18, overflow: 'hidden', position: 'relative', display: 'flex', flexDirection: 'column' }}>
                                <div style={{ position: 'absolute', top: 0, left: '10%', right: '10%', height: 1, background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.10), transparent)', pointerEvents: 'none' }} />
                                <div style={{ padding: '16px 18px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <div>
                                        <p style={{ fontWeight: 700, color: 'rgba(255,255,255,0.90)', fontSize: '0.9375rem', letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: 7 }}>
                                            <Package size={15} style={{ color: 'rgba(255,255,255,0.50)' }} />{getPackageName(sub.package_id)}
                                        </p>
                                        <p style={{ fontSize: '0.8125rem', color: 'rgba(255,255,255,0.55)', marginTop: 3 }}>{getClientName(sub.client_id)}</p>
                                        <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.28)', marginTop: 2, textTransform: 'capitalize' }}>{format(new Date(sub.start_date), "MMMM 'de' yyyy", { locale: ptBR })}</p>
                                    </div>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:bg-white/10"><MoreHorizontal className="w-4 h-4" /></Button></DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="glass-effect border-white/20 text-white">
                                            <DropdownMenuItem onClick={() => handleResetClick(sub)} className="text-yellow-400 hover:!bg-yellow-500/20 hover:!text-yellow-400">
                                                <RotateCcw className="w-4 h-4 mr-2" />
                                                Resetar Mês
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => handleDeleteClick(sub, 'subscription')} className="text-red-400 hover:!bg-red-500/20 hover:!text-red-400"><Trash className="w-4 h-4 mr-2" /> Desvincular</DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                                <div style={{ padding: '12px 18px 16px', display: 'flex', flexDirection: 'column', gap: 12, flexGrow: 1 }}>
                                    {sub.remaining_services.map(service => {
                                        const progress = (service.used / service.total) * 100;
                                        const nearingLimit = progress >= 80 && progress < 100;
                                        const ServiceIcon = getServiceIcon(service.name);
                                        return (
                                            <div key={service.name}>
                                                {nearingLimit && (
                                                    <div style={{ background: 'rgba(253,224,71,0.06)', border: '1px solid rgba(253,224,71,0.18)', borderRadius: 8, padding: '4px 10px', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                                                        <AlertTriangle size={12} style={{ color: 'rgba(253,224,71,0.80)', flexShrink: 0 }} />
                                                        <span style={{ fontSize: '0.6875rem', color: 'rgba(253,224,71,0.80)', fontWeight: 600 }}>{service.name} próximo do limite ({service.used}/{service.total})</span>
                                                    </div>
                                                )}
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.875rem' }}>
                                                    <ServiceIcon size={14} style={{ color: 'rgba(255,255,255,0.40)', flexShrink: 0 }} />
                                                    <span style={{ flex: 1, fontWeight: 500, color: 'rgba(255,255,255,0.70)' }}>{service.name}</span>
                                                    <span style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'rgba(255,255,255,0.80)' }}>{service.used}/{service.total}</span>
                                                    <Button onClick={() => handleServiceCountChange(sub.id, service.name, -1)} variant="ghost" size="icon" className="h-6 w-6 text-slate-400 hover:bg-white/10"><Minus className="w-3 h-3"/></Button>
                                                    <Button onClick={() => handleServiceCountChange(sub.id, service.name, 1)} variant="ghost" size="icon" className="h-6 w-6 text-slate-400 hover:bg-white/10"><Plus className="w-3 h-3"/></Button>
                                                </div>
                                                <div style={{ height: 3, background: 'rgba(255,255,255,0.07)', borderRadius: 99, marginTop: 5, overflow: 'hidden' }}>
                                                    <div style={{ height: '100%', width: `${progress}%`, background: nearingLimit ? 'rgba(253,224,71,0.70)' : 'rgba(255,255,255,0.35)', borderRadius: 99, transition: 'width 0.3s ease' }} />
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {permissions?.canViewPackagePrices && (
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.04em', color: '#fff' }}>Modelos de Pacote</h2>
                        <button onClick={() => openPackageModal()} className="glass-btn" style={{ gap: 7 }}>
                            <Plus size={14} />
                            Novo Modelo
                        </button>
                    </div>
                    {packages.length === 0 && !isLoading ? (
                        <div className="mk-empty">
                            <Package size={48} style={{ margin: '0 auto 14px', color: 'rgba(255,255,255,0.15)' }} />
                            <p style={{ fontWeight: 600, color: 'rgba(255,255,255,0.60)', marginBottom: 6 }}>Crie seu primeiro modelo</p>
                            <p style={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.28)' }}>Modelos de pacote são templates reutilizáveis que você pode vincular aos clientes.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
                            {packages.map(pkg => (
                                <div key={pkg.id} style={{ background: 'rgba(22,24,29,0.72)', backdropFilter: 'blur(22px) saturate(180%)', WebkitBackdropFilter: 'blur(22px) saturate(180%)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 18, overflow: 'hidden', position: 'relative', display: 'flex', flexDirection: 'column' }}>
                                    <div style={{ position: 'absolute', top: 0, left: '10%', right: '10%', height: 1, background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.10), transparent)', pointerEvents: 'none' }} />
                                    <div style={{ padding: '16px 18px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                            <p style={{ fontWeight: 700, color: 'rgba(255,255,255,0.90)', fontSize: '0.9375rem', letterSpacing: '-0.02em' }}>{pkg.name}</p>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:bg-white/10"><MoreHorizontal className="w-4 h-4" /></Button></DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="glass-effect border-white/20 text-white">
                                                    <DropdownMenuItem onClick={() => openPackageModal(pkg)}><Edit className="w-4 h-4 mr-2" /> Editar</DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleDeleteClick(pkg, 'package')} className="text-red-400 hover:!bg-red-500/20 hover:!text-red-400"><Trash className="w-4 h-4 mr-2" /> Excluir</DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                        {permissions?.canViewPackagePrices && (
                                            <p style={{ fontSize: '0.8125rem', color: 'rgba(255,255,255,0.40)', marginTop: 4 }}>R$ {pkg.price.toFixed(2)}</p>
                                        )}
                                    </div>
                                    <div style={{ padding: '12px 18px', display: 'flex', flexWrap: 'wrap', gap: 6, flexGrow: 1 }}>
                                        {pkg.included_services.map(s => (
                                            <span key={s.name} style={{ padding: '3px 9px', borderRadius: 99, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.10)', color: 'rgba(255,255,255,0.55)', fontSize: '0.75rem', fontWeight: 500 }}>{s.quantity}x {s.name}</span>
                                        ))}
                                    </div>
                                    <div style={{ padding: '0 18px 16px' }}>
                                        <button onClick={() => openLinkModal(pkg)} className="glass-btn" style={{ gap: 7, width: '100%', justifyContent: 'center' }}>
                                            <LinkIcon size={13} />Vincular a Cliente
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            <PackageModal isOpen={isPackageModalOpen} onClose={closeModals} onSave={handleSavePackage} packageData={selectedPackage} />
            <LinkPackageModal isOpen={isLinkModalOpen} onClose={closeModals} onSave={handleLinkPackage} pkg={packageToLink} clients={clients} packages={packages} />
            <ResetPackageModal 
                isOpen={isResetModalOpen} 
                onClose={closeModals} 
                onReset={handleResetPackage} 
                subscription={subscriptionToReset}
                packageName={subscriptionToReset ? getPackageName(subscriptionToReset.package_id) : ''}
                clientName={subscriptionToReset ? getClientName(subscriptionToReset.client_id) : ''}
            />
            <ConfirmationModal isOpen={isDeleteModalOpen} onClose={closeModals} onConfirm={handleConfirmDelete} title="Confirmar Exclusão" description="Tem certeza que deseja excluir este item? Esta ação não pode ser desfeita." />
        </div>
    );
}

export default withAuth(PackagesPage);
