-- Werkstatt: interaktive Workshop-Bausteine (nach Permantier) – anonym per Link, live aggregiert
-- Arten: wertetarget (drei Top-Werte im Kreis der sechs Bedürfnisfelder) · voting (Punkte verteilen) · geschichten (Beiträge sammeln)

create table ws_sessions (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('wertetarget','voting','geschichten')),
  title text not null,
  intro text,
  token text not null unique default encode(gen_random_bytes(9), 'hex'),
  status text not null default 'offen',          -- offen | geschlossen
  settings jsonb not null default '{}'::jsonb,    -- voting: {points: 3} · wertetarget: {values: 3} · geschichten: {}
  created_by uuid references profiles(id),
  created_at timestamptz default now()
);

create table ws_items (                            -- voting: Optionen · geschichten: Erzählanlässe · wertetarget: optional eigene Wertbegriffe
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references ws_sessions(id) on delete cascade,
  nr int not null default 0,
  text text not null,
  hint text,
  active boolean not null default true
);

-- Beiträge: bewusst OHNE Personenbezug
create table ws_entries (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references ws_sessions(id) on delete cascade,
  payload jsonb not null,
  created_at timestamptz default now()
);

alter table ws_sessions enable row level security;
alter table ws_items enable row level security;
alter table ws_entries enable row level security;
create policy wss_rw on ws_sessions for all using (is_member()) with check (is_member());
create policy wsi_rw on ws_items for all using (is_member()) with check (is_member());
create policy wse_none on ws_entries for select using (false);

-- Öffentlich: Session per Token
create or replace function public.ws_get(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'session', jsonb_build_object('id', s.id, 'kind', s.kind, 'title', s.title, 'intro', s.intro, 'settings', s.settings, 'status', s.status),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'nr', i.nr, 'text', i.text, 'hint', i.hint) order by i.nr), '[]'::jsonb) from ws_items i where i.session_id = s.id and i.active)
  )
  from ws_sessions s where s.token = p_token and s.status = 'offen'
$$;

