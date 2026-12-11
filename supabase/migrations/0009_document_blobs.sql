-- Dokumente, die direkt in der Datenbank liegen (z. B. von der Plattform-Entwicklung eingespielt).
-- storage_path = 'db:<document_id>'. Zugriff folgt der Sichtbarkeit des Dokuments.
create table document_blobs (
  document_id uuid primary key references documents(id) on delete cascade,
  mime text not null default 'application/octet-stream',
  data bytea not null
);
alter table document_blobs enable row level security;
create policy db_read on document_blobs for select using (exists (select 1 from documents d where d.id = document_id and can_see(d.visibility)));
create policy db_write on document_blobs for all using (is_vr()) with check (is_vr());
