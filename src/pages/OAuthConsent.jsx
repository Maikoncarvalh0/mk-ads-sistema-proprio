import React, { useEffect, useState } from "react";
import { appParams } from "@/lib/app-params";
import { Button } from "@/components/ui/button";
import { Loader2, ShieldCheck, AlertTriangle, Check, X, Bot } from "lucide-react";

const operationLabels = {
  read: "Ler",
  create: "Criar",
  update: "Editar",
  delete: "Excluir",
};

async function callApi(path, options = {}) {
  const response = await fetch(`${appParams.serverUrl}/api/apps/${appParams.appId}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(appParams.token ? { Authorization: `Bearer ${appParams.token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(
      data?.message || data?.detail || data?.error?.message || "Falha ao falar com o servidor."
    );
    error.status = response.status;
    throw error;
  }
  return data;
}

function groupTools(tools = []) {
  const entities = {};
  const others = [];
  tools.forEach((tool) => {
    if (tool.kind === "entity" && tool.entity) {
      const key = tool.entity;
      if (!entities[key]) entities[key] = { entity: key, operations: [] };
      if (tool.operation) entities[key].operations.push(tool.operation);
    } else {
      others.push(tool);
    }
  });
  return { entities: Object.values(entities), others };
}

export default function OAuthConsent() {
  const [info, setInfo] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isResponding, setIsResponding] = useState(false);

  const ctx = new URLSearchParams(window.location.search).get("ctx");

  useEffect(() => {
    const load = async () => {
      if (!ctx) {
        setError("Link de autorização inválido ou incompleto.");
        setIsLoading(false);
        return;
      }
      try {
        const data = await callApi(`/mcp/consent-info?handle=${encodeURIComponent(ctx)}`);
        if (!data.authenticated) {
          goToLogin(data.login_path);
          return;
        }
        setInfo(data);
      } catch (e) {
        if (e?.status === 401) {
          goToLogin();
          return;
        }
        setError(
          e?.status === 404
            ? "Este pedido de autorização expirou. Volte ao seu assistente e conecte novamente."
            : e?.message || "Não foi possível carregar o pedido de autorização."
        );
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [ctx]);

  const goToLogin = (loginPath = "/login") => {
    const returnTo = encodeURIComponent(`${window.location.pathname}?ctx=${encodeURIComponent(ctx)}`);
    window.location.href = `${loginPath}?returnTo=${returnTo}&from_url=${returnTo}`;
  };

  const respond = async (action) => {
    setIsResponding(true);
    try {
      const { redirect_url } = await callApi("/mcp/authorize-grant", {
        method: "POST",
        body: JSON.stringify({ ctx, action }),
      });
      window.location.href = redirect_url;
    } catch (e) {
      if (e?.status === 401) {
        goToLogin();
        return;
      }
      setError("Não foi possível concluir. Reconecte pelo seu assistente de IA.");
      setIsResponding(false);
    }
  };

  const { entities, others } = groupTools(info?.tools);

  return (
    <div className="min-h-screen w-full bg-[#0A0A0A] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#111111]/90 backdrop-blur-xl shadow-2xl overflow-hidden">
        <div className="px-6 pt-6 pb-4 border-b border-white/10 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#C5CBD6]/15 border border-[#C5CBD6]/30 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-[#C5CBD6]" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold leading-tight">Autorizar conexão</h1>
            <p className="text-sm text-slate-400 mt-0.5">
              {info ? `${info.client_name} quer acessar o ${info.app_name}` : "Verificando o pedido de acesso"}
            </p>
          </div>
        </div>

        <div className="px-6 py-5 max-h-[55vh] overflow-y-auto">
          {isLoading && (
            <div className="flex items-center gap-3 text-slate-400 text-sm py-8 justify-center">
              <Loader2 className="w-5 h-5 animate-spin" />
              Carregando permissões...
            </div>
          )}

          {!isLoading && error && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <p className="text-sm text-amber-100">{error}</p>
            </div>
          )}

          {!isLoading && info && (
            <div className="space-y-4">
              <p className="text-sm text-slate-300">
                Ao aprovar, o assistente poderá executar as ações abaixo com os seus dados, agindo como você:
              </p>

              {entities.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs uppercase tracking-wide text-slate-500 font-semibold">Dados do sistema</p>
                  <div className="space-y-1.5">
                    {entities.map(({ entity, operations }) => (
                      <div
                        key={entity}
                        className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/5 px-3 py-2"
                      >
                        <span className="text-sm text-white truncate">{entity}</span>
                        <div className="flex flex-wrap gap-1 justify-end">
                          {operations.map((op) => (
                            <span
                              key={op}
                              className={
                                op === "read"
                                  ? "text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                                  : op === "delete"
                                  ? "text-[11px] px-2 py-0.5 rounded-full bg-red-500/15 text-red-300 border border-red-500/30"
                                  : "text-[11px] px-2 py-0.5 rounded-full bg-[#C5CBD6]/15 text-[#C5CBD6] border border-[#C5CBD6]/30"
                              }
                            >
                              {operationLabels[op] || op}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {others.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs uppercase tracking-wide text-slate-500 font-semibold">Agentes e funções</p>
                  <div className="space-y-1.5">
                    {others.map((tool) => (
                      <div key={tool.name} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                        <div className="flex items-center gap-2">
                          <Bot className="w-4 h-4 text-[#C5CBD6] shrink-0" />
                          <span className="text-sm text-white">{tool.title || tool.name}</span>
                        </div>
                        {tool.description && (
                          <p className="text-xs text-slate-400 mt-1 line-clamp-2">{tool.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {!isLoading && info && (
          <div className="px-6 py-4 border-t border-white/10 flex gap-3">
            <Button
              variant="outline"
              className="flex-1 border-white/20 bg-transparent text-white hover:bg-white/10"
              onClick={() => respond("deny")}
              disabled={isResponding}
            >
              <X className="w-4 h-4 mr-2" />
              Recusar
            </Button>
            <Button
              className="flex-1 bg-gradient-to-r from-[#5B6B8C] to-[#3F4C66] hover:from-[#4E5D7A] hover:to-[#323C52] text-white font-bold"
              onClick={() => respond("approve")}
              disabled={isResponding}
            >
              {isResponding ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
              Autorizar
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}