-- Kulturfahrplan (nach Permantier, «Haltung entscheidet», Kap. 10/11):
-- 1) Puls: Skala bis 10 pro Katalog, Folgefrage «+1 Punkt» pro Item, Katalog «Unternehmer-Check (6 Aspekte)»
-- 2) Delegationsmandate: vier Empowerment-Faktoren (Schermuly) als Prüffragen

alter table puls_templates add column if not exists scale_max int not null default 5 check (scale_max in (5, 10));
alter table puls_items add column if not exists followup boolean not null default false; -- Folgefrage «Was müsste passieren, damit du einen Punkt höher gehst?»

-- puls_get: Skala und Folgefrage mitliefern
create or replace function public.puls_get(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'run', jsonb_build_object('id', r.id, 'title', r.title, 'intro', r.intro, 'target_group', r.target_group, 'status', r.status, 'closes_at', r.closes_at, 'scale_max', t.scale_max),
    'items', (select jsonb_agg(jsonb_build_object('id', i.id, 'nr', i.nr, 'category', i.category, 'text', i.text, 'type', i.type, 'followup', i.followup) order by i.nr)
              from puls_items i where i.template_id = r.template_id and i.active)
  )
  from puls_runs r join puls_templates t on t.id = r.template_id
  where r.token = p_token and r.status = 'offen' and (r.closes_at is null or r.closes_at >= current_date)
$$;

