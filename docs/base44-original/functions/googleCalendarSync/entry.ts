import { createClientFromRequest } from 'npm:@base44/sdk@0.8.21';

const GOOGLE_CLIENT_ID = Deno.env.get("GOOGLE_CLIENT_ID");
const GOOGLE_CLIENT_SECRET = Deno.env.get("GOOGLE_CLIENT_SECRET");
const BASE44_APP_URL = Deno.env.get("BASE44_APP_URL");
const REDIRECT_URI = `${BASE44_APP_URL}/googlecallback`;

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);

        let body;
        try {
            body = await req.json();
        } catch {
            return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
        }

        const { action, code, event_data, event_id, google_event_id } = body;

        // Get user for all actions except get_auth_url and auto_sync
        let user = null;
        if (action !== 'get_auth_url' && action !== 'auto_sync') {
            try {
                user = await base44.auth.me();
                if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
            } catch {
                return Response.json({ error: 'Unauthorized' }, { status: 401 });
            }
        }

        // ── Generate OAuth URL ──────────────────────────────────────
        if (action === 'get_auth_url') {
            const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
                `client_id=${GOOGLE_CLIENT_ID}` +
                `&redirect_uri=${encodeURIComponent(REDIRECT_URI)}` +
                `&response_type=code` +
                `&scope=${encodeURIComponent('https://www.googleapis.com/auth/calendar')}` +
                `&access_type=offline` +
                `&prompt=consent` +
                `&state=${user?.email || 'user'}`;
            return Response.json({ auth_url: authUrl, redirect_uri: REDIRECT_URI });
        }

        // ── Exchange code for tokens ────────────────────────────────
        if (action === 'exchange_code') {
            const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    code, client_id: GOOGLE_CLIENT_ID, client_secret: GOOGLE_CLIENT_SECRET,
                    redirect_uri: REDIRECT_URI, grant_type: 'authorization_code'
                })
            });
            const tokens = await tokenResponse.json();
            if (tokens.error) return Response.json({ error: tokens.error_description || tokens.error }, { status: 400 });

            await base44.asServiceRole.entities.User.update(user.id, {
                google_calendar_access_token: tokens.access_token,
                google_calendar_refresh_token: tokens.refresh_token,
                google_calendar_token_expiry: new Date(Date.now() + (tokens.expires_in * 1000)).toISOString(),
                google_calendar_sync_token: null // reset sync token on reconnect
            });
            return Response.json({ success: true, message: 'Google Calendar conectado com sucesso!' });
        }

        // ── Helper: get valid access token (auto-refresh) ───────────
        const getAccessToken = async (userId) => {
            const userData = await base44.asServiceRole.entities.User.get(userId);
            if (!userData.google_calendar_access_token) throw new Error('Usuário não conectado ao Google Calendar');

            const expiry = new Date(userData.google_calendar_token_expiry);
            if (expiry > new Date(Date.now() + 60000)) {
                return { token: userData.google_calendar_access_token, userData };
            }

            // Refresh
            const refreshResponse = await fetch('https://oauth2.googleapis.com/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    refresh_token: userData.google_calendar_refresh_token,
                    client_id: GOOGLE_CLIENT_ID, client_secret: GOOGLE_CLIENT_SECRET,
                    grant_type: 'refresh_token'
                })
            });
            const newTokens = await refreshResponse.json();
            if (newTokens.error) throw new Error('Falha ao renovar token: ' + newTokens.error);

            await base44.asServiceRole.entities.User.update(userId, {
                google_calendar_access_token: newTokens.access_token,
                google_calendar_token_expiry: new Date(Date.now() + (newTokens.expires_in * 1000)).toISOString()
            });
            return { token: newTokens.access_token, userData: { ...userData, google_calendar_access_token: newTokens.access_token } };
        };

        // ── AUTO SYNC (chamado pela automação agendada) ─────────────
        // Usa syncToken para buscar APENAS mudanças desde o último sync
        // Evita reprocessar eventos já existentes e desperdiçar créditos
        if (action === 'auto_sync') {
            // Busca todos os usuários conectados ao Google Calendar
            const allUsers = await base44.asServiceRole.entities.User.list();
            const connectedUsers = allUsers.filter(u => u.google_calendar_access_token);

            if (connectedUsers.length === 0) {
                return Response.json({ success: true, message: 'Nenhum usuário conectado ao Google Calendar' });
            }

            let totalCreated = 0;
            let totalUpdated = 0;
            let totalDeleted = 0;

            for (const u of connectedUsers) {
                try {
                    const { token } = await getAccessToken(u.id);

                    let url;
                    if (u.google_calendar_sync_token) {
                        // Incremental sync — só busca mudanças desde o último sync
                        url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?` +
                            `syncToken=${encodeURIComponent(u.google_calendar_sync_token)}` +
                            `&singleEvents=true`;
                    } else {
                        // Primeira sync — busca próximos 90 dias
                        const timeMin = new Date().toISOString();
                        const timeMax = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
                        url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?` +
                            `timeMin=${timeMin}&timeMax=${timeMax}&maxResults=250&orderBy=startTime&singleEvents=true`;
                    }

                    const response = await fetch(url, {
                        headers: { 'Authorization': `Bearer ${token}` }
                    });

                    // Se syncToken expirou, resetar e aguardar próxima execução
                    if (response.status === 410) {
                        await base44.asServiceRole.entities.User.update(u.id, { google_calendar_sync_token: null });
                        console.log(`syncToken expirado para ${u.email}, resetado.`);
                        continue;
                    }

                    const data = await response.json();
                    if (data.error) {
                        console.error(`Erro Google API para ${u.email}:`, data.error.message);
                        continue;
                    }

                    // Salva o novo syncToken para próxima execução incremental
                    if (data.nextSyncToken) {
                        await base44.asServiceRole.entities.User.update(u.id, {
                            google_calendar_sync_token: data.nextSyncToken
                        });
                    }

                    for (const item of data.items || []) {
                        if (item.status === 'cancelled') {
                            // Evento deletado no Google Calendar → remove localmente
                            const existing = await base44.asServiceRole.entities.Event.filter({ google_calendar_id: item.id });
                            if (existing.length > 0) {
                                await base44.asServiceRole.entities.Event.delete(existing[0].id);
                                totalDeleted++;
                            }
                            continue;
                        }

                        const eventPayload = {
                            title: item.summary || 'Sem título',
                            description: item.description || '',
                            start_date: item.start?.dateTime || item.start?.date,
                            end_date: item.end?.dateTime || item.end?.date,
                            all_day: !item.start?.dateTime,
                            location: item.location || '',
                            google_calendar_id: item.id,
                            event_type: 'other',
                            status: 'confirmed'
                        };

                        const existing = await base44.asServiceRole.entities.Event.filter({ google_calendar_id: item.id });

                        if (existing.length === 0) {
                            await base44.asServiceRole.entities.Event.create(eventPayload);
                            totalCreated++;
                        } else {
                            // Atualiza apenas se mudou
                            const e = existing[0];
                            const changed = e.title !== eventPayload.title ||
                                e.description !== eventPayload.description ||
                                e.start_date !== eventPayload.start_date ||
                                e.end_date !== eventPayload.end_date ||
                                e.location !== eventPayload.location;

                            if (changed) {
                                await base44.asServiceRole.entities.Event.update(e.id, eventPayload);
                                totalUpdated++;
                            }
                        }
                    }
                } catch (userError) {
                    console.error(`Erro ao sincronizar usuário ${u.email}:`, userError.message);
                }
            }

            return Response.json({
                success: true,
                message: `Sync concluído: ${totalCreated} criados, ${totalUpdated} atualizados, ${totalDeleted} removidos`
            });
        }

        // ── Create event in Google Calendar ─────────────────────────
        if (action === 'create_event') {
            const { token } = await getAccessToken(user.id);
            const googleEvent = {
                summary: event_data.title,
                description: event_data.description || '',
                start: { dateTime: event_data.start_date, timeZone: 'America/Sao_Paulo' },
                end: { dateTime: event_data.end_date, timeZone: 'America/Sao_Paulo' },
                location: event_data.location || '',
                attendees: event_data.participants?.map(email => ({ email })) || []
            };

            const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(googleEvent)
            });
            const result = await response.json();
            if (result.error) return Response.json({ error: result.error.message }, { status: 400 });

            await base44.asServiceRole.entities.Event.update(event_id, { google_calendar_id: result.id });
            return Response.json({ success: true, google_event_id: result.id });
        }

        // ── Update event in Google Calendar ─────────────────────────
        if (action === 'update_event') {
            const { token } = await getAccessToken(user.id);
            const googleEvent = {
                summary: event_data.title,
                description: event_data.description || '',
                start: { dateTime: event_data.start_date, timeZone: 'America/Sao_Paulo' },
                end: { dateTime: event_data.end_date, timeZone: 'America/Sao_Paulo' },
                location: event_data.location || '',
                attendees: event_data.participants?.map(email => ({ email })) || []
            };

            const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${google_event_id}`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(googleEvent)
            });
            const result = await response.json();
            if (result.error) return Response.json({ error: result.error.message }, { status: 400 });
            return Response.json({ success: true });
        }

        // ── Delete event from Google Calendar ───────────────────────
        if (action === 'delete_event') {
            const { token } = await getAccessToken(user.id);
            const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${google_event_id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.status !== 204) {
                const error = await response.json();
                return Response.json({ error: error.error?.message || 'Erro ao deletar evento' }, { status: 400 });
            }
            return Response.json({ success: true });
        }

        // ── Manual import (botão na UI) ──────────────────────────────
        // Reseta o syncToken para fazer uma full sync manual
        if (action === 'import_events') {
            const { token } = await getAccessToken(user.id);

            const timeMin = new Date().toISOString();
            const timeMax = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
            const response = await fetch(
                `https://www.googleapis.com/calendar/v3/calendars/primary/events?` +
                `timeMin=${timeMin}&timeMax=${timeMax}&maxResults=250&orderBy=startTime&singleEvents=true`,
                { headers: { 'Authorization': `Bearer ${token}` } }
            );
            const data = await response.json();
            if (data.error) return Response.json({ error: data.error.message }, { status: 400 });

            // Salva o syncToken para syncs incrementais futuros
            if (data.nextSyncToken) {
                await base44.asServiceRole.entities.User.update(user.id, {
                    google_calendar_sync_token: data.nextSyncToken
                });
            }

            let importedCount = 0;
            for (const item of data.items || []) {
                if (item.status === 'cancelled') continue;
                const existing = await base44.asServiceRole.entities.Event.filter({ google_calendar_id: item.id });
                if (existing.length === 0) {
                    await base44.asServiceRole.entities.Event.create({
                        title: item.summary || 'Sem título',
                        description: item.description || '',
                        start_date: item.start?.dateTime || item.start?.date,
                        end_date: item.end?.dateTime || item.end?.date,
                        all_day: !item.start?.dateTime,
                        location: item.location || '',
                        google_calendar_id: item.id,
                        event_type: 'other',
                        status: 'confirmed'
                    });
                    importedCount++;
                }
            }

            return Response.json({
                success: true,
                imported_count: importedCount,
                message: `${importedCount} novos eventos importados!`
            });
        }

        // ── Check connection ─────────────────────────────────────────
        if (action === 'check_connection') {
            const userData = await base44.asServiceRole.entities.User.get(user.id);
            return Response.json({ connected: !!userData.google_calendar_access_token, email: user.email });
        }

        // ── Disconnect ───────────────────────────────────────────────
        if (action === 'disconnect') {
            await base44.asServiceRole.entities.User.update(user.id, {
                google_calendar_access_token: null,
                google_calendar_refresh_token: null,
                google_calendar_token_expiry: null,
                google_calendar_sync_token: null
            });
            return Response.json({ success: true, message: 'Desconectado do Google Calendar' });
        }

        return Response.json({ error: 'Ação inválida' }, { status: 400 });

    } catch (error) {
        console.error('Erro na função Google Calendar:', error);
        return Response.json({ error: error.message || 'Erro interno' }, { status: 500 });
    }
});