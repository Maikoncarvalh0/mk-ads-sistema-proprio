-- Arquivos enviados pelo sistema (logos, anexos, imagens de posts)
insert into storage.buckets (id, name, public) values ('arquivos', 'arquivos', true)
on conflict (id) do nothing;

drop policy if exists "equipe envia arquivos" on storage.objects;
create policy "equipe envia arquivos" on storage.objects for insert to authenticated
  with check (bucket_id = 'arquivos');
drop policy if exists "equipe edita arquivos" on storage.objects;
create policy "equipe edita arquivos" on storage.objects for update to authenticated
  using (bucket_id = 'arquivos');
drop policy if exists "equipe apaga arquivos" on storage.objects;
create policy "equipe apaga arquivos" on storage.objects for delete to authenticated
  using (bucket_id = 'arquivos');
