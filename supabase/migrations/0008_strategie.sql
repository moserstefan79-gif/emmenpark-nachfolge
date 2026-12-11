-- Strategiemodul nach Grünig/Kühn, «Strategieplanungsprozess» (Haupt, 2. Aufl. 2018):
-- 6 Schritte, 23 Unterschritte; Gesamtebene und Geschäftsebene; Toolbox (PESTEL, Portfolio, SWOT/TOWS,
-- Erfolgsfaktoren, Fünf Kräfte, generische Strategien, Optionenmatrix, Zielportfolio, Materialität, BSC).
-- Für die Emmenpark AG: Unternehmenstyp 2 – drei strategische Geschäftsbereiche (Gastronomie, Events, Catering)
-- mit gemeinsamen Ressourcen (Küche, Marke, Standort). Start der Strategiearbeit an der Kick-off-Klausur April 2027.

-- 1) Prozess: die 23 Unterschritte als Arbeitsplan
create table strat_steps (
  id uuid primary key default gen_random_uuid(),
  nr text not null unique,              -- '1.1' … '6.3'
  step int not null,                    -- 1..6
  step_title text not null,
  title text not null,
  chapter text,                         -- 'K 6'
  level text not null default 'gesamt', -- gesamt | geschaeft | beide
  tools text,                           -- empfohlene Tools
  hint text,                            -- Übertragung auf Emmenpark
  status text not null default 'offen', -- offen | in_arbeit | erledigt | uebersprungen
  owner_id uuid references profiles(id),
  due_date date,
  result text,                          -- Kurzresultat / Verweis auf Analyse
  sort int not null default 0
);

-- 2) Strategische Geschäfte (Geschäftsbereiche)
create table strat_businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  art text not null default 'geschaeftsbereich',   -- geschaeftsfeld | geschaeftsbereich
  angebot text, markt text, ressourcen text,
  lead_id uuid references profiles(id),
  stossrichtung text,                   -- halten | ausbauen | fokussieren | devestieren | neu
  generische_strategie text,            -- gesamtmarkt_preis | gesamtmarkt_differenzierung | teilmarkt_preis | teilmarkt_differenzierung
  positionierung text, geschaeftsmodell text,
  analyse_summary text, strategie text, massnahmen text, finanzperspektive text,
  markt_attraktivitaet int, wettbewerbsstaerke int,   -- Portfolio (1–5)
  umsatz_anteil_pct numeric,
  sort int not null default 0, active boolean not null default true
);

-- 3) Analysen (Gesamt: business_id null) mit strukturiertem Inhalt
create table strat_analyses (
  id uuid primary key default gen_random_uuid(),
  kind text not null,                   -- pestel | szenario | swot | tows | erfolgsfaktoren | five_forces | strategische_gruppen | markt | staerken | materialitaet
  business_id uuid references strat_businesses(id) on delete cascade,
  title text not null,
  content jsonb not null default '{}'::jsonb,
  summary text,                         -- Diagnose / Herausforderungen in drei Sätzen
  author_id uuid references profiles(id),
  updated_at timestamptz default now(),
  visibility visibility not null default 'gl'
);

-- 4) Strategische Optionen (Matrix der Gesamtoptionen bzw. Geschäftsoptionen)
create table strat_options (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references strat_businesses(id) on delete cascade,
  title text not null,
  grundidee text,
  stossrichtungen jsonb default '[]'::jsonb,   -- [{geschaeft, richtung}] – nur auf Gesamtebene
  diversifikation text,
  vorteile text, nachteile text,
  bewertung int,                               -- 1–5
  chosen boolean not null default false,
  sort int not null default 0
);

-- 5) Strategische Ziele (vier Kategorien nach Grünig; BSC-Perspektive für die Implementierung)
create table strat_goals (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references strat_businesses(id) on delete cascade,
  category text not null,               -- marktposition | leistung | gesellschaft | finanzen
  text text not null,
  messgroesse text, ist text, zielwert text, horizont text,
  zwischenziele jsonb default '[]'::jsonb,   -- [{jahr, wert}]
  bsc text,                             -- finanzen | kunden | prozesse | lernen
  stakeholder_relevanz int, unternehmens_relevanz int,   -- Materialität 1–5
  owner_id uuid references profiles(id),
  sort int not null default 0
);

-- 6) Strategische Projekte (Implementierung)
create table strat_projects (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references strat_businesses(id) on delete set null,
  title text not null,
  art text,                             -- aufbau | ausbau | fokussierung | devestition | funktional | organisation
  ziel text, owner_id uuid references profiles(id),
  start_date date, end_date date, budget text,
  status text not null default 'geplant',   -- geplant | laufend | abgeschlossen | gestoppt
  milestone_id uuid references milestones(id) on delete set null,
  sort int not null default 0
);

