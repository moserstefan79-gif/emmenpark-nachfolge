# Nachfolgeplattform Emmenpark AG – «Nach mir das Wir!»

Begleitet den Nachfolgeprozess der Emmenpark AG entlang der vier Hebel aus «Nachfolgefähig werden»
(Fundament · Verwaltungsrat · Organisation & Team · Person & Rolle) mit den Instrumenten des Buchs.

## Bereiche

| Bereich | Inhalt | Zugriff |
|---|---|---|
| Cockpit | Reifegrad je Hebel, nächste Meilensteine (bis wann · wer · was), Sitzungen, eigene Aufgaben | alle |
| Meilensteinplan | Zeitachse (Phasen als Bänder, Meilensteine als Marker) und Liste; Filter nach Phase/Hebel/Status | alle (Sichtbarkeit pro Meilenstein) |
| Mein Bereich | eigene Meilensteine, Pendenzen aus Sitzungen, persönliche Zieltreppe, persönlicher Canvas | jedes Mitglied |
| VR · Sitzungen & Protokolle | Jahresagenda, Traktanden, Beschlüsse, Pendenzen (Beschlusskontrolle), Protokollablage | VR |
| VR · Dokumentenablage | Reglemente, Eignerstrategie, Pflichtenhefte, Finanzen, VSOP | VR (Sichtbarkeit «GL» gibt frei) |
| VR · Finanz-Cockpit | Nettoerlös, EBITA/EBIT, Gewinn, Personalkosten, Segment-DB, Delegationsquote, AKV-Abdeckung | VR |
| VR · Risiken | Frühindikatoren, Gegenmassnahmen, Verantwortliche | VR |
| Instrumente | Zieltreppe · Team-Canvas · Nachfolgefähigkeits-Canvas · Review & Erfolgscheck · Retrospektiven · 12-Monats-Weg | alle (Sichtbarkeit) |
| GL | Mitglieder & AKV, Stellvertretungsmatrix, Rollenwahl (Opting-in), Delegationsmandate, GL-Dokumente | GL + VR |
| VSOP | Parameter, Szenarien (Low/Base/High), Teilnehmende, Vesting, Ereignisregister | VR (Teilnehmende sehen nur sich) |
| Pulsbefragung | Fragenkatalog (VR + GL bearbeiten gemeinsam), Läufe per anonymem Link ohne Login (`/puls/<token>`), Auswertung nur aggregiert und erst ab Schwellenwert (Standard 5), Trend zum Vorlauf, Freitexte gemischt | Katalog: alle Mitglieder · Läufe starten: VR · Antworten: jede Person mit Link |
| Administration | Mitglieder, Rollen, E-Mail-Adressen | Admin |

Rollen: `admin` (alles) · `eigentuemer` / `vr` (VR-Bereich, VSOP-Beschlüsse, Dokumente «nur VR») · `gl` (GL-Bereich, freigegebene Dokumente, eigene AKV).
Die Rolle wird beim ersten Login über die hinterlegte E-Mail-Adresse zugewiesen (Trigger auf `auth.users`).

### Pulsbefragung – Datenschutz by design

Antworten (`puls_responses`) tragen keinen Personenbezug (kein Profil, keine E-Mail, keine IP). Die Tabelle hat keine Lese-Policy – auch der VR kann Rohantworten nicht lesen; `puls_results()` liefert ausschliesslich Mittelwerte, Verteilungen und zufällig gemischte Freitexte, und erst ab `min_responses`. Das öffentliche Formular nutzt nur `puls_get()`/`puls_submit()` mit dem Token des Laufs. Startkatalog: Items in Anlehnung an Edmondson (1999)/PsySafety-Check, WHO-5 und eigene Fragen – an der Klausur April 2027 mit der GL validieren.

