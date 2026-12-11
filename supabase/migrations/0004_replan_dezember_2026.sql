-- Umplanung Dezember 2026: Kick-off Mitte Januar 2027, Setup Q1, Start-VR zu zweit, gestaffelter Ausbau

-- Phasen
update phases set subtitle='Q3–Q4 2026 · Eignerstrategie, Mandatsgespräche, Statuten (Bandbreite 1–5)', end_date='2027-01-31' where nr=1;
update phases set subtitle='Q4 2026 – Feb 2027 · Pflichtenhefte, CEO-Mandat, AKV, VSOP, Cockpit, GV-Einladung', end_date='2027-02-28' where nr=2;
update phases set title='Kick-off, Wahl, Konstituierung', subtitle='Jan–Apr 2027 · Kick-off 15.1., a.o. GV Februar, Konstituierung März, Klausur Ende April', start_date='2027-01-01', end_date='2027-04-30' where nr=3;
update phases set title='Aufbaujahr 2027 – Ausbau VR & Delegation', subtitle='Mai–Dez 2027 · Zuwahlen Mitte/Herbst, Governance einspielen, Delegation, Rollenwahl', start_date='2027-05-01' where nr=4;

-- Meilensteine Phase 1/2: Termine
update milestones set due_date='2026-12-31' where nr='1';
update milestones set due_date='2026-12-31', description='Erwartungen, Ressort, Zeitbudget, Honorar, Interessenbindungen; Vereinbarung des gestaffelten Eintritts (Mitte bzw. Herbst 2027) und der Gastrolle bis zur Wahl' where nr='2';
update milestones set due_date='2027-01-15', description='inkl. Zeitpunkt der Zuwahl und Vertraulichkeitserklärung für die Gastphase' where nr='3';
update milestones set due_date='2027-01-31', description='Anzahl VR als Bandbreite 1–5, Vinkulierung, Zeichnung, Delegation Sitzungsleitung' where nr='4';
update milestones set due_date='2027-01-31', description='Trennung VR/GL, Kompetenzordnung, Ausstandsregeln, Delegation Sitzungsleitung/Traktandierung an S. Moser, Stichentscheid-Regel, Zirkularbeschlüsse, Sonderregeln Zweierphase (Einstimmigkeit, Aussetzung Stichentscheid)' where nr='5';
update milestones set due_date='2027-01-31' where nr='6';
update milestones set due_date='2027-02-28' where nr='7';
update milestones set due_date='2027-03-31', description='Ziel 100 % Abdeckung bis zur Kick-off-Klausur im April 2027' where nr='8';
update milestones set due_date='2027-02-28' where nr='9';
update milestones set due_date='2027-02-28', description='Einschluss der Zuwahlen vorsehen' where nr='10';
update milestones set due_date='2027-03-31' where nr='11';
update milestones set due_date='2027-01-27', title='Einladung und Traktanden der a.o. GV vom Februar 2027 vorbereiten', description='Wahl Stefan Moser (Mitglied) und Markus Balsiger (VRP), Statutenänderung VR-Bandbreite 1–5' where nr='12';

-- Phase 3
with p as (select id from phases where nr=3), o as (select id from profiles where email='moser.stefan79@gmail.com')
insert into milestones (phase_id, nr, title, description, dimension, owner_id, owner_label, due_date, status, visibility, source, sort)
values ((select id from p),'12a','Kick-off Verwaltungsrat (Start-VR zu zweit; designierte Mitglieder als Gäste)','Eignerstrategie, Ressorts, Staffelung des Ausbaus, Fahrplan, Beschlussprotokoll','verwaltungsrat',(select id from o),'Stefan Moser (Leitung), VRP','2027-01-15','geplant','vr','Fahrplan D.3 Nr. 12a',12);
update milestones set due_date='2027-02-17', title='a.o. Generalversammlung: Wahl Stefan Moser (Mitglied) und Markus Balsiger (VRP); Statutenrevision', description='Harter Meilenstein · Statuten: VR 1–5 Mitglieder' where nr='13';
update milestones set due_date='2027-03-10' where nr='14';
update milestones set due_date='2027-03-17', description='Organisationsreglement inkl. Zweierphase-Regeln in Kraft setzen, Ressorts bestätigen, Jahresagenda 2027 und Zuwahl-Termine beschliessen' where nr='15';
update milestones set due_date='2027-04-15' where nr='16';
update milestones set due_date='2027-05-31', owner_label='CEO/GL; ab Zuwahl Ressort Marke', owner_id=(select id from profiles where email='markus.balsiger@emmenpark.ch') where nr='17';
update milestones set due_date='2027-04-15' where nr='18';
update milestones set due_date='2027-04-30', title='Kick-off-Klausur VR/GL (designierte VR als Gäste)' where nr='19';

