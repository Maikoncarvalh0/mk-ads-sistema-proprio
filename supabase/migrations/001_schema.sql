-- MK Ads Sistema 2027 — esquema do banco (gerado a partir de base44/entities)
create extension if not exists pgcrypto;

create or replace function public.mk_touch_updated() returns trigger language plpgsql set search_path = public as $$
begin new.updated_date = now(); return new; end $$;

create table if not exists public.app_settings (
  id text primary key default replace(gen_random_uuid()::text,'-',''),
  "key" text,
  "value" text,
  extra jsonb not null default '{}'::jsonb,
  created_by text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
drop trigger if exists trg_app_settings_touch on public.app_settings;
create trigger trg_app_settings_touch before update on public.app_settings for each row execute function public.mk_touch_updated();
alter table public.app_settings enable row level security;
drop policy if exists "equipe MK acessa app_settings" on public.app_settings;
create policy "equipe MK acessa app_settings" on public.app_settings for all to authenticated using (true) with check (true);

create table if not exists public.clients (
  id text primary key default replace(gen_random_uuid()::text,'-',''),
  "name" text,
  "email" text,
  "phone" text,
  "company" text,
  "industry" text,
  "status" text default 'prospect',
  "address" text,
  "notes" text,
  "monthly_budget" numeric,
  "contract_start_date" date,
  "contract_end_date" date,
  "payment_day" numeric,
  "drive_url" text,
  "connected_accounts" jsonb,
  extra jsonb not null default '{}'::jsonb,
  created_by text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
drop trigger if exists trg_clients_touch on public.clients;
create trigger trg_clients_touch before update on public.clients for each row execute function public.mk_touch_updated();
alter table public.clients enable row level security;
drop policy if exists "equipe MK acessa clients" on public.clients;
create policy "equipe MK acessa clients" on public.clients for all to authenticated using (true) with check (true);

create table if not exists public.client_package_subscriptions (
  id text primary key default replace(gen_random_uuid()::text,'-',''),
  "client_id" text,
  "package_id" text,
  "start_date" date,
  "status" text default 'active',
  "remaining_services" jsonb,
  extra jsonb not null default '{}'::jsonb,
  created_by text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
drop trigger if exists trg_client_package_subscriptions_touch on public.client_package_subscriptions;
create trigger trg_client_package_subscriptions_touch before update on public.client_package_subscriptions for each row execute function public.mk_touch_updated();
alter table public.client_package_subscriptions enable row level security;
drop policy if exists "equipe MK acessa client_package_subscriptions" on public.client_package_subscriptions;
create policy "equipe MK acessa client_package_subscriptions" on public.client_package_subscriptions for all to authenticated using (true) with check (true);

create table if not exists public.events (
  id text primary key default replace(gen_random_uuid()::text,'-',''),
  "title" text,
  "description" text,
  "event_type" text default 'meeting',
  "start_date" timestamptz,
  "end_date" timestamptz,
  "all_day" boolean default false,
  "client_id" text,
  "location" text,
  "participants" jsonb,
  "color" text default 'blue',
  "reminder_minutes" numeric,
  "google_calendar_id" text,
  "status" text default 'confirmed',
  "audio_notes" jsonb,
  "is_recurring" boolean default false,
  "recurrence_pattern" text,
  "recurrence_end_date" date,
  "parent_event_id" text,
  extra jsonb not null default '{}'::jsonb,
  created_by text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
drop trigger if exists trg_events_touch on public.events;
create trigger trg_events_touch before update on public.events for each row execute function public.mk_touch_updated();
alter table public.events enable row level security;
drop policy if exists "equipe MK acessa events" on public.events;
create policy "equipe MK acessa events" on public.events for all to authenticated using (true) with check (true);

create table if not exists public.financial_categories (
  id text primary key default replace(gen_random_uuid()::text,'-',''),
  "name" text,
  "type" text,
  extra jsonb not null default '{}'::jsonb,
  created_by text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
drop trigger if exists trg_financial_categories_touch on public.financial_categories;
create trigger trg_financial_categories_touch before update on public.financial_categories for each row execute function public.mk_touch_updated();
alter table public.financial_categories enable row level security;
drop policy if exists "equipe MK acessa financial_categories" on public.financial_categories;
create policy "equipe MK acessa financial_categories" on public.financial_categories for all to authenticated using (true) with check (true);

create table if not exists public.financial_transactions (
  id text primary key default replace(gen_random_uuid()::text,'-',''),
  "description" text,
  "amount" numeric,
  "type" text,
  "category_id" text,
  "transaction_date" date,
  "due_date" date,
  "status" text default 'paid',
  "payment_method" text,
  "client_id" text,
  "notes" text,
  extra jsonb not null default '{}'::jsonb,
  created_by text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
drop trigger if exists trg_financial_transactions_touch on public.financial_transactions;
create trigger trg_financial_transactions_touch before update on public.financial_transactions for each row execute function public.mk_touch_updated();
alter table public.financial_transactions enable row level security;
drop policy if exists "equipe MK acessa financial_transactions" on public.financial_transactions;
create policy "equipe MK acessa financial_transactions" on public.financial_transactions for all to authenticated using (true) with check (true);

create table if not exists public.meeting_reports (
  id text primary key default replace(gen_random_uuid()::text,'-',''),
  "client_id" text,
  "project_id" text,
  "meeting_date" date,
  "title" text,
  "raw_notes" text,
  "action_plan" jsonb,
  "summary" text,
  "participants" jsonb,
  extra jsonb not null default '{}'::jsonb,
  created_by text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
drop trigger if exists trg_meeting_reports_touch on public.meeting_reports;
create trigger trg_meeting_reports_touch before update on public.meeting_reports for each row execute function public.mk_touch_updated();
alter table public.meeting_reports enable row level security;
drop policy if exists "equipe MK acessa meeting_reports" on public.meeting_reports;
create policy "equipe MK acessa meeting_reports" on public.meeting_reports for all to authenticated using (true) with check (true);

create table if not exists public.mind_maps (
  id text primary key default replace(gen_random_uuid()::text,'-',''),
  "title" text,
  "description" text,
  "nodes" jsonb,
  "thumbnail" text,
  extra jsonb not null default '{}'::jsonb,
  created_by text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
drop trigger if exists trg_mind_maps_touch on public.mind_maps;
create trigger trg_mind_maps_touch before update on public.mind_maps for each row execute function public.mk_touch_updated();
alter table public.mind_maps enable row level security;
drop policy if exists "equipe MK acessa mind_maps" on public.mind_maps;
create policy "equipe MK acessa mind_maps" on public.mind_maps for all to authenticated using (true) with check (true);

create table if not exists public.monthly_schedules (
  id text primary key default replace(gen_random_uuid()::text,'-',''),
  "client_id" text,
  "month_reference" text,
  "schedule_config" jsonb,
  "daily_content" jsonb,
  "notes" text,
  "is_locked" boolean default false,
  extra jsonb not null default '{}'::jsonb,
  created_by text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
drop trigger if exists trg_monthly_schedules_touch on public.monthly_schedules;
create trigger trg_monthly_schedules_touch before update on public.monthly_schedules for each row execute function public.mk_touch_updated();
alter table public.monthly_schedules enable row level security;
drop policy if exists "equipe MK acessa monthly_schedules" on public.monthly_schedules;
create policy "equipe MK acessa monthly_schedules" on public.monthly_schedules for all to authenticated using (true) with check (true);

create table if not exists public.notes (
  id text primary key default replace(gen_random_uuid()::text,'-',''),
  "title" text,
  "content" text,
  extra jsonb not null default '{}'::jsonb,
  created_by text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
drop trigger if exists trg_notes_touch on public.notes;
create trigger trg_notes_touch before update on public.notes for each row execute function public.mk_touch_updated();
alter table public.notes enable row level security;
drop policy if exists "equipe MK acessa notes" on public.notes;
create policy "equipe MK acessa notes" on public.notes for all to authenticated using (true) with check (true);

create table if not exists public.notifications (
  id text primary key default replace(gen_random_uuid()::text,'-',''),
  "user_email" text,
  "title" text,
  "description" text,
  "is_read" boolean default false,
  "link_to" text,
  extra jsonb not null default '{}'::jsonb,
  created_by text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
drop trigger if exists trg_notifications_touch on public.notifications;
create trigger trg_notifications_touch before update on public.notifications for each row execute function public.mk_touch_updated();
alter table public.notifications enable row level security;
drop policy if exists "equipe MK acessa notifications" on public.notifications;
create policy "equipe MK acessa notifications" on public.notifications for all to authenticated using (true) with check (true);

create table if not exists public.projects (
  id text primary key default replace(gen_random_uuid()::text,'-',''),
  "name" text,
  "client_id" text,
  "description" text,
  "status" text default 'active',
  "color" text default 'blue',
  extra jsonb not null default '{}'::jsonb,
  created_by text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
drop trigger if exists trg_projects_touch on public.projects;
create trigger trg_projects_touch before update on public.projects for each row execute function public.mk_touch_updated();
alter table public.projects enable row level security;
drop policy if exists "equipe MK acessa projects" on public.projects;
create policy "equipe MK acessa projects" on public.projects for all to authenticated using (true) with check (true);

create table if not exists public.project_tasks (
  id text primary key default replace(gen_random_uuid()::text,'-',''),
  "title" text,
  "description" text,
  "project_id" text,
  "client_id" text,
  "status" text default 'todo',
  "priority" text default 'medium',
  "assigned_to" text,
  "due_date" date,
  "completed_date" date,
  "source" text default 'manual',
  "meeting_report_id" text,
  extra jsonb not null default '{}'::jsonb,
  created_by text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
drop trigger if exists trg_project_tasks_touch on public.project_tasks;
create trigger trg_project_tasks_touch before update on public.project_tasks for each row execute function public.mk_touch_updated();
alter table public.project_tasks enable row level security;
drop policy if exists "equipe MK acessa project_tasks" on public.project_tasks;
create policy "equipe MK acessa project_tasks" on public.project_tasks for all to authenticated using (true) with check (true);

create table if not exists public.service_packages (
  id text primary key default replace(gen_random_uuid()::text,'-',''),
  "name" text,
  "description" text,
  "price" numeric,
  "included_services" jsonb,
  extra jsonb not null default '{}'::jsonb,
  created_by text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
drop trigger if exists trg_service_packages_touch on public.service_packages;
create trigger trg_service_packages_touch before update on public.service_packages for each row execute function public.mk_touch_updated();
alter table public.service_packages enable row level security;
drop policy if exists "equipe MK acessa service_packages" on public.service_packages;
create policy "equipe MK acessa service_packages" on public.service_packages for all to authenticated using (true) with check (true);

create table if not exists public.service_prices (
  id text primary key default replace(gen_random_uuid()::text,'-',''),
  "service_key" text,
  "service_name" text,
  "base_price" numeric,
  "unit" text,
  "description" text,
  extra jsonb not null default '{}'::jsonb,
  created_by text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
drop trigger if exists trg_service_prices_touch on public.service_prices;
create trigger trg_service_prices_touch before update on public.service_prices for each row execute function public.mk_touch_updated();
alter table public.service_prices enable row level security;
drop policy if exists "equipe MK acessa service_prices" on public.service_prices;
create policy "equipe MK acessa service_prices" on public.service_prices for all to authenticated using (true) with check (true);

create table if not exists public.social_media_posts (
  id text primary key default replace(gen_random_uuid()::text,'-',''),
  "title" text,
  "client_id" text,
  "platform" text,
  "post_type" text,
  "caption" text,
  "scheduled_date" timestamptz,
  "status" text default 'to_do',
  "checklist" jsonb,
  "media_url" text,
  "internal_notes" text,
  "hashtags" jsonb,
  "priority" text default 'medium',
  extra jsonb not null default '{}'::jsonb,
  created_by text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
drop trigger if exists trg_social_media_posts_touch on public.social_media_posts;
create trigger trg_social_media_posts_touch before update on public.social_media_posts for each row execute function public.mk_touch_updated();
alter table public.social_media_posts enable row level security;
drop policy if exists "equipe MK acessa social_media_posts" on public.social_media_posts;
create policy "equipe MK acessa social_media_posts" on public.social_media_posts for all to authenticated using (true) with check (true);

create table if not exists public.tasks (
  id text primary key default replace(gen_random_uuid()::text,'-',''),
  "title" text,
  "description" text,
  "status" text default 'pending',
  "priority" text default 'medium',
  "category" text,
  "assigned_to" text,
  "client_id" text,
  "due_date" date,
  "completion_date" date,
  "package_service" text,
  "tags" jsonb,
  "create_social_post" boolean default false,
  "social_post_details" jsonb,
  extra jsonb not null default '{}'::jsonb,
  created_by text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
drop trigger if exists trg_tasks_touch on public.tasks;
create trigger trg_tasks_touch before update on public.tasks for each row execute function public.mk_touch_updated();
alter table public.tasks enable row level security;
drop policy if exists "equipe MK acessa tasks" on public.tasks;
create policy "equipe MK acessa tasks" on public.tasks for all to authenticated using (true) with check (true);

create table if not exists public.profiles (
  id text primary key default replace(gen_random_uuid()::text,'-',''),
  "full_name" text,
  "email" text,
  "role" text default 'user',
  extra jsonb not null default '{}'::jsonb,
  created_by text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
drop trigger if exists trg_profiles_touch on public.profiles;
create trigger trg_profiles_touch before update on public.profiles for each row execute function public.mk_touch_updated();
alter table public.profiles enable row level security;
drop policy if exists "equipe le perfis" on public.profiles;
create policy "equipe le perfis" on public.profiles for select to authenticated using (true);
drop policy if exists "cada um edita o seu perfil" on public.profiles;
create policy "cada um edita o seu perfil" on public.profiles for update to authenticated using (id = auth.uid()::text) with check (id = auth.uid()::text);

-- Perfil criado automaticamente quando alguém se cadastra no login
create or replace function public.mk_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id::text, new.email, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)),
          case when (select count(*) from public.profiles) = 0 then 'admin' else 'user' end)
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.mk_new_user();
revoke execute on function public.mk_new_user() from public, anon, authenticated;

-- Tokens do Google Agenda ficam fora do alcance do navegador (só as funções do servidor leem)
create table if not exists public.google_tokens (
  user_id text primary key,
  access_token text,
  refresh_token text,
  expires_at timestamptz,
  updated_date timestamptz not null default now()
);
alter table public.google_tokens enable row level security;
-- sem políticas: nenhum usuário logado acessa direto; só a service role das funções
