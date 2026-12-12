-- Gast-Rolle: liest nur Kulturfahrplan/Playbook (statisch), Puls-Fragenkataloge und Werkstatt (inkl. aggregierte Resultate).
-- Keine VR-, GL-, VSOP-, Finanz- oder Personendaten. Kein Schreiben. (0011: alter type app_role add value 'gast')

create or replace function public.is_gast() returns boolean
language sql stable as $$ select public.my_role() = 'gast' $$;

-- Gäste sind keine Mitglieder: alles, was auf is_member()/can_see() basiert, bleibt für sie unsichtbar
create or replace function public.is_member() returns boolean
language sql stable as $$ select public.my_role() in ('admin','vr','gl','eigentuemer') $$;

-- Eigenes Profil lesen (für den Login), aber nicht die anderen
create policy profiles_self_read on profiles for select using (user_id = auth.uid());

-- Lesen für Gäste: Fragenkataloge und Werkstatt
create policy pt_read_gast on puls_templates for select using (is_gast());
create policy pi_read_gast on puls_items for select using (is_gast());
create policy wss_read_gast on ws_sessions for select using (is_gast());
create policy wsi_read_gast on ws_items for select using (is_gast());

-- Aggregierte Werkstatt-Resultate auch für Gäste (anonym, keine Einzelbeiträge)
create or replace function public.ws_results(p_session_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s ws_sessions; v_n int; r jsonb;
begin
  if not (is_member() or is_gast()) then raise exception 'Kein Zugriff'; end if;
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

-- Profil für Noemi Balsiger (Gast); der Login wird separat angelegt
insert into profiles (full_name, email, role, gremium, funktion, active)
values ('Noemi Balsiger', 'noemi.balsiger@emmenpark.ch', 'gast', 'Gast', 'Mitarbeiterin · Testnutzerin Plattform (Psychologie)', true)
on conflict do nothing;
