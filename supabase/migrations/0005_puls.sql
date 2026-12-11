-- Pulsbefragung: Fragenkatalog (VR + GL gemeinsam), anonyme Läufe per Link, Auswertung ab 5 Antworten

create table puls_templates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  active boolean not null default true,
  created_by uuid references profiles(id),
  created_at timestamptz default now()
);

create table puls_items (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references puls_templates(id) on delete cascade,
  nr int not null,
  category text not null,            -- z.B. Psychologische Sicherheit · Wohlbefinden · Zusammenarbeit · Führung · Nachfolge
  text text not null,
  type text not null default 'scale', -- scale (1–5) | text
  reverse boolean not null default false,  -- negativ formuliertes Item (wird beim Auswerten umgepolt)
  source text,                        -- Herkunft/Anlehnung, z.B. «angelehnt an Edmondson (1999)»
  active boolean not null default true
);

create table puls_runs (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references puls_templates(id),
  title text not null,
  target_group text not null default 'GL',   -- GL | Alle Mitarbeitenden | Küche | Service | …
  token text not null unique default encode(gen_random_bytes(9), 'hex'),
  opens_at date not null default current_date,
  closes_at date,
  status text not null default 'offen',      -- offen | geschlossen
  min_responses int not null default 5,
  intro text,
  started_by uuid references profiles(id),
  created_at timestamptz default now()
);

-- Antworten: bewusst OHNE Personenbezug. Nur Lauf, Zeitpunkt, Antworten.
create table puls_responses (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references puls_runs(id) on delete cascade,
  answers jsonb not null,            -- {item_id: 1..5}
  comments jsonb default '{}'::jsonb,-- {item_id: text}
  submitted_at timestamptz default now()
);
create index puls_responses_run_idx on puls_responses (run_id);
create index puls_items_template_idx on puls_items (template_id);

alter table puls_templates enable row level security;
alter table puls_items enable row level security;
alter table puls_runs enable row level security;
alter table puls_responses enable row level security;

-- Katalog: alle Mitglieder (VR + GL) lesen und bearbeiten – das ist der «gemeinsam aufbauen»-Teil
create policy pt_read on puls_templates for select using (is_member());
create policy pt_write on puls_templates for all using (is_member()) with check (is_member());
create policy pi_read on puls_items for select using (is_member());
create policy pi_write on puls_items for all using (is_member()) with check (is_member());

-- Läufe: Mitglieder sehen Läufe, starten dürfen VR und CEO (eigentuemer)
create policy pr_read on puls_runs for select using (is_member());
create policy pr_write on puls_runs for all using (is_vr()) with check (is_vr());

-- Rohantworten liest NIEMAND direkt (auch VR nicht) – nur aggregiert über die Funktion unten
create policy presp_none on puls_responses for select using (false);

-- Öffentliches Formular: Fragen eines offenen Laufs per Token (ohne Login)
create or replace function public.puls_get(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'run', jsonb_build_object('id', r.id, 'title', r.title, 'intro', r.intro, 'target_group', r.target_group, 'status', r.status, 'closes_at', r.closes_at),
    'items', (select jsonb_agg(jsonb_build_object('id', i.id, 'nr', i.nr, 'category', i.category, 'text', i.text, 'type', i.type) order by i.nr)
              from puls_items i where i.template_id = r.template_id and i.active)
  )
  from puls_runs r
  where r.token = p_token and r.status = 'offen' and (r.closes_at is null or r.closes_at >= current_date)
$$;