-- 7) Leitbild und Gesamtstrategie (ein Datensatz)
create table strat_overall (
  id uuid primary key default gen_random_uuid(),
  mission text, vision text, taetigkeitsgebiet text, oberste_ziele text, oberste_werte text,
  analyse_summary text, stossrichtungen text, massnahmen text, zentrale_funktionen text, finanzperspektive text,
  planungsperiode text, status text default 'entwurf',
  updated_at timestamptz default now()
);

alter table strat_steps enable row level security;
alter table strat_businesses enable row level security;
alter table strat_analyses enable row level security;
alter table strat_options enable row level security;
alter table strat_goals enable row level security;
alter table strat_projects enable row level security;
alter table strat_overall enable row level security;

create policy ss_rw on strat_steps for all using (is_member()) with check (is_member());
create policy sb_rw on strat_businesses for all using (is_member()) with check (is_member());
create policy sa_read on strat_analyses for select using (can_see(visibility));
create policy sa_write on strat_analyses for all using (is_member()) with check (is_member());
create policy so_rw on strat_options for all using (is_member()) with check (is_member());
create policy sg_rw on strat_goals for all using (is_member()) with check (is_member());
create policy sp_rw on strat_projects for all using (is_member()) with check (is_member());
create policy sov_rw on strat_overall for all using (is_member()) with check (is_member());