### Strategie (nach Grünig/Kühn, «Strategieplanungsprozess»)
- **Strategieprozess**: 6 Schritte, 23 Unterschritte mit empfohlenen Tools und Emmenpark-Hinweisen; Status, Verantwortung, Resultat je Unterschritt.
- **Leitbild & Gesamtstrategie**: Leitbild (Mission, Vision, Tätigkeitsgebiet, oberste Ziele/Werte), Matrix der Gesamtoptionen (Grundidee, Stossrichtung je Geschäft, Vor-/Nachteile), Gesamtstrategie in der Struktur nach Kap. 14.
- **Strategische Geschäfte**: Geschäftsbereiche (Gastronomie 1881, Events, Catering) mit Portfolio (Attraktivität × Stärke), generischer Strategie, Geschäftsstrategie (Kap. 24) und Analysen je Geschäft.
- **Analysen, Ziele & Projekte**: strukturierte Analysen (PESTEL, Szenarien, SWOT/TOWS, Erfolgsfaktoren, Fünf Kräfte, strategische Gruppen, Marktsegmente, Blue Ocean, Materialität), Ziele in vier Kategorien mit BSC-Perspektive und Zwischenzielen, Projekte mit Meilenstein-Verknüpfung.

### Kultur (nach Edmondson und Permantier)
- Gesprächsregeln für Sicherheit im Team-Canvas, Spickzettel in Retros/Reviews, Selbsteinschätzung für Führende (`src/lib/sicherheit.js`).
- Puls-Katalog «Unternehmer-Check» (6 Aspekte, Skala 1–10, Folgefrage); Empowerment-Check (Kompetenz, Einfluss, Bedeutsamkeit, Selbstbestimmung) im Delegationsmandat.

### Werkstatt (Workshop-Bausteine)
- Wertetarget (drei Top-Werte im Kreis der sechs Bedürfnisfelder, Heatmap), Punkte verteilen (Dot-Voting), Geschichten sammeln – anonym per Link `/w/<token>` ohne Login, Aggregation nur über `ws_results()` (Mitglieder), keine Einzelbeiträge lesbar.
- Workshop-Modus `/workshop/<id>`: Vollbild für den Beamer mit QR-Code (`qrcode`), Live-Resultat alle 5 s, Resultat ausblendbar.
- Seed: drei vorbereitete Sessions für den Werteprozess (Wertetarget, zehn Geschichten, Handlungsfelder).

## Technik

- Supabase-Projekt `emmenpark-nachfolge` (Region Zürich, eu-central-2): Postgres, Auth, Storage-Bucket `dokumente`
- React 19 + Vite, Tailwind 3, react-router, @supabase/supabase-js
- Row Level Security auf allen Tabellen; Storage-Pfade `vr/…`, `gl/…`, `alle/…` steuern die Sichtbarkeit
- Migrationen in `supabase/migrations/` (Schema + Seed aus Eignerstrategie, Fahrplan, Pflichtenheften, AKV, Vorgehensplan, ER 2025)

## Lokal starten

```bash
npm install
cp .env.example .env        # URL + Publishable Key sind bereits eingetragen
npm run dev
```

## Deployment (Netlify, wie Weinclub-Plattform)

1. Leeres GitHub-Repo `emmenpark-nachfolge` anlegen, dann im Projektordner:
   `git remote add origin git@github.com:moserstefan79-gif/emmenpark-nachfolge.git && git push -u origin main`
2. Netlify → «Add new site» → Repo wählen. Build: `npm run build`, Publish: `dist` (steht in `netlify.toml`).
3. Netlify → Site configuration → Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (Werte aus `.env.example`).
4. Supabase → Authentication → URL Configuration: Site URL und Redirect URL auf die Netlify-Domain setzen (für Login-Links).

## Mitglieder einladen

1. Administration → Mitglieder: E-Mail-Adresse prüfen.
2. In der Zeile des Mitglieds «Login + Mail erstellen»: Die Edge Function `create-login` (nur für Admins, nutzt den Service-Schlüssel serverseitig) legt das Konto mit Startpasswort an; die App zeigt das Passwort einmalig und öffnet die fertige Einladung im Mailprogramm.
3. «Passwort zurücksetzen» setzt ein neues Startpasswort, falls jemand seines vergessen hat. Mitglieder ändern ihr Passwort in der App (Seitenleiste → «Passwort ändern»).
4. Empfehlung: In Supabase unter Authentication → Sign In / Providers → Email «Allow new users to sign up» deaktivieren.

Edge Function deployen (bei Änderungen): `supabase functions deploy create-login` – Quelle in `supabase/functions/create-login/`.

## Sichtprüfung ohne Netz

`npx vite build -c vite.mock.config.js && npx vite preview -c vite.mock.config.js` startet die App mit einem In-Memory-Mock (`mock/`) und einem Daten-Snapshot – nur für Layout-Tests.
