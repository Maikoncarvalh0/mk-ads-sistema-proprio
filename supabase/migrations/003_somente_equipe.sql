-- Só a equipe MK acessa os dados: perfis com papel admin ou user (cadastros desconhecidos ficam 'pending')
create or replace function public.mk_is_team() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid()::text and role in ('admin','user'));
$$;
revoke execute on function public.mk_is_team() from public, anon;
grant execute on function public.mk_is_team() to authenticated;
create or replace function public.mk_my_role() returns text language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()::text;
$$;
revoke execute on function public.mk_my_role() from public, anon;
grant execute on function public.mk_my_role() to authenticated;

create or replace function public.mk_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare papel text;
begin
  if lower(new.email) like '%@agenciamkads.com' or lower(new.email) = 'maikonvilelacarvalho@gmail.com' then
    papel := case when lower(new.email) in ('maikon@agenciamkads.com','maikonvilelacarvalho@gmail.com') then 'admin' else 'user' end;
  else
    papel := 'pending'; -- e-mail de fora da equipe: sem acesso até um admin aprovar
  end if;
  insert into public.profiles (id, email, full_name, role)
  values (new.id::text, new.email, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)), papel)
  on conflict (id) do nothing;
  return new;
end $$;
revoke execute on function public.mk_new_user() from public, anon, authenticated;

drop policy if exists "equipe MK acessa app_settings" on public.app_settings;
create policy "equipe MK acessa app_settings" on public.app_settings for all to authenticated using (public.mk_is_team()) with check (public.mk_is_team());
drop policy if exists "equipe MK acessa clients" on public.clients;
create policy "equipe MK acessa clients" on public.clients for all to authenticated using (public.mk_is_team()) with check (public.mk_is_team());
drop policy if exists "equipe MK acessa client_package_subscriptions" on public.client_package_subscriptions;
create policy "equipe MK acessa client_package_subscriptions" on public.client_package_subscriptions for all to authenticated using (public.mk_is_team()) with check (public.mk_is_team());
drop policy if exists "equipe MK acessa events" on public.events;
create policy "equipe MK acessa events" on public.events for all to authenticated using (public.mk_is_team()) with check (public.mk_is_team());
drop policy if exists "equipe MK acessa financial_categories" on public.financial_categories;
create policy "equipe MK acessa financial_categories" on public.financial_categories for all to authenticated using (public.mk_is_team()) with check (public.mk_is_team());
drop policy if exists "equipe MK acessa financial_transactions" on public.financial_transactions;
create policy "equipe MK acessa financial_transactions" on public.financial_transactions for all to authenticated using (public.mk_is_team()) with check (public.mk_is_team());
drop policy if exists "equipe MK acessa meeting_reports" on public.meeting_reports;
create policy "equipe MK acessa meeting_reports" on public.meeting_reports for all to authenticated using (public.mk_is_team()) with check (public.mk_is_team());
drop policy if exists "equipe MK acessa mind_maps" on public.mind_maps;
create policy "equipe MK acessa mind_maps" on public.mind_maps for all to authenticated using (public.mk_is_team()) with check (public.mk_is_team());
drop policy if exists "equipe MK acessa monthly_schedules" on public.monthly_schedules;
create policy "equipe MK acessa monthly_schedules" on public.monthly_schedules for all to authenticated using (public.mk_is_team()) with check (public.mk_is_team());
drop policy if exists "equipe MK acessa notes" on public.notes;
create policy "equipe MK acessa notes" on public.notes for all to authenticated using (public.mk_is_team()) with check (public.mk_is_team());
drop policy if exists "equipe MK acessa notifications" on public.notifications;
create policy "equipe MK acessa notifications" on public.notifications for all to authenticated using (public.mk_is_team()) with check (public.mk_is_team());
drop policy if exists "equipe MK acessa projects" on public.projects;
create policy "equipe MK acessa projects" on public.projects for all to authenticated using (public.mk_is_team()) with check (public.mk_is_team());
drop policy if exists "equipe MK acessa project_tasks" on public.project_tasks;
create policy "equipe MK acessa project_tasks" on public.project_tasks for all to authenticated using (public.mk_is_team()) with check (public.mk_is_team());
drop policy if exists "equipe MK acessa service_packages" on public.service_packages;
create policy "equipe MK acessa service_packages" on public.service_packages for all to authenticated using (public.mk_is_team()) with check (public.mk_is_team());
drop policy if exists "equipe MK acessa service_prices" on public.service_prices;
create policy "equipe MK acessa service_prices" on public.service_prices for all to authenticated using (public.mk_is_team()) with check (public.mk_is_team());
drop policy if exists "equipe MK acessa social_media_posts" on public.social_media_posts;
create policy "equipe MK acessa social_media_posts" on public.social_media_posts for all to authenticated using (public.mk_is_team()) with check (public.mk_is_team());
drop policy if exists "equipe MK acessa tasks" on public.tasks;
create policy "equipe MK acessa tasks" on public.tasks for all to authenticated using (public.mk_is_team()) with check (public.mk_is_team());

drop policy if exists "equipe le perfis" on public.profiles;
create policy "equipe le perfis" on public.profiles for select to authenticated using (public.mk_is_team() or id = auth.uid()::text);
drop policy if exists "cada um edita o seu perfil" on public.profiles;
create policy "cada um edita o seu perfil" on public.profiles for update to authenticated using (id = auth.uid()::text) with check (id = auth.uid()::text and role = public.mk_my_role());
drop policy if exists "admin gerencia perfis" on public.profiles;
create policy "admin gerencia perfis" on public.profiles for all to authenticated using (public.mk_my_role() = 'admin') with check (public.mk_my_role() = 'admin');

drop policy if exists "equipe envia arquivos" on storage.objects;
create policy "equipe envia arquivos" on storage.objects for insert to authenticated with check (bucket_id = 'arquivos' and public.mk_is_team());
drop policy if exists "equipe edita arquivos" on storage.objects;
create policy "equipe edita arquivos" on storage.objects for update to authenticated using (bucket_id = 'arquivos' and public.mk_is_team());
drop policy if exists "equipe apaga arquivos" on storage.objects;
create policy "equipe apaga arquivos" on storage.objects for delete to authenticated using (bucket_id = 'arquivos' and public.mk_is_team());
