-- Liga o tempo real (Supabase Realtime) nas tabelas que o sistema mostra.
-- As mesmas regras de acesso (RLS) valem: cada pessoa só recebe avisos do que pode ver.
do $$
declare t text;
begin
  foreach t in array array['clients','tasks','events','social_media_posts','financial_transactions','financial_categories','notes','mind_maps','monthly_schedules','projects','project_tasks','meeting_reports','service_packages','client_package_subscriptions','profiles','notifications']
  loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