-- Phase 4: Zuwahlen + Onboarding, Termine
with p as (select id from phases where nr=4), m as (select id from profiles where email='markus.balsiger@emmenpark.ch'), s as (select id from profiles where email='moser.stefan79@gmail.com')
insert into milestones (phase_id, nr, title, description, dimension, owner_id, owner_label, due_date, status, visibility, source, sort) values
((select id from p),'19a','Ordentliche GV 2027: Zuwahl des ersten weiteren VR-Mitglieds','Reihenfolge Burkhalter/Aeberhard offen; Vorschlag zuerst Ressort Marke & Kommunikation','verwaltungsrat',(select id from m),'EI (GV), Stefan Moser','2027-06-30','geplant','vr','Fahrplan D.4',19),
((select id from p),'19b','Onboarding zugewähltes Mitglied: Pflichtenheft, Ressortübergabe, D&O-Einschluss, Plattform-Zugang',null,'verwaltungsrat',(select id from s),null,'2027-07-31','geplant','vr','Fahrplan D.4',20),
((select id from p),'19c','A.o. GV Herbst 2027: Zuwahl des zweiten VR-Mitglieds – VR vollständig, Zweierphase endet','Stichentscheid-Regel tritt in Kraft','verwaltungsrat',(select id from m),'EI (GV), Stefan Moser','2027-10-20','geplant','vr','Fahrplan D.4',21),
((select id from p),'19d','Onboarding zweites Mitglied; Ressorts Marke und Standort vollständig besetzt',null,'verwaltungsrat',(select id from s),null,'2027-11-15','geplant','vr','Fahrplan D.4',22);
update milestones set sort=23 where nr='20';
update milestones set due_date='2027-07-31', sort=24 where nr='21';
update milestones set due_date='2027-10-31', sort=25 where nr='22';
update milestones set description='durch das nicht-exekutive Mitglied (Zweierphase: allein, mit externer Begleitung)', sort=26 where nr='23';
update milestones set sort=27 where nr='24';
update milestones set description='mit vollständigem VR (vier Mitglieder)', sort=28 where nr='25';
update milestones set due_date='2028-03-31', description='inkl. Bewertung der Zweierphase und der Gewaltenteilung (Präsidium/CEO/Eigentum in einer Person)', sort=29 where nr='26';

-- Sitzungen
update meetings set date='2027-01-15', notes='Start-VR Markus Balsiger + Stefan Moser; Tom Burkhalter und Wolfgang Aeberhard als designierte Mitglieder eingeladen (Gäste) · ca. 2 Stunden · vertraulich' where title='Kick-off Verwaltungsrat 2027';
update meetings set date='2027-02-17', title='a.o. Generalversammlung – Wahl Start-VR (Balsiger VRP, Moser) und Statutenrevision' where title='a.o. Generalversammlung – Wahl VR und VRP';
update meetings set date='2027-03-17', notes='Organisationsreglement inkl. Zweierphase-Regeln in Kraft, Ressorts, Jahresagenda 2027, Zuwahl-Termine' where title='Konstituierende VR-Sitzung';
update meetings set date='2027-04-30', notes='Eignerstrategie vorstellen, Strategiearbeit starten, Roadmap bestätigen; designierte VR-Mitglieder als Gäste' where title='Kick-off-Klausur VR/GL';
with o as (select id from profiles where email='markus.balsiger@emmenpark.ch')
insert into meetings (kind, title, date, time_from, location, chair_id, status, notes) values
('gv','Ordentliche GV 2027 – Zuwahl erstes weiteres VR-Mitglied','2027-06-30',null,'Emmenpark',(select id from o),'geplant','Jahresrechnung 2026; Zuwahl (Burkhalter oder Aeberhard)'),
('gv','a.o. GV Herbst 2027 – Zuwahl zweites VR-Mitglied','2027-10-20',null,'Emmenpark',(select id from o),'geplant','VR vollständig (vier Mitglieder); Zweierphase endet');
update agenda_items set title='VR-Ressorts, Mandate, Erwartungen & gestaffelter Ausbau – Diskussion' where title='VR-Ressorts, Mandate & Erwartungen – Diskussion';
update agenda_items set title='Fahrplan: Setup Q1 2027, Ausbau bis Herbst 2027' where title='Fahrplan bis Frühling 2027';