-- ---------------------------------------------------------------- Seed: 23 Unterschritte
insert into strat_steps (nr, step, step_title, title, chapter, level, tools, hint, sort) values
('1.1',1,'Initialisierung','Erarbeitung oder Überarbeitung des Leitbildes','K 6','gesamt','Leitbild-Struktur: Mission & Vision, Tätigkeitsgebiet, oberste Ziele, oberste Werte','Deckt sich mit Meilenstein 20 (normatives Fundament). Werte kommen aus dem Beteiligungsprozess (Wertetarget, zehn Geschichten) – nicht aus der GL allein. Oberste Ziele: Eigenständigkeit, Gewinn/Ausschüttung, Wachstum, Finanzierung aus der Eignerstrategie übernehmen.',1),
('1.2',1,'Initialisierung','Definition der existierenden strategischen Geschäfte','K 7','gesamt','Angebot mit Erfolgsbedeutung · Markt · Ressourcen; Geschäftsfeld vs. Geschäftsbereich','Emmenpark ist Unternehmenstyp 2: drei Geschäftsbereiche (Gastronomie 1881, Events, Catering) mit gemeinsamer Küche, Marke und Standort – also abzustimmen, nicht autonom. Prüfen, ob ein vierter Bereich (z. B. Vermietung/Location) Erfolgsbedeutung hat.',2),
('1.3',1,'Initialisierung','Vorbereitung des Strategieplanungsprojektes','K 8','gesamt','Projektplanung: Ziele, Umfang, Team, Termine, Budget','Projektleitung GL (nicht der VR); VR als Auftraggeber. Zeitraum Klausur April 2027 bis VR-Beschluss Q4 2027; Zwischenstand an der ordentlichen GV. Externe Moderation für zwei Workshops prüfen.',3),
('2.1',2,'Analyse Gesamtebene','Analyse des globalen Umfeldes','K 9','gesamt','PESTEL-Analyse, Szenarioanalyse','Für Gastronomie Solothurn: Arbeitskräftemangel, Lohnentwicklung, Konsumverhalten nach Corona, Homeoffice-Quote (Kantine), Nachhaltigkeitsanforderungen, Regulierung (Hygiene, Allergene, Arbeitszeit). Zwei Szenarien reichen.',4),
('2.2',2,'Analyse Gesamtebene','Portfolioanalyse','K 10','gesamt','BCG-Portfolio (Marktwachstum/rel. Marktanteil), McKinsey-Portfolio (Attraktivität/Stärke)','Drei Bereiche nach Marktattraktivität und Wettbewerbsstärke einordnen; Deckungsbeiträge aus dem Cockpit (Segment-DB) als Grösse der Kreise. Ergibt die Ausgangslage für die Stossrichtungen.',5),
('2.3',2,'Analyse Gesamtebene','Diagnose der strategischen Herausforderungen auf Gesamtebene','K 11','gesamt','SWOT-Matrix, TOWS-Matrix','Die Nachfolge selbst ist die grösste Herausforderung (Personenabhängigkeit). Aus TOWS maximal fünf Herausforderungen formulieren – sie sind die Ausgangslage für die Optionen.',6),
('3.1',3,'Gesamtstrategie','Erarbeitung und Beurteilung von strategischen Optionen für das Unternehmen','K 12','gesamt','Matrix der Gesamtoptionen (Grundidee; je Geschäft halten/ausbauen/fokussieren/devestieren; Diversifikation), differenzierte Ansoff-Matrix','Zwei bis drei klar unterschiedliche Optionen, z. B. «Fokus Kantine & Catering, Events halten» vs. «Events als Wachstumsmotor» vs. «Standortkonzept Emmenpark als Erlebnisort». Beurteilung auch gegen die Nachfolgefähigkeit: Welche Option kann eine GL ohne den Inhaber tragen?',7),
('3.2',3,'Gesamtstrategie','Definition der strategischen Unternehmensziele','K 13','gesamt','Vier Zielkategorien (Marktposition, leistungswirtschaftlich, gesellschaftsbezogen, finanziell), Zielportfolio, Materialitätsanalyse','Finanzziele aus der Eignerstrategie (EK-Quote, Liquiditätsreserve, Dividendenformel). Jahres-Zwischenziele bis 2030 definieren – sie speisen die Zieltreppe und das Finanz-Cockpit.',8),
('3.3',3,'Gesamtstrategie','Formulierung der Gesamtstrategie','K 14','gesamt','Struktur: Analyse-Summary, Stossrichtungen, Ziele, grobe Massnahmen, Vorgaben je Geschäft, Vorgaben zentrale Funktionen, Finanzperspektive','Maximal acht Seiten. Beschluss durch den VR (Oberleitung, OR 716a); Antrag durch die GL. Vor dem Beschluss: Abgleich mit Eignerstrategie.',9),
('3.4',3,'Gesamtstrategie','Erarbeitung der Projektpläne zur Implementierung der Gesamtstrategie','K 15','gesamt','Projektplanungstechniken, Investitionsrechnung','Strategische Projekte werden als Meilensteine in den Meilensteinplan übernommen – ein Plan, nicht zwei.',10),
('4.1',4,'Analyse Geschäft','Identifikation der branchenspezifischen Erfolgsfaktoren','K 16','geschaeft','Erfolgsfaktoren: generell vs. branchenspezifisch, beeinflussbar vs. nicht, Marktposition vs. Ressourcen','Je Bereich 5–7 Erfolgsfaktoren (z. B. Kantine: Preis-Leistung, Frequenz am Standort, Geschwindigkeit; Events: Location, Verkauf, Projektleitung; Catering: Logistik, Flexibilität, Referenzen). Mit den Bereichsleitungen erarbeiten – das ist ihr Fachwissen.',11),
('4.2',4,'Analyse Geschäft','Analyse des Branchenumfeldes','K 17','geschaeft','PESTEL je Branche','Nur dort, wo das Branchenumfeld vom globalen Umfeld (2.1) abweicht – z. B. Firmenkunden-Catering vs. Privat-Events.',12),
('4.3',4,'Analyse Geschäft','Analyse der Branche','K 18','geschaeft','Fünf-Kräfte-Modell (Porter), strategische Gruppen','Rivalität, neue Anbieter, Substitute (Lieferdienste, Betriebskantinen-Ketten), Lieferanten, Kundenmacht je Bereich einschätzen (1–5). Strategische Gruppen: Wer sind unsere direkten Vergleichsbetriebe in Solothurn/Region?',13),
('4.4',4,'Analyse Geschäft','Analyse des Marktes','K 19','geschaeft','Marktsystem-Modell, Branchensegmentanalyse','Segmente nach Kundengruppen (Firmen, Privat, öffentliche Hand) und Anlasstypen. Welche Segmente bearbeiten wir, welche bewusst nicht?',14),
('4.5',4,'Analyse Geschäft','Analyse der Wettbewerbsposition und des Geschäftsmodells','K 20','geschaeft','Generische Geschäftsstrategien (Preis/Differenzierung × Gesamt-/Teilmarkt), Geschäftsmodell, Stärken-Schwächen-Analyse gegen Erfolgsfaktoren','Stärken/Schwächen relativ zum stärksten Wettbewerber je Erfolgsfaktor bewerten – nicht absolut. Heutige generische Strategie benennen (vermutlich teilmarktbezogene Differenzierung).',15),
('4.6',4,'Analyse Geschäft','Diagnose der strategischen Herausforderungen des Geschäfts','K 21','geschaeft','Zusammenführung der Analysen 4.1–4.5','Drei Herausforderungen pro Bereich, in einem Satz. Diese gehen in die Geschäftsoptionen (5.1).',16),
('5.1',5,'Geschäftsstrategie','Erarbeitung und Beurteilung von strategischen Optionen für das Geschäft','K 22','geschaeft','Blue-Ocean-Ansatz (Eliminieren, Reduzieren, Steigern, Schaffen), Optionenbewertung','Pro Bereich zwei Optionen; mindestens eine davon «anders statt besser» (Blue Ocean). Beurteilung gegen Erfolgsfaktoren, Ressourcen und Nachfolgefähigkeit.',17),
('5.2',5,'Geschäftsstrategie','Definition der strategischen Geschäftsziele','K 23','geschaeft','Vier Zielkategorien je Geschäft, abgestimmt mit Gesamtzielen','Marktpositionsziele (Umsatz, Anteil, Auslastung), Leistungsziele (Qualität, Prozesse), Gesellschaft (Regionalität, Nachhaltigkeit), Finanzen (Segment-DB). Owner ist die Bereichsleitung.',18),
('5.3',5,'Geschäftsstrategie','Formulierung der Geschäftsstrategie','K 24','geschaeft','Struktur: Analyse-Summary, Marktpositionierung & Geschäftsmodell, Ziele, Massnahmen, Vorgaben Funktionen, Finanzperspektive','Zwei bis drei Seiten pro Bereich, verfasst von der Bereichsleitung – das ist Teil der Rollenwahl und der Delegation.',19),
('5.4',5,'Geschäftsstrategie','Erarbeitung der Projektpläne zur Implementierung der Geschäftsstrategie','K 25','geschaeft','Projektplanung, Investitionsrechnung','Projekte in den Meilensteinplan; Budget im Finanz-Cockpit abbilden.',20),
('6.1',6,'Finalisierung','Erarbeitung der funktionalen Strategien','K 26','gesamt','Funktionale Strategien: Marketing, Personal, Finanzen, Küche/Produktion, IT','Für Emmenpark zentral: Personalstrategie (Rekrutierung, Rollenwahl, VSOP) und Küche/Produktion (gemeinsame Ressource aller drei Bereiche).',21),
('6.2',6,'Finalisierung','Abschliessende Beurteilung aller strategischen Vorgaben','K 27','gesamt','Konsistenzprüfung: Gesamtstrategie ↔ Geschäftsstrategien ↔ funktionale Strategien ↔ Finanzen','Prüffragen: Tragbar ohne Inhaber? Finanzierbar bei EK-Quote/Liquiditätsreserve der Eignerstrategie? Konsistent mit dem Leitbild? VR-Beschluss.',22),
('6.3',6,'Finalisierung','Vorbereitung der Strategieimplementierung','K 28','gesamt','Balanced Scorecard (Finanzen, Kunden, Prozesse, Lernen & Entwicklung)','Die BSC-Kennzahlen gehen ins Finanz-Cockpit und in den Review & Erfolgscheck; Strategie-Review einmal jährlich an der Klausur.',23);