-- Öffentlich: Beitrag abgeben (validiert je Art)
create or replace function public.ws_submit(p_token text, p_payload jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare s ws_sessions; v_max int; v_sum int; v_k text; v_v text; v_n int;
begin
  select * into s from ws_sessions where token = p_token and status = 'offen';
  if not found then raise exception 'Werkstatt nicht offen'; end if;
  if s.kind = 'wertetarget' then
    v_max := coalesce((s.settings->>'values')::int, 3);
    if jsonb_typeof(p_payload->'values') <> 'array' then raise exception 'Keine Werte'; end if;
    v_n := jsonb_array_length(p_payload->'values');
    if v_n < 1 or v_n > v_max then raise exception 'Anzahl Werte ungültig'; end if;
    if exists (select 1 from jsonb_array_elements(p_payload->'values') e where (e->>'field') not in ('sicherheit','zugehoerigkeit','wachstum','abwechslung','bedeutung','beitrag') or length(coalesce(e->>'label','')) > 60) then raise exception 'Ungültiger Wert'; end if;
    insert into ws_entries (session_id, payload) values (s.id, jsonb_build_object('values', p_payload->'values'));
  elsif s.kind = 'voting' then
    v_max := coalesce((s.settings->>'points')::int, 3); v_sum := 0;
    if jsonb_typeof(p_payload->'votes') <> 'object' then raise exception 'Keine Punkte'; end if;
    for v_k, v_v in select * from jsonb_each_text(p_payload->'votes') loop
      if not exists (select 1 from ws_items i where i.id::text = v_k and i.session_id = s.id) then raise exception 'Ungültige Option'; end if;
      if v_v::int < 0 then raise exception 'Ungültig'; end if;
      v_sum := v_sum + v_v::int;
    end loop;
    if v_sum < 1 or v_sum > v_max then raise exception 'Punkte: 1 bis %', v_max; end if;
    insert into ws_entries (session_id, payload) values (s.id, jsonb_build_object('votes', p_payload->'votes'));
  elsif s.kind = 'geschichten' then
    if length(trim(coalesce(p_payload->>'text',''))) < 10 then raise exception 'Geschichte zu kurz'; end if;
    if length(p_payload->>'text') > 3000 then raise exception 'Geschichte zu lang'; end if;
    if p_payload ? 'item_id' and not exists (select 1 from ws_items i where i.id::text = p_payload->>'item_id' and i.session_id = s.id) then raise exception 'Ungültiger Anlass'; end if;
    insert into ws_entries (session_id, payload) values (s.id, jsonb_build_object('text', p_payload->>'text', 'item_id', p_payload->>'item_id', 'field', p_payload->>'field', 'title', left(coalesce(p_payload->>'title',''), 80)));
  end if;
  return true;
end $$;

-- Mitglieder: aggregierte Resultate (keine Einzelbeiträge mit Reihenfolge-Bezug)
create or replace function public.ws_results(p_session_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s ws_sessions; v_n int; r jsonb;
begin
  if not is_member() then raise exception 'Kein Zugriff'; end if;
  select * into s from ws_sessions where id = p_session_id;
  if not found then raise exception 'Nicht gefunden'; end if;
  select count(*) into v_n from ws_entries where session_id = p_session_id;
  if s.kind = 'wertetarget' then
    select jsonb_build_object(
      'fields', (select coalesce(jsonb_object_agg(f, c), '{}'::jsonb) from (select e->>'field' as f, count(*) as c from ws_entries w, jsonb_array_elements(w.payload->'values') e where w.session_id = p_session_id group by 1) t),
      'labels', (select coalesce(jsonb_agg(jsonb_build_object('label', l, 'field', f, 'n', c) order by c desc, l), '[]'::jsonb) from (select e->>'label' as l, e->>'field' as f, count(*) as c from ws_entries w, jsonb_array_elements(w.payload->'values') e where w.session_id = p_session_id and length(coalesce(e->>'label','')) > 0 group by 1, 2) t)
    ) into r;
  elsif s.kind = 'voting' then
    select jsonb_build_object('items', (select coalesce(jsonb_agg(jsonb_build_object('item_id', i.id, 'nr', i.nr, 'text', i.text, 'points', coalesce(p.pts, 0)) order by coalesce(p.pts, 0) desc, i.nr), '[]'::jsonb)
      from ws_items i left join (select k as item_id, sum(v::int) as pts from ws_entries w, jsonb_each_text(w.payload->'votes') as kv(k, v) where w.session_id = p_session_id group by k) p on p.item_id = i.id::text
      where i.session_id = p_session_id and i.active)) into r;
  else
    select jsonb_build_object('stories', (select coalesce(jsonb_agg(jsonb_build_object('title', w.payload->>'title', 'text', w.payload->>'text', 'item_id', w.payload->>'item_id', 'field', w.payload->>'field') order by random()), '[]'::jsonb) from ws_entries w where w.session_id = p_session_id),
      'fields', (select coalesce(jsonb_object_agg(f, c), '{}'::jsonb) from (select w.payload->>'field' as f, count(*) as c from ws_entries w where w.session_id = p_session_id and length(coalesce(w.payload->>'field','')) > 0 group by 1) t)) into r;
  end if;
  return r || jsonb_build_object('n', v_n, 'kind', s.kind);
end $$;

grant execute on function public.ws_get(text), public.ws_submit(text, jsonb) to anon, authenticated;
revoke execute on function public.ws_results(uuid) from anon;

-- Seed: drei vorbereitete Werkstätten für den Werteprozess (Mai 2027)
with o as (select id from profiles where email = 'moser.stefan79@gmail.com')
insert into ws_sessions (kind, title, intro, status, settings, created_by) values
('wertetarget', 'Wertetarget Emmenpark – meine drei Top-Werte', 'Wähle die drei Werte, die dich am meisten ausmachen – nicht die, die man von dir erwartet. Es gibt keine richtigen oder falschen Werte. Anonym; wir sehen nur das Gesamtbild.', 'geschlossen', '{"values": 3}', (select id from o)),
('geschichten', 'Zehn Emmenpark-Geschichten', 'Erzähl eine Geschichte, die typisch für uns ist – so, wie du sie einem Freund erzählen würdest. Drei bis zehn Sätze reichen. Anonym.', 'geschlossen', '{}', (select id from o)),
('voting', 'Handlungsfelder priorisieren', 'Verteile drei Punkte auf die Handlungsfelder, die uns am meisten voranbringen. Mehrere Punkte auf dasselbe Feld sind erlaubt.', 'geschlossen', '{"points": 3}', (select id from o));

insert into ws_items (session_id, nr, text, hint)
select s.id, x.nr, x.text, x.hint from ws_sessions s, (values
 (1,'Herkunftsgeschichte','Wo kommen wir her?'),
 (2,'Gründergeschichte','Wer hat angefangen – und was war das Warum?'),
 (3,'Gästegeschichte','Ein Gast oder Kunde, der uns in Erinnerung bleibt'),
 (4,'Referenzgeschichte','Woran waren wir beteiligt, worauf sind wir stolz?'),
 (5,'Unterschiedsgeschichte','Was machen wir anders als andere?'),
 (6,'Produkt- oder Gerichtgeschichte','Was ist das Besondere an dem, was aus unserer Küche kommt?'),
 (7,'Nutzengeschichte','Was hat ein Kunde durch uns gewonnen – Zeit, Freude, Entlastung?'),
 (8,'Könnensgeschichte','Welches Wissen oder Handwerk steckt bei uns?'),
 (9,'Verbindungsgeschichte','Mit wem arbeiten wir zusammen, wer gehört dazu?'),
 (10,'Heldengeschichte','Wie haben wir jemandem in einer schwierigen Situation geholfen?')
) as x(nr, text, hint) where s.kind = 'geschichten' and s.title = 'Zehn Emmenpark-Geschichten';

insert into ws_items (session_id, nr, text)
select s.id, x.nr, x.text from ws_sessions s, (values (1,'Delegation und Entscheidungsspielräume'),(2,'Kommunikation und Informationsfluss'),(3,'Gästeerlebnis und Qualität'),(4,'Zusammenarbeit Küche – Service – Events'),(5,'Rekrutierung und Einarbeitung'),(6,'Erfolge sichtbar machen und feiern')) as x(nr, text)
where s.kind = 'voting' and s.title = 'Handlungsfelder priorisieren';