-- puls_submit: Wertebereich gemäss Katalog
create or replace function public.puls_submit(p_token text, p_answers jsonb, p_comments jsonb default '{}'::jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_run puls_runs; v_max int; v_k text; v_v text;
begin
  select * into v_run from puls_runs where token = p_token and status = 'offen' and (closes_at is null or closes_at >= current_date);
  if not found then raise exception 'Befragung nicht offen'; end if;
  select scale_max into v_max from puls_templates where id = v_run.template_id;
  if jsonb_typeof(p_answers) <> 'object' or (select count(*) from jsonb_object_keys(p_answers)) = 0 then raise exception 'Keine Antworten'; end if;
  for v_k, v_v in select * from jsonb_each_text(p_answers) loop
    if not exists (select 1 from puls_items i where i.id::text = v_k and i.template_id = v_run.template_id) then raise exception 'Ungültiges Item'; end if;
    if v_v::int not between 1 and v_max then raise exception 'Ungültiger Wert'; end if;
  end loop;
  insert into puls_responses (run_id, answers, comments) values (v_run.id, p_answers, coalesce(p_comments, '{}'::jsonb));
  return true;
end $$;

-- puls_results: Umpolung gemäss Skala, Kommentare mit Item-Nr, scale_max im Resultat
create or replace function public.puls_results(p_run_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_run puls_runs; v_max int; v_n int; v_items jsonb; v_comments jsonb;
begin
  if not is_member() then raise exception 'Kein Zugriff'; end if;
  select * into v_run from puls_runs where id = p_run_id;
  if not found then raise exception 'Lauf nicht gefunden'; end if;
  select scale_max into v_max from puls_templates where id = v_run.template_id;
  select count(*) into v_n from puls_responses where run_id = p_run_id;
  if v_n < v_run.min_responses then
    return jsonb_build_object('n', v_n, 'min', v_run.min_responses, 'locked', true, 'scale_max', v_max);
  end if;
  select jsonb_agg(x order by (x->>'nr')::int) into v_items from (
    select jsonb_build_object(
      'item_id', i.id, 'nr', i.nr, 'category', i.category, 'text', i.text, 'reverse', i.reverse,
      'mean', round(avg(case when i.reverse then v_max + 1 - (r.answers->>i.id::text)::int else (r.answers->>i.id::text)::int end)::numeric, 2),
      'n', count(r.id),
      'dist', (select jsonb_object_agg(v, c) from (
                 select case when i.reverse then v_max + 1 - (r2.answers->>i.id::text)::int else (r2.answers->>i.id::text)::int end as v, count(*) as c
                 from puls_responses r2 where r2.run_id = p_run_id and r2.answers ? i.id::text group by 1) d)
    ) as x
    from puls_items i join puls_responses r on r.run_id = p_run_id and r.answers ? i.id::text
    where i.template_id = v_run.template_id and i.type = 'scale'
    group by i.id, i.nr, i.category, i.text, i.reverse
  ) s;
  select jsonb_agg(jsonb_build_object('item_id', c.k, 'nr', i.nr, 'item', i.text, 'text', c.v) order by i.nr, random()) into v_comments
  from puls_responses r
  cross join jsonb_each_text(r.comments) as c(k, v)
  left join puls_items i on i.id::text = c.k
  where r.run_id = p_run_id and length(trim(c.v)) > 0;
  return jsonb_build_object('n', v_n, 'min', v_run.min_responses, 'locked', false, 'scale_max', v_max, 'items', coalesce(v_items, '[]'::jsonb), 'comments', coalesce(v_comments, '[]'::jsonb));
end $$;

-- Katalog «Unternehmer-Check» – sechs Aspekte unternehmerischen Denkens (nach Permantier, angelehnt an EOS)
with o as (select id from profiles where email = 'moser.stefan79@gmail.com'),
t as (
  insert into puls_templates (title, description, active, created_by, scale_max)
  values ('Unternehmer-Check (6 Aspekte)',
          'Jährlicher Kultur-Check: sechs Aspekte unternehmerischen Denkens auf einer Skala 1–10 einschätzen. Die Zahl ist das eine – entscheidend ist die Folgefrage: Was müsste passieren, damit du einen Punkt höher gehst? Nach Permantier («Haltung entscheidet»), angelehnt an das EOS-Modell. Erster Lauf mit der GL nach der Klausur April 2027.',
          true, (select id from o), 10)
  returning id)
insert into puls_items (template_id, nr, category, text, type, reverse, followup, source) values
((select id from t),1,'Menschen','Die Menschen passen zu unseren Werten, alle sind richtig eingesetzt, und jede Person versteht, will und kann ihren Job.','scale',false,true,'Permantier, 6 Aspekte – Unsere Haltung zum Miteinander'),
((select id from t),2,'Vision','Das «Warum» der Emmenpark AG, die Ziele, die Positionierung am Markt und die Strategie für die nächsten Jahre sind mir bekannt.','scale',false,true,'Permantier, 6 Aspekte – Unsere Haltung zum «Wofür»'),
((select id from t),3,'Daten','Wir erfassen die richtigen Kennzahlen; ich weiss, was von wem kontrolliert wird und mit welchen Konsequenzen – und welche Zahlen uns fehlen.','scale',false,true,'Permantier, 6 Aspekte – Unsere Haltung zu Kennzahlen'),
((select id from t),4,'Prozesse','Unsere Abläufe für Mitarbeitende, Marketing, Verkauf, Kosten, Projekte und Gäste sind klar geregelt.','scale',false,true,'Permantier, 6 Aspekte – Unsere Haltung zu Prozessen'),
((select id from t),5,'Umsetzung','Wir setzen die richtigen Prioritäten, setzen Vorhaben nachhaltig um und haben die Ressourcen, getroffene Entscheide auch umzusetzen.','scale',false,true,'Permantier, 6 Aspekte – Unsere Haltung zur Umsetzung'),
((select id from t),6,'Probleme & Themen','Es gibt Vertrauen und Offenheit, alle Themen zuzulassen; Ansprechpersonen sind bekannt und Entscheide sind transparent.','scale',false,true,'Permantier, 6 Aspekte – Unsere Haltung bei Schwierigkeiten'),
((select id from t),7,'Freitext','Welche drei Werte leben wir bei der Emmenpark AG wirklich – nicht die auf dem Papier, sondern die in unseren Geschichten?','text',false,false,'Permantier, Werteprozess');

-- Delegationsmandate: vier Empowerment-Faktoren (Schermuly) als Prüffragen
alter table delegation_mandates
  add column if not exists emp_kompetenz text,        -- Ist die Person gefordert, nicht überfordert? Welche Weiterbildung braucht sie?
  add column if not exists emp_einfluss text,         -- Darf sie wirklich entscheiden – oder holt der Inhaber es zurück?
  add column if not exists emp_bedeutsamkeit text,    -- Sieht sie, was ihre Arbeit bewirkt? Wie wird der Erfolg sichtbar gemacht?
  add column if not exists emp_selbstbestimmung text; -- Bestimmt sie das Wie, die Zeit und die Mittel selbst?

-- Vereinbarungen im GL-Team-Canvas ergänzen
update team_canvas set vereinbarungen = vereinbarungen || '[{"text":"Werteprozess für Meilenstein 20 als Beteiligungsprozess: Wertetarget, sechs Identitätsfragen, zehn Emmenpark-Geschichten, drei Wertecluster (zwei Tage, alle Mitarbeitenden)","owner":"Markus Balsiger","bis":"2027-06-30","status":"offen"},{"text":"Unternehmer-Check (6 Aspekte, Skala 1–10) als jährlichen Kultur-Check mit der GL starten","owner":"Stefan Moser","bis":"2027-06-30","status":"offen"}]'::jsonb
where team = 'GL';