-- Antwort abgeben (anonym). Validiert Token und Antwortwerte.
create or replace function public.puls_submit(p_token text, p_answers jsonb, p_comments jsonb default '{}'::jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_run puls_runs; v_k text; v_v text;
begin
  select * into v_run from puls_runs where token = p_token and status = 'offen' and (closes_at is null or closes_at >= current_date);
  if not found then raise exception 'Befragung nicht offen'; end if;
  if jsonb_typeof(p_answers) <> 'object' or (select count(*) from jsonb_object_keys(p_answers)) = 0 then raise exception 'Keine Antworten'; end if;
  for v_k, v_v in select * from jsonb_each_text(p_answers) loop
    if not exists (select 1 from puls_items i where i.id::text = v_k and i.template_id = v_run.template_id) then raise exception 'Ungültiges Item'; end if;
    if v_v::int not between 1 and 5 then raise exception 'Ungültiger Wert'; end if;
  end loop;
  insert into puls_responses (run_id, answers, comments) values (v_run.id, p_answers, coalesce(p_comments, '{}'::jsonb));
  return true;
end $$;

-- Auswertung: nur für Mitglieder, nur aggregiert, nur ab min_responses
create or replace function public.puls_results(p_run_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_run puls_runs; v_n int; v_items jsonb; v_comments jsonb;
begin
  if not is_member() then raise exception 'Kein Zugriff'; end if;
  select * into v_run from puls_runs where id = p_run_id;
  if not found then raise exception 'Lauf nicht gefunden'; end if;
  select count(*) into v_n from puls_responses where run_id = p_run_id;
  if v_n < v_run.min_responses then
    return jsonb_build_object('n', v_n, 'min', v_run.min_responses, 'locked', true);
  end if;
  select jsonb_agg(x order by x->>'nr') into v_items from (
    select jsonb_build_object(
      'item_id', i.id, 'nr', i.nr, 'category', i.category, 'text', i.text, 'reverse', i.reverse,
      'mean', round(avg(case when i.reverse then 6 - (r.answers->>i.id::text)::int else (r.answers->>i.id::text)::int end)::numeric, 2),
      'n', count(r.answers->>i.id::text),
      'dist', (select jsonb_object_agg(v, c) from (
                 select case when i.reverse then 6 - (r2.answers->>i.id::text)::int else (r2.answers->>i.id::text)::int end as v, count(*) as c
                 from puls_responses r2 where r2.run_id = p_run_id and r2.answers ? i.id::text group by 1) d)
    ) as x
    from puls_items i
    left join puls_responses r on r.run_id = p_run_id and r.answers ? i.id::text
    where i.template_id = v_run.template_id and i.type = 'scale'
    group by i.id, i.nr, i.category, i.text, i.reverse
  ) s;
  -- Freitexte: gemischt, ohne Reihenfolge-Bezug zur Person
  select jsonb_agg(c order by random()) into v_comments from (
    select jsonb_build_object('item_id', k, 'text', v) as c
    from puls_responses r, jsonb_each_text(r.comments) as e(k, v)
    where r.run_id = p_run_id and length(trim(v)) > 0
  ) t;
  return jsonb_build_object('n', v_n, 'min', v_run.min_responses, 'locked', false, 'items', coalesce(v_items, '[]'::jsonb), 'comments', coalesce(v_comments, '[]'::jsonb));
end $$;

grant execute on function public.puls_get(text), public.puls_submit(text, jsonb, jsonb) to anon, authenticated;
revoke execute on function public.puls_results(uuid) from anon;

-- Startkatalog «Teampuls Emmenpark» – Entwurf zur Validierung an der Klausur April 2027
with t as (
  insert into puls_templates (title, description) values
  ('Teampuls Emmenpark (Entwurf)', 'Kurzer Puls, ca. 5 Minuten, anonym. Items in Anlehnung an Edmondson (1999) / PsySafety-Check (psychologische Sicherheit), WHO-5 (Wohlbefinden) und eigene Fragen zu Zusammenarbeit, Führung und Nachfolge. An der Klausur April 2027 mit der GL validieren.')
  returning id)
insert into puls_items (template_id, nr, category, text, type, reverse, source) values
((select id from t),1,'Psychologische Sicherheit','Wenn mir in diesem Team ein Fehler passiert, wird mir das nicht nachgetragen.','scale',false,'angelehnt an Edmondson (1999)'),
((select id from t),2,'Psychologische Sicherheit','Ich kann in diesem Team schwierige Themen und Probleme offen ansprechen.','scale',false,'angelehnt an Edmondson (1999)'),
((select id from t),3,'Psychologische Sicherheit','Es ist sicher, in diesem Team etwas zu wagen oder etwas Neues auszuprobieren.','scale',false,'angelehnt an Edmondson (1999)'),
((select id from t),4,'Psychologische Sicherheit','Ich kann andere im Team um Hilfe bitten, ohne dass es mir negativ ausgelegt wird.','scale',false,'angelehnt an Edmondson (1999)'),
((select id from t),5,'Wohlbefinden','In den letzten zwei Wochen war ich bei der Arbeit meist froh und guter Laune.','scale',false,'angelehnt an WHO-5'),
((select id from t),6,'Wohlbefinden','In den letzten zwei Wochen habe ich mich meist energiegeladen und aktiv gefühlt.','scale',false,'angelehnt an WHO-5'),
((select id from t),7,'Wohlbefinden','Mein Arbeitsalltag war in den letzten zwei Wochen voller Dinge, die mich interessieren.','scale',false,'angelehnt an WHO-5'),
((select id from t),8,'Zusammenarbeit','Ich weiss klar, wofür ich verantwortlich bin und wofür nicht.','scale',false,'eigenes Item (AKV)'),
((select id from t),9,'Zusammenarbeit','Entscheide in meinem Bereich kann ich treffen, ohne auf eine Freigabe von oben warten zu müssen.','scale',false,'eigenes Item (Delegation)'),
((select id from t),10,'Führung','Ich erhalte regelmässig Rückmeldung zu meiner Arbeit – nicht nur, wenn etwas schiefläuft.','scale',false,'eigenes Item'),
((select id from t),11,'Nachfolge','Ich verstehe, wohin sich die Emmenpark AG in den nächsten Jahren entwickeln will.','scale',false,'eigenes Item (Fundament)'),
((select id from t),12,'Nachfolge','Die Veränderungen im Unternehmen machen mir eher Sorgen als Hoffnung.','scale',true,'eigenes Item, negativ gepolt'),
((select id from t),13,'Freitext','Was sollten wir in den nächsten drei Monaten unbedingt beibehalten?','text',false,null),
((select id from t),14,'Freitext','Was sollten wir ändern – und was bräuchte es dafür?','text',false,null);
