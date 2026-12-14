import React, { useState, useEffect, useRef } from 'react';
import { AlertTriangle, Trash2, MessageSquare, Save, UserX, ImagePlus, Building2, X, Upload } from 'lucide-react';
import ConfirmationModal from '../components/shared/ConfirmationModal';
import { Client } from '@/entities/Client';
import { Task } from '@/entities/Task';
import { SocialMediaPost } from '@/entities/SocialMediaPost';
import { FinancialTransaction } from '@/entities/FinancialTransaction';
import { Note } from '@/entities/Note';
import { AppSettings } from '@/entities/AppSettings';
import withAuth from '../components/auth/withAuth';
import { useUserPermissions } from '../components/auth/withPermissions';
import { User } from '@/entities/User';

// ── Glass card ────────────────────────────────────────────────────────────────
const GlassCard = ({ children, style = {} }) => (
  <div style={{
    background: 'rgba(22,24,29,0.72)',
    backdropFilter: 'blur(22px) saturate(180%)',
    WebkitBackdropFilter: 'blur(22px) saturate(180%)',
    border: '1px solid rgba(255,255,255,0.09)',
    borderRadius: 18, position: 'relative', overflow: 'hidden',
    ...style,
  }}>
    <div style={{ position: 'absolute', top: 0, left: '10%', right: '10%', height: 1, background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.10), transparent)', pointerEvents: 'none' }} />
    {children}
  </div>
);