-- Seed: drei Geschäftsbereiche
insert into strat_businesses (name, art, angebot, markt, ressourcen, stossrichtung, sort) values
('Gastronomie 1881 Kantine','geschaeftsbereich','Mittagsverpflegung und Gastronomie am Standort Emmenpark','Mitarbeitende der ansässigen Firmen, Quartier, Laufkundschaft Solothurn/Zuchwil','Küche, Standort, Team Kantine','halten',1),
('Events','geschaeftsbereich','Firmen- und Privatanlässe, Location, Durchführung','Firmenkunden Region Solothurn, Privatkunden, Vereine','Locations, Event-Leitungen, Küche, Verkauf','ausbauen',2),
('Catering','geschaeftsbereich','Catering ausser Haus, Apéros, Lieferung','Firmen und Institutionen Region, öffentliche Hand','Küche, Logistik, Catering-Leitung','ausbauen',3);

-- Seed: Leitbild-Rohling
insert into strat_overall (planungsperiode, status, oberste_ziele)
values ('2027–2030', 'entwurf', 'Aus der Eignerstrategie: Eigenständigkeit erhalten, nachfolgefähig werden; Gewinn und Ausschüttung gemäss Dividendenformel; EK-Quote und Liquiditätsreserve gemäss Teil A; organisches Wachstum vor Zukäufen.');

-- Meilensteine: Strategiearbeit im Plan verankern
with p as (select id from phases where nr = 4), o as (select id from profiles where email = 'markus.balsiger@emmenpark.ch')
insert into milestones (phase_id, nr, title, description, dimension, owner_id, owner_label, due_date, status, visibility, source, sort)
values ((select id from p), '20a', 'Strategieplanungsprojekt starten (Grünig-Prozess, Schritte 1–2)', 'Leitbild aus MS 20 übernehmen, drei Geschäftsbereiche definieren, Projektplan; Umfeld- und Portfolioanalyse bis Sommer', 'fundament', (select id from o), 'CEO, GL, Sponsor SM', '2027-07-31', 'geplant', 'vr', 'Strategiemodul', 2001),
       ((select id from p), '20b', 'Gesamtstrategie 2027–2030 und Geschäftsstrategien vom VR beschlossen', 'Schritte 3–6; Antrag GL, Beschluss VR (Oberleitung); Projekte in den Meilensteinplan', 'fundament', (select id from o), 'GL (Antrag), VR (Beschluss)', '2027-12-15', 'geplant', 'vr', 'Strategiemodul', 2002);