-- Profile: Status der designierten Mitglieder
update profiles set funktion='Mitglied (designiert · Zuwahl Mitte/Herbst 2027)' where email in ('tom.burkhalter@emmenpark.ch','wolfgang.aeberhard@emmenpark.ch');

-- Zieltreppe Stufe 1 + Etappen
update zieltreppe_stufen set zustand='Der Start-VR (Balsiger, Moser) ist gewählt, konstituiert und arbeitsfähig; Organisationsreglement und Pflichtenhefte sind in Kraft; die Zuwahl-Termine stehen.', target_date='2027-04-30' where nr=1;
update zieltreppe_etappen set quarter='2027-Q1' where title='Organisationsreglement inkl. Delegation Sitzungsleitung entwerfen';
update zieltreppe_etappen set title='a.o. GV Februar 2027 terminieren und Einladung versenden', quarter='2027-Q1' where title='a.o. GV terminieren und Einladung versenden';
with s as (select id from zieltreppe_stufen where nr=1), o as (select id from profiles where email='moser.stefan79@gmail.com')
insert into zieltreppe_etappen (stufe_id, title, quarter, owner_id, status) values
((select id from s),'Kick-off VR Mitte Januar: Staffelung des Ausbaus vereinbaren','2027-Q1',(select id from o),'geplant'),
((select id from s),'Zuwahl 1 an der ordentlichen GV (Mitte 2027) vorbereiten','2027-Q2',(select id from o),'geplant');

-- Team-Canvas VR
update team_canvas set version_date='2027-03-17',
  rollen='Start-VR: Markus Balsiger – VRP, CEO, Inhaber (Präsidium, operative Sicht, Gastro-Innovation) · Stefan Moser – Sitzungsleitung & Traktandierung, Finanzen & Audit, Sponsor Nachfolgeprozess. Zuwahl 2027 (Gäste bis dahin): Tom Burkhalter – Marke, Kommunikation & Employer Branding · Wolfgang Aeberhard – Standort- & Konzeptentwicklung, Gast-Perspektive',
  spielregeln='Unterlagen 7 Tage vor der Sitzung · Zweierphase: Beschlüsse einstimmig, Stichentscheid ausgesetzt, bei Uneinigkeit Vertagung mit externer Zweitmeinung · Kontaktordnung VR–GL: Einzelkontakte transparent, keine operativen Vorgaben · Ausstand bei Interessenkonflikten, im Protokoll vermerkt · Hüte explizit benennen (CEO / VRP / Eigentümer) · Business-Judgement-Rule',
  risiken='Zweierphase bis Herbst 2027: Aufsicht bei einer einzigen nicht-exekutiven Person · Präsidium, CEO und Eigentum in einer Person · Personenabhängigkeit vom Inhaber · Gastronomie-Fachkompetenz nur über den CEO · Interessenbindungen Augenweide / wa Architektur'
where team='VR';

-- Canvas-Feld VR
update nf_canvas_fields set bewegung='Start-VR ab März 2027 (Balsiger, Moser): Organisationsreglement mit Zweierphase-Regeln, Pflichtenhefte, Sitzungsleitung delegiert; gestaffelte Zuwahl von Burkhalter und Aeberhard bis Herbst 2027' where dimension='verwaltungsrat';

-- Risiko
with o as (select id from profiles where email='moser.stefan79@gmail.com')
insert into risks (title, early_indicators, countermeasures, owner_id, level, dimension) values
('Zweierphase: Aufsicht und Sitzungsleitung bei einer einzigen nicht-exekutiven Person','Ausfall oder Überlastung von SM; Entscheide ohne echte Gegenstimme; Zuwahl-Termine rutschen','Verbindliche Zuwahl-Termine (GV Mitte 2027, a.o. GV Herbst 2027), Gastrolle der designierten Mitglieder, externe Zweitmeinung bei Uneinigkeit und bei der CEO-Beurteilung',(select id from o),'hoch','verwaltungsrat');

select (select count(*) from milestones) as ms, (select count(*) from meetings) as mt, (select count(*) from risks) as rk;