// ── Setting row ───────────────────────────────────────────────────────────────
const SettingRow = ({ icon: Icon, iconColor = 'rgba(255,255,255,0.50)', title, description, children }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
      <div style={{ width: 40, height: 40, borderRadius: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.09)', color: iconColor, flexShrink: 0 }}>
        <Icon size={18} />
      </div>
      <div style={{ flex: 1 }}>
        <p style={{ fontWeight: 700, color: 'rgba(255,255,255,0.88)', fontSize: '0.9375rem', letterSpacing: '-0.02em', marginBottom: 4 }}>{title}</p>
        <p style={{ fontSize: '0.8125rem', color: 'rgba(255,255,255,0.38)', lineHeight: 1.55 }}>{description}</p>
      </div>
    </div>
    {children && <div style={{ paddingLeft: 56 }}>{children}</div>}
  </div>
);

function SettingsPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const { permissions } = useUserPermissions();
  const [motivationalPhrase, setMotivationalPhrase] = useState('');
  const [isSavingPhrase, setIsSavingPhrase] = useState(false);

  // ── Logo / branding state ────────────────────────────────────────────────
  const [logoBase64, setLogoBase64] = useState('');
  const [logoPreview, setLogoPreview] = useState('');
  const [appName, setAppName] = useState('MK ADS');
  const [appSubtitle, setAppSubtitle] = useState('Sistema de Gestão');
  const [isSavingBrand, setIsSavingBrand] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const logoInputRef = useRef(null);

  useEffect(() => { loadSettings(); }, []);

  const loadSettings = async () => {
    try {
      const all = await AppSettings.list();
      const get = (key, def = '') => {
        const s = all.find(s => s.key === key);
        return s ? s.value : def;
      };
      setMotivationalPhrase(get('motivational_phrase', 'Organização e rotina = Desempenho e prosperidade'));
      setLogoBase64(get('app_logo', ''));
      setLogoPreview(get('app_logo', ''));
      setAppName(get('app_name', 'MK ADS'));
      setAppSubtitle(get('app_subtitle', 'Sistema de Gestão'));
    } catch {}
  };

  const saveSetting = async (key, value) => {
    try {
      const existing = await AppSettings.filter({ key });
      if (existing.length > 0) await AppSettings.update(existing[0].id, { value });
      else await AppSettings.create({ key, value });
    } catch (e) { throw e; }
  };

  const handleLogoFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      setLogoPreview(e.target.result);
      setLogoBase64(e.target.result);
    };
    reader.readAsDataURL(file);
  };

  const saveBranding = async () => {
    setIsSavingBrand(true);
    try {
      await Promise.all([
        saveSetting('app_logo', logoBase64),
        saveSetting('app_name', appName),
        saveSetting('app_subtitle', appSubtitle),
      ]);
      // Dispatch event so Layout updates without page reload
      window.dispatchEvent(new CustomEvent('app-branding-updated', { detail: { logo: logoBase64, name: appName, subtitle: appSubtitle } }));
      alert('✅ Marca salva com sucesso!');
    } catch { alert('❌ Erro ao salvar'); }
    finally { setIsSavingBrand(false); }
  };

  const saveMotivationalPhrase = async () => {
    setIsSavingPhrase(true);
    try {
      const settings = await AppSettings.filter({ key: 'motivational_phrase' });
      if (settings.length > 0) await AppSettings.update(settings[0].id, { value: motivationalPhrase });
      else await AppSettings.create({ key: 'motivational_phrase', value: motivationalPhrase });
      alert('✅ Frase salva com sucesso!');
    } catch { alert('❌ Erro ao salvar frase'); }
    finally { setIsSavingPhrase(false); }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'EXCLUIR') return;
    setIsDeletingAccount(true);
    try {
      Object.keys(localStorage).filter(k => k.startsWith('mk_')).forEach(k => localStorage.removeItem(k));
    } catch {}
    finally {
      setIsDeletingAccount(false);
      setIsDeleteAccountOpen(false);
      await User.logout();
    }
  };

  const handleResetSystem = async () => {
    const entities = [Client, Task, SocialMediaPost, FinancialTransaction, Note];
    for (const entity of entities) {
      try {
        const records = await entity.list();
        for (const record of records) await entity.delete(record.id);
      } catch {}
    }
    setIsModalOpen(false);
    alert("Sistema resetado com sucesso!");
    window.location.reload();
  };

  const inputStyle = {
    background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)',
    borderRadius: 10, color: 'rgba(255,255,255,0.85)', fontSize: '0.875rem',
    padding: '9px 14px', fontFamily: 'inherit', letterSpacing: '-0.01em', outline: 'none',
    width: '100%', transition: 'all 0.15s ease', boxSizing: 'border-box',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 760, margin: '0 auto', animation: 'blurReveal 0.55s cubic-bezier(0.22,1,0.36,1) both' }}>

      {/* Title card */}
      <GlassCard style={{ padding: '1.5rem 1.75rem' }}>
        <h1 style={{ fontSize: 'clamp(1.25rem,2.5vw,1.625rem)', fontWeight: 800, letterSpacing: '-0.04em', color: '#fff', marginBottom: 4 }}>
          Configurações
        </h1>
        <p style={{ fontSize: '0.8125rem', color: 'rgba(255,255,255,0.35)' }}>
          Gerencie as configurações gerais da sua agência.
        </p>
      </GlassCard>

      {/* ── Branding / Logo ──────────────────────────────────────────────── */}
      <GlassCard style={{ padding: '1.5rem 1.75rem' }}>
        <SettingRow
          icon={Building2}
          title="Identidade Visual"
          description="Configure o logo e o nome que aparecem na barra lateral do sistema. Cada cliente que usar o sistema pode personalizar com a própria marca."
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Logo upload area */}
            <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>

              {/* Drop zone */}
              <div
                onClick={() => logoInputRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setIsDragOver(true); }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={e => { e.preventDefault(); setIsDragOver(false); handleLogoFile(e.dataTransfer.files[0]); }}
                style={{
                  width: 140, height: 100, borderRadius: 12,
                  border: `2px dashed ${isDragOver ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.14)'}`,
                  background: isDragOver ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.03)',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', gap: 8, transition: 'all 0.18s ease', position: 'relative', overflow: 'hidden',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.30)'; e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = isDragOver ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.14)'; e.currentTarget.style.background = isDragOver ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.03)'; }}
              >
                {logoPreview ? (
                  <>
                    <img src={logoPreview} alt="logo" style={{ maxWidth: '90%', maxHeight: '85%', objectFit: 'contain', borderRadius: 6 }} />
                    <button
                      onMouseDown={e => e.stopPropagation()}
                      onClick={e => { e.stopPropagation(); setLogoPreview(''); setLogoBase64(''); }}
                      style={{ position: 'absolute', top: 5, right: 5, width: 20, height: 20, borderRadius: '50%', background: 'rgba(252,129,129,0.25)', border: 'none', color: 'rgba(252,129,129,0.9)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    ><X size={11} /></button>
                  </>
                ) : (
                  <>
                    <Upload size={20} style={{ color: 'rgba(255,255,255,0.25)' }} />
                    <span style={{ fontSize: '0.6875rem', color: 'rgba(255,255,255,0.28)', textAlign: 'center', lineHeight: 1.4, padding: '0 8px' }}>Clique ou arraste<br/>PNG, JPG, SVG, WEBP</span>
                  </>
                )}
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={e => handleLogoFile(e.target.files[0])}
                />
              </div>

              {/* Name fields */}
              <div style={{ flex: 1, minWidth: 200, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'rgba(255,255,255,0.45)', letterSpacing: '0.04em', textTransform: 'uppercase', display: 'block', marginBottom: 5 }}>Nome do Sistema</label>
                  <input
                    value={appName}
                    onChange={e => setAppName(e.target.value)}
                    placeholder="Ex: MK ADS"
                    style={inputStyle}
                    onFocus={e => { e.target.style.borderColor = 'rgba(255,255,255,0.24)'; }}
                    onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.09)'; }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'rgba(255,255,255,0.45)', letterSpacing: '0.04em', textTransform: 'uppercase', display: 'block', marginBottom: 5 }}>Subtítulo</label>
                  <input
                    value={appSubtitle}
                    onChange={e => setAppSubtitle(e.target.value)}
                    placeholder="Ex: Sistema de Gestão"
                    style={inputStyle}
                    onFocus={e => { e.target.style.borderColor = 'rgba(255,255,255,0.24)'; }}
                    onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.09)'; }}
                  />
                </div>
              </div>
            </div>

            {/* Preview */}
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'rgba(255,255,255,0.35)', letterSpacing: '0.04em', textTransform: 'uppercase', display: 'block', marginBottom: 8 }}>Pré-visualização no sidebar</label>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: 'rgba(17,18,22,0.95)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', flexShrink: 0 }}>
                  {logoPreview
                    ? <img src={logoPreview} alt="logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    : <span style={{ fontFamily: 'Montserrat, system-ui, sans-serif', fontWeight: 900, fontSize: 11, letterSpacing: '-0.04em', color: '#fff' }}>{appName.slice(0,2).toUpperCase()}</span>
                  }
                </div>
                <div>
                  <p style={{ fontFamily: 'Montserrat, system-ui, sans-serif', fontWeight: 700, fontSize: 13, letterSpacing: '-0.02em', color: '#fff', lineHeight: 1.2 }}>{appName || 'MK ADS'}</p>
                  <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.28)' }}>{appSubtitle || 'Sistema de Gestão'}</p>
                </div>
              </div>
            </div>

            <button
              onClick={saveBranding}
              disabled={isSavingBrand}
              className="glass-btn-primary"
              style={{ alignSelf: 'flex-start', padding: '9px 20px', gap: 7 }}
            >
              {isSavingBrand ? <><span className="mk-spinner mk-spinner-sm" />Salvando...</> : <><Save size={14} />Salvar Marca</>}
            </button>
          </div>
        </SettingRow>
      </GlassCard>

      {/* Motivational phrase */}
      <GlassCard style={{ padding: '1.5rem 1.75rem' }}>
        <SettingRow
          icon={MessageSquare}
          title="Frase Motivacional"
          description="Essa frase aparece no balão flutuante em todas as páginas do sistema."
        >
          <div style={{ display: 'flex', gap: 10 }}>
            <input
              value={motivationalPhrase}
              onChange={e => setMotivationalPhrase(e.target.value)}
              placeholder="Digite a frase motivacional..."
              style={{ ...inputStyle, flex: 1, width: 'auto' }}
              onFocus={e => { e.target.style.borderColor = 'rgba(255,255,255,0.24)'; e.target.style.boxShadow = '0 0 0 3px rgba(255,255,255,0.04)'; }}
              onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.09)'; e.target.style.boxShadow = 'none'; }}
            />
            <button
              onClick={saveMotivationalPhrase}
              disabled={isSavingPhrase}
              className="glass-btn-primary"
              style={{ padding: '9px 18px', gap: 7, flexShrink: 0 }}
            >
              {isSavingPhrase ? <><span className="mk-spinner mk-spinner-sm" />Salvando...</> : <><Save size={14} />Salvar</>}
            </button>
          </div>
        </SettingRow>
      </GlassCard>

      {/* Delete account */}
      <GlassCard style={{ padding: '1.5rem 1.75rem', border: '1px solid rgba(255,165,100,0.15)' }}>
        <SettingRow
          icon={UserX}
          iconColor="rgba(255,165,100,0.70)"
          title="Excluir Minha Conta"
          description="Sua sessão será encerrada e seus dados de acesso serão removidos. Esta ação não pode ser desfeita."
        >
          <button
            onClick={() => setIsDeleteAccountOpen(true)}
            className="glass-btn"
            style={{ color: 'rgba(255,165,100,0.80)', borderColor: 'rgba(255,165,100,0.20)', gap: 7 }}
          >
            <UserX size={14} />
            Excluir Minha Conta
          </button>
        </SettingRow>
      </GlassCard>

      {/* Reset system — admin only */}
      {permissions?.canResetSystem && (
        <GlassCard style={{ padding: '1.5rem 1.75rem', border: '1px solid rgba(252,165,165,0.18)' }}>
          <SettingRow
            icon={AlertTriangle}
            iconColor="rgba(252,165,165,0.75)"
            title="Resetar o Sistema"
            description="Esta ação é irreversível. Todos os dados — clientes, tarefas, posts, transações financeiras e notas — serão permanentemente excluídos. Use com extrema cautela."
          >
            <button
              onClick={() => setIsModalOpen(true)}
              className="glass-btn"
              style={{ color: 'rgba(252,165,165,0.80)', borderColor: 'rgba(252,165,165,0.20)', gap: 7 }}
            >
              <Trash2 size={14} />
              Resetar Sistema
            </button>
          </SettingRow>
        </GlassCard>
      )}

      <ConfirmationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onConfirm={handleResetSystem}
        title="Confirmar Reset do Sistema"
        description="Você tem certeza absoluta que deseja resetar todos os dados? Esta ação não pode ser desfeita e todos os seus registros serão perdidos para sempre."
        confirmText="Sim, eu entendo, resetar tudo"
      />

      {/* Delete account confirmation modal */}
      {isDeleteAccountOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.70)', backdropFilter: 'blur(8px)', padding: 16 }}>
          <div style={{ background: 'rgba(13,13,15,0.95)', backdropFilter: 'blur(24px)', border: '1px solid rgba(255,165,100,0.20)', borderRadius: 18, padding: '1.75rem', width: '100%', maxWidth: 420 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,165,100,0.10)', border: '1px solid rgba(255,165,100,0.18)', color: 'rgba(255,165,100,0.80)' }}>
                <AlertTriangle size={18} />
              </div>
              <p style={{ fontWeight: 700, color: 'rgba(255,255,255,0.90)', fontSize: '1rem', letterSpacing: '-0.02em' }}>Confirmar Exclusão de Conta</p>
            </div>
            <p style={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.45)', lineHeight: 1.6, marginBottom: 16 }}>
              Digite <strong style={{ color: 'rgba(255,165,100,0.85)' }}>EXCLUIR</strong> para confirmar que deseja encerrar sua conta permanentemente.
            </p>
            <input
              value={deleteConfirmText}
              onChange={e => setDeleteConfirmText(e.target.value)}
              placeholder="Digite EXCLUIR"
              style={{ width: '100%', marginBottom: 16, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 10, color: 'rgba(255,255,255,0.85)', fontSize: '0.875rem', padding: '9px 14px', fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }}
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => { setIsDeleteAccountOpen(false); setDeleteConfirmText(''); }} className="glass-btn" style={{ flex: 1 }}>
                Cancelar
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleteConfirmText !== 'EXCLUIR' || isDeletingAccount}
                style={{
                  flex: 1, padding: '9px 18px', borderRadius: 10, fontWeight: 700, fontSize: '0.875rem',
                  fontFamily: 'inherit', cursor: deleteConfirmText !== 'EXCLUIR' || isDeletingAccount ? 'not-allowed' : 'pointer',
                  background: deleteConfirmText !== 'EXCLUIR' ? 'rgba(255,255,255,0.06)' : 'rgba(255,165,100,0.85)',
                  color: deleteConfirmText !== 'EXCLUIR' ? 'rgba(255,255,255,0.30)' : '#0B0B0D',
                  border: 'none', transition: 'all 0.18s ease',
                }}
              >
                {isDeletingAccount ? 'Processando...' : 'Confirmar Exclusão'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default withAuth(SettingsPage);
