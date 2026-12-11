import { useState } from 'react'
import { useAuth } from '../lib/auth'
import { useTable, fmtDate, VISIBILITY } from '../lib/db'
import { PageHeader, Card, Modal, EntityForm, Empty, JsonList, Stat } from '../components/ui'

/**
 * Strategiemodul nach Grünig/Kühn, «Strategieplanungsprozess» (Haupt 2018):
 * sechs Schritte, 23 Unterschritte, Gesamt- und Geschäftsebene, Toolbox.
 */

const STEPS = { 1: 'Initialisierung', 2: 'Analyse Gesamtebene', 3: 'Gesamtstrategie', 4: 'Analyse Geschäft', 5: 'Geschäftsstrategie', 6: 'Finalisierung' }
const STEP_STATUS = { offen: ['offen', 'bg-sand'], in_arbeit: ['in Arbeit', 'bg-gold/30'], erledigt: ['erledigt', 'bg-forest text-white'], uebersprungen: ['übersprungen', 'bg-sand opacity-60'] }
const RICHTUNG = { halten: 'halten', ausbauen: 'ausbauen', fokussieren: 'fokussieren', devestieren: 'devestieren', neu: 'neu aufbauen' }
const GENERISCH = { gesamtmarkt_preis: 'Gesamtmarkt · Preis', gesamtmarkt_differenzierung: 'Gesamtmarkt · Differenzierung', teilmarkt_preis: 'Teilmarkt · Preis', teilmarkt_differenzierung: 'Teilmarkt · Differenzierung' }
const ZIEL_CAT = { marktposition: 'Marktposition', leistung: 'Leistungswirtschaftlich', gesellschaft: 'Gesellschaftsbezogen', finanzen: 'Finanzen' }
const BSC = { finanzen: 'Finanzen', kunden: 'Kunden', prozesse: 'Prozesse', lernen: 'Lernen & Entwicklung' }
const PROJ_ART = { aufbau: 'Aufbau', ausbau: 'Ausbau', fokussierung: 'Fokussierung', devestition: 'Devestition', funktional: 'funktionale Strategie', organisation: 'Organisation' }

/** Analyse-Typen mit strukturiertem Inhalt (Listen pro Feld) */
const KINDS = {
  pestel: { label: 'PESTEL', level: 'beide', fields: ['Politisch', 'Wirtschaftlich', 'Sozial', 'Technologisch', 'Ökologisch', 'Rechtlich'], cols: [{ key: 'text', label: 'Entwicklung', w: '3fr' }, { key: 'wirkung', label: 'Wirkung auf uns (+/−)', w: '1fr' }] },
  szenario: { label: 'Szenarien', level: 'gesamt', fields: ['Szenario A', 'Szenario B'], cols: [{ key: 'text', label: 'Annahme / Entwicklung', w: '3fr' }, { key: 'wirkung', label: 'Konsequenz', w: '2fr' }] },
  swot: { label: 'SWOT', level: 'beide', fields: ['Stärken', 'Schwächen', 'Chancen', 'Gefahren'], cols: [{ key: 'text', label: 'Punkt', w: '3fr' }, { key: 'gewicht', label: 'Gewicht 1–3', w: '1fr' }] },
  tows: { label: 'TOWS', level: 'beide', fields: ['SO – Stärken nutzen, Chancen ergreifen', 'ST – Stärken nutzen, Gefahren abwehren', 'WO – Schwächen abbauen, Chancen nutzen', 'WT – Schwächen abbauen, Gefahren meiden'], cols: [{ key: 'text', label: 'Stossrichtung', w: '3fr' }] },
  erfolgsfaktoren: { label: 'Erfolgsfaktoren', level: 'geschaeft', fields: ['Erfolgsfaktoren Marktposition', 'Erfolgsfaktoren Ressourcen', 'Nicht beeinflussbare Faktoren'], cols: [{ key: 'text', label: 'Faktor', w: '3fr' }, { key: 'wir', label: 'Wir (1–5)', w: '1fr' }, { key: 'wettbewerber', label: 'Stärkster Wettbewerber (1–5)', w: '1fr' }] },
  five_forces: { label: 'Fünf Kräfte', level: 'geschaeft', fields: ['Rivalität in der Branche', 'Neue Anbieter', 'Substitute', 'Macht der Lieferanten', 'Macht der Kunden'], cols: [{ key: 'text', label: 'Einschätzung', w: '3fr' }, { key: 'staerke', label: 'Stärke 1–5', w: '1fr' }] },
  strategische_gruppen: { label: 'Strategische Gruppen', level: 'geschaeft', fields: ['Direkte Vergleichsbetriebe', 'Andere Gruppen im Markt'], cols: [{ key: 'text', label: 'Betrieb / Gruppe', w: '2fr' }, { key: 'merkmal', label: 'Positionierung', w: '2fr' }] },
  markt: { label: 'Marktsegmente', level: 'geschaeft', fields: ['Bearbeitete Segmente', 'Bewusst nicht bearbeitete Segmente'], cols: [{ key: 'text', label: 'Segment (Kundengruppe × Anlass)', w: '2fr' }, { key: 'volumen', label: 'Volumen / Potenzial', w: '1fr' }, { key: 'position', label: 'Unsere Position', w: '1fr' }] },
  blue_ocean: { label: 'Blue Ocean (ERSK)', level: 'geschaeft', fields: ['Eliminieren', 'Reduzieren', 'Steigern', 'Schaffen'], cols: [{ key: 'text', label: 'Faktor', w: '3fr' }] },
  materialitaet: { label: 'Materialität', level: 'gesamt', fields: ['Wirtschaftliche Themen', 'Ökologische Themen', 'Soziale Themen'], cols: [{ key: 'text', label: 'Thema', w: '3fr' }, { key: 'stakeholder', label: 'Stakeholder 1–5', w: '1fr' }, { key: 'unternehmen', label: 'Unternehmen 1–5', w: '1fr' }] },
}

/** Seite 1: Prozess – die 23 Unterschritte als Arbeitsplan */
export function StrategieProzess() {
  const st = useTable('strat_steps', { order: { column: 'sort' } })
  const { profiles } = useAuth()
  const [edit, setEdit] = useState(null)
  const name = (id) => profiles.find((p) => p.id === id)?.full_name
  const fields = [
    { name: 'status', label: 'Status', type: 'select', half: true, options: Object.fromEntries(Object.entries(STEP_STATUS).map(([k, v]) => [k, v[0]])) },
    { name: 'owner_id', label: 'Verantwortlich', type: 'profile', half: true },
    { name: 'due_date', label: 'Bis', type: 'date', half: true },
    { name: 'result', label: 'Resultat / Verweis (in drei Sätzen)', type: 'textarea', rows: 4 },
    { name: 'hint', label: 'Übertragung auf Emmenpark', type: 'textarea', rows: 3 },
  ]
  const done = st.rows.filter((s) => s.status === 'erledigt').length
  return (
    <div>
      <PageHeader eyebrow="Strategie · Prozess" title="Strategieplanungsprozess"
        intro="Sechs Schritte, 23 Unterschritte nach Grünig/Kühn. Gesamtebene (Schritte 2–3) und Geschäftsebene (Schritte 4–5) laufen parallel und werden aufeinander abgestimmt; Schlaufen sind normal – bis zum Abschluss ist alles provisorisch. Die GL erarbeitet, der VR beschliesst." />
      <div className="mb-4 grid grid-cols-3 gap-3">
        <Stat label="Unterschritte" value={`${done} / ${st.rows.length}`} sub="erledigt" />
        <Stat label="In Arbeit" value={st.rows.filter((s) => s.status === 'in_arbeit').length} />
        <Stat label="Nächster offener Schritt" value={st.rows.find((s) => s.status === 'offen')?.nr ?? '–'} sub={st.rows.find((s) => s.status === 'offen')?.title} />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {Object.entries(STEPS).map(([n, title]) => (
          <Card key={n} eyebrow={`Schritt ${n} · ${n <= 3 || n == 6 ? 'Gesamtebene' : 'Geschäftsebene'}`} title={title} className={n == 1 || n == 6 ? 'lg:col-span-2' : ''}>
            {st.rows.filter((s) => s.step == n).map((s) => (
              <button key={s.id} onClick={() => setEdit(s)} className="block w-full border-b border-sand/70 py-2 text-left text-sm hover:bg-cream">
                <div className="flex items-start justify-between gap-2">
                  <div><span className="font-semibold text-goldSoft">{s.nr}</span> <span className="font-semibold">{s.title}</span> <span className="text-xs text-inkSoft">{s.chapter}</span></div>
                  <span className={`chip whitespace-nowrap ${STEP_STATUS[s.status]?.[1]}`}>{STEP_STATUS[s.status]?.[0]}</span>
                </div>
                <div className="text-xs text-inkSoft">Tools: {s.tools}</div>
                {(s.owner_id || s.due_date) && <div className="text-xs">{name(s.owner_id)}{s.due_date ? ` · bis ${fmtDate(s.due_date)}` : ''}</div>}
                {s.result && <div className="mt-1 text-xs italic">{s.result}</div>}
              </button>
            ))}
          </Card>
        ))}
      </div>
      <Modal open={!!edit} title={edit ? `${edit.nr} ${edit.title}` : ''} onClose={() => setEdit(null)} wide>
        {edit && <>
          <div className="mb-3 rounded-lg bg-cream p-3 text-sm"><div className="eyebrow">Empfohlene Tools ({edit.chapter})</div>{edit.tools}</div>
          <EntityForm fields={fields} initial={edit} onSubmit={async (v) => { await st.save(v); setEdit(null) }} />
        </>}
      </Modal>
    </div>
  )
}

/** Seite 2: Leitbild & Gesamtstrategie */
export function StrategieGesamt() {
  const ov = useTable('strat_overall', { order: { column: 'updated_at' } })
  const bz = useTable('strat_businesses', { order: { column: 'sort' } })
  const opts = useTable('strat_options', { order: { column: 'sort' }, filter: (q) => q.is('business_id', null) })
  const [tab, setTab] = useState('leitbild')
  const [editO, setEditO] = useState(null)
  const [stoss, setStoss] = useState([])
  const row = ov.rows[0]
  const leitbild = [
    { name: 'mission', label: 'Mission – wozu gibt es uns? (kurz, generisch)', type: 'textarea', rows: 3 },
    { name: 'vision', label: 'Vision – wo wollen wir hin? (angestrebter Zustand, komplementär zur Mission)', type: 'textarea', rows: 3 },
    { name: 'taetigkeitsgebiet', label: 'Tätigkeitsgebiet – Angebote, Kunden, Region, Wertschöpfungsstufen (Leitplanken, breit gesetzt)', type: 'textarea', rows: 3 },
    { name: 'oberste_ziele', label: 'Oberste Ziele – Gewinn/Ausschüttung, Marktpositionen, Wachstum, Finanzierung', type: 'textarea', rows: 3 },
    { name: 'oberste_werte', label: 'Oberste Werte – aus dem Werteprozess (Wertetarget, drei Cluster)', type: 'textarea', rows: 3 },
  ]
  const gesamt = [
    { name: 'planungsperiode', label: 'Planungsperiode', type: 'text', half: true },
    { name: 'status', label: 'Status', type: 'select', half: true, options: { entwurf: 'Entwurf', antrag_gl: 'Antrag GL', beschlossen: 'vom VR beschlossen' } },
    { name: 'analyse_summary', label: '1 · Zusammenfassung der Analyse', type: 'textarea', rows: 4 },
    { name: 'stossrichtungen', label: '2 · Stossrichtungen der Geschäfte und Diversifikationen', type: 'textarea', rows: 3, hint: 'Welche Geschäfte halten, ausbauen, fokussieren, devestieren; neue Geschäfte.' },
    { name: 'massnahmen', label: '4 · Grobe Massnahmen und Investitionen', type: 'textarea', rows: 3 },
    { name: 'zentrale_funktionen', label: '6 · Vorgaben für zentrale Funktionen (Küche/Produktion, Personal, Marketing, Finanzen)', type: 'textarea', rows: 3 },
    { name: 'finanzperspektive', label: '7 · Strategische Finanzperspektive', type: 'textarea', rows: 3, hint: 'Abgleich mit Eignerstrategie: EK-Quote, Liquiditätsreserve, Dividendenformel.' },
  ]
  const optFields = [
    { name: 'title', label: 'Option (Kurzname)', type: 'text', required: true, half: true },
    { name: 'bewertung', label: 'Bewertung 1–5', type: 'number', half: true },
    { name: 'grundidee', label: 'Grundidee / Absicht (ein Satz)', type: 'textarea', rows: 2 },
    { name: 'diversifikation', label: 'Geplante Diversifikationen / neue Geschäfte', type: 'text' },
    { name: 'vorteile', label: 'Wichtigste Vorteile', type: 'textarea', rows: 2 },
    { name: 'nachteile', label: 'Wichtigste Nachteile und Risiken (auch: tragbar ohne Inhaber?)', type: 'textarea', rows: 2 },
    { name: 'chosen', label: 'Gewählte Option', type: 'checkbox', half: true },
  ]
  return (
    <div>
      <PageHeader eyebrow="Strategie · Gesamtebene" title="Leitbild & Gesamtstrategie"
        intro="Das Leitbild ist die normative Basis (Schritt 1.1, deckt sich mit Meilenstein 20). Die Gesamtstrategie entsteht aus Analyse, Optionen und Zielen (Schritte 2–3) – maximal acht Seiten, Antrag der GL, Beschluss des VR."
        actions={<div className="flex rounded-md border border-sand bg-white p-0.5 text-sm">{[['leitbild', 'Leitbild'], ['optionen', 'Optionen'], ['gesamt', 'Gesamtstrategie']].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded px-3 py-1 ${tab === k ? 'bg-forest text-white' : ''}`}>{l}</button>)}</div>} />
      {tab === 'leitbild' && <Card eyebrow="Schritt 1.1" title="Leitbild">{row ? <EntityForm fields={leitbild} initial={row} onSubmit={async (v) => { await ov.save({ ...v, updated_at: new Date().toISOString() }) }} /> : <Empty>Lade …</Empty>}</Card>}
      {tab === 'gesamt' && <Card eyebrow="Schritt 3.3" title="Gesamtstrategie">
        <div className="mb-3 rounded-lg bg-cream p-3 text-sm"><div className="eyebrow">3 · Ziele und 5 · Vorgaben je Geschäft</div>Ziele werden unter «Ziele & Projekte» geführt, die Vorgaben je Geschäft im jeweiligen Geschäftsbereich (Feld «Strategie»). Hier nur die Klammer.</div>
        {row ? <EntityForm fields={gesamt} initial={row} onSubmit={async (v) => { await ov.save({ ...v, updated_at: new Date().toISOString() }) }} /> : <Empty>Lade …</Empty>}
      </Card>}
      {tab === 'optionen' && (
        <div>
          <Card eyebrow="Schritt 3.1 · Matrix der Gesamtoptionen" title="Strategische Optionen für das Unternehmen" actions={<button className="btn-gold text-xs" onClick={() => { setEditO({ bewertung: 3, chosen: false, sort: opts.rows.length + 1 }); setStoss(bz.rows.map((b) => ({ geschaeft: b.name, richtung: b.stossrichtung ?? '' }))) }}>+ Option</button>}>
            <p className="mb-3 text-sm text-inkSoft">Wenige, klar unterschiedliche Optionen: Grundidee in einem Satz, je Geschäft die Stossrichtung (halten / ausbauen / fokussieren / devestieren), allfällige Diversifikation. Die Wahl basiert nur auf den wichtigen Vor- und Nachteilen.</p>
            {opts.rows.length ? (
              <div className="overflow-x-auto"><table className="w-full text-sm">
                <thead><tr className="text-left text-xs text-inkSoft"><th className="py-1 pr-3">Zeile</th>{opts.rows.map((o) => <th key={o.id} className={`py-1 pr-3 ${o.chosen ? 'text-forest' : ''}`}><button onClick={() => { setEditO(o); setStoss(o.stossrichtungen ?? []) }} className="font-semibold hover:underline">{o.title}{o.chosen && ' ✓'}</button></th>)}</tr></thead>
                <tbody>
                  <tr className="border-t border-sand/70 align-top"><td className="py-1 pr-3 font-semibold">Grundidee</td>{opts.rows.map((o) => <td key={o.id} className="py-1 pr-3">{o.grundidee}</td>)}</tr>
                  {bz.rows.map((b) => <tr key={b.id} className="border-t border-sand/70"><td className="py-1 pr-3">{b.name}</td>{opts.rows.map((o) => <td key={o.id} className="py-1 pr-3"><span className="chip bg-sand">{RICHTUNG[(o.stossrichtungen ?? []).find((s) => s.geschaeft === b.name)?.richtung] ?? '–'}</span></td>)}</tr>)}
                  <tr className="border-t border-sand/70 align-top"><td className="py-1 pr-3">Diversifikation</td>{opts.rows.map((o) => <td key={o.id} className="py-1 pr-3">{o.diversifikation || '–'}</td>)}</tr>
                  <tr className="border-t border-sand/70 align-top"><td className="py-1 pr-3 text-forest">Vorteile</td>{opts.rows.map((o) => <td key={o.id} className="py-1 pr-3 text-xs">{o.vorteile}</td>)}</tr>
                  <tr className="border-t border-sand/70 align-top"><td className="py-1 pr-3 text-red-800">Nachteile</td>{opts.rows.map((o) => <td key={o.id} className="py-1 pr-3 text-xs">{o.nachteile}</td>)}</tr>
                  <tr className="border-t border-sand/70"><td className="py-1 pr-3">Bewertung</td>{opts.rows.map((o) => <td key={o.id} className="py-1 pr-3 font-semibold">{o.bewertung ?? '–'} / 5</td>)}</tr>
                </tbody></table></div>
            ) : <Empty>Noch keine Optionen. Ausgangslage sind die Herausforderungen aus Schritt 2.3.</Empty>}
          </Card>
          <Modal open={!!editO} title="Strategische Option" onClose={() => setEditO(null)} wide>
            {editO && <>
              <div className="mb-3"><label>Stossrichtung je Geschäft</label>
                <JsonList value={stoss} onChange={setStoss} addLabel="Geschäft" columns={[{ key: 'geschaeft', label: 'Geschäft', w: '2fr' }, { key: 'richtung', label: 'Stossrichtung', type: 'select', options: Object.keys(RICHTUNG), w: '1fr' }]} /></div>
              <EntityForm fields={optFields} initial={editO} onSubmit={async (v) => { await opts.save({ ...v, business_id: null, stossrichtungen: stoss }); setEditO(null) }} onDelete={async (id) => { await opts.remove(id); setEditO(null) }} />
            </>}
          </Modal>
        </div>
      )}
    </div>
  )
}

/** Seite 3: Geschäfte – Analyse und Geschäftsstrategie je Bereich, Portfolio */
export function StrategieGeschaefte() {
  const bz = useTable('strat_businesses', { order: { column: 'sort' } })
  const an = useTable('strat_analyses', { order: { column: 'updated_at', ascending: false } })
  const { profiles } = useAuth()
  const [edit, setEdit] = useState(null)
  const [editA, setEditA] = useState(null)
  const name = (id) => profiles.find((p) => p.id === id)?.full_name ?? '–'
  const fields = [
    { name: 'name', label: 'Geschäft', type: 'text', required: true, half: true },
    { name: 'art', label: 'Art', type: 'select', half: true, options: { geschaeftsbereich: 'Geschäftsbereich (abzustimmen)', geschaeftsfeld: 'Geschäftsfeld (autonom)' } },
    { name: 'lead_id', label: 'Verantwortliche Bereichsleitung', type: 'profile', gremium: 'GL', half: true },
    { name: 'umsatz_anteil_pct', label: 'Umsatzanteil %', type: 'number', half: true },
    { name: 'angebot', label: 'Angebot mit Erfolgsbedeutung', type: 'text' },
    { name: 'markt', label: 'Markt / Kundengruppen', type: 'text' },
    { name: 'ressourcen', label: 'Spezifische Ressourcen (geteilt mit …)', type: 'text' },
    { name: 'markt_attraktivitaet', label: 'Portfolio · Marktattraktivität 1–5', type: 'number', half: true, hint: 'Wachstum, Grösse, Rentabilität, Wettbewerbsintensität' },
    { name: 'wettbewerbsstaerke', label: 'Portfolio · Wettbewerbsstärke 1–5', type: 'number', half: true, hint: 'relativer Marktanteil, Position bei den Erfolgsfaktoren' },
    { name: 'stossrichtung', label: 'Stossrichtung (aus gewählter Gesamtoption)', type: 'select', half: true, options: RICHTUNG },
    { name: 'generische_strategie', label: 'Generische Geschäftsstrategie', type: 'select', half: true, options: GENERISCH },
    { name: 'analyse_summary', label: '1 · Zusammenfassung der Analyse (Erfolgsfaktoren, Branche, Markt, Position) – drei Herausforderungen', type: 'textarea', rows: 4 },
    { name: 'positionierung', label: '2 · Marktpositionierung', type: 'textarea', rows: 2 },
    { name: 'geschaeftsmodell', label: '2 · Geschäftsmodell (Nutzenversprechen, Kanäle, Ertragsmechanik)', type: 'textarea', rows: 3 },
    { name: 'strategie', label: '3–5 · Geschäftsstrategie: Ziele in Kurzform, Vorgaben für Funktionen', type: 'textarea', rows: 4 },
    { name: 'massnahmen', label: '4 · Grobe Massnahmen und Investitionen', type: 'textarea', rows: 3 },
    { name: 'finanzperspektive', label: '6 · Strategische Finanzperspektive (Segment-DB, Investitionen)', type: 'textarea', rows: 2 },
    { name: 'active', label: 'Aktiv', type: 'checkbox', half: true },
  ]
  const byB = (id) => an.rows.filter((a) => a.business_id === id)
  return (
    <div>
      <PageHeader eyebrow="Strategie · Geschäftsebene" title="Strategische Geschäfte"
        intro="Ein strategisches Geschäft ist ein Angebot mit Erfolgsbedeutung, das in einem Markt eine Position einnimmt und spezifische Ressourcen nutzt. Die Emmenpark AG hat Geschäftsbereiche, keine autonomen Felder: Küche, Marke und Standort sind geteilt – die Strategien müssen abgestimmt werden."
        actions={<button className="btn-gold" onClick={() => setEdit({ art: 'geschaeftsbereich', active: true, sort: bz.rows.length + 1 })}>+ Geschäft</button>} />
      <Card eyebrow="Schritt 2.2 · Portfolio" title="Marktattraktivität × Wettbewerbsstärke" className="mb-4">
        <Portfolio rows={bz.rows.filter((b) => b.active)} />
      </Card>
      <div className="grid gap-3 md:grid-cols-3">
        {bz.rows.filter((b) => b.active).map((b) => (
          <Card key={b.id} eyebrow={b.art === 'geschaeftsfeld' ? 'Geschäftsfeld' : 'Geschäftsbereich'} title={b.name} actions={<button className="btn-ghost text-xs" onClick={() => setEdit(b)}>Bearbeiten</button>}>
            <div className="space-y-1 text-sm">
              <div><span className="text-inkSoft">Leitung:</span> {name(b.lead_id)}</div>
              <div><span className="text-inkSoft">Angebot:</span> {b.angebot}</div>
              <div><span className="text-inkSoft">Markt:</span> {b.markt}</div>
              <div className="flex flex-wrap gap-1 pt-1">{b.stossrichtung && <span className="chip bg-gold/30">{RICHTUNG[b.stossrichtung]}</span>}{b.generische_strategie && <span className="chip bg-sand">{GENERISCH[b.generische_strategie]}</span>}</div>
              {b.analyse_summary && <div className="pt-1 text-xs italic">{b.analyse_summary}</div>}
              <div className="border-t border-sand/70 pt-2">
                <div className="flex items-center justify-between"><span className="eyebrow">Analysen ({byB(b.id).length})</span>
                  <button className="btn-ghost text-xs" onClick={() => setEditA({ business_id: b.id, kind: 'erfolgsfaktoren', title: `Erfolgsfaktoren ${b.name}`, content: {}, visibility: 'gl' })}>+ Analyse</button></div>
                {byB(b.id).map((a) => <button key={a.id} onClick={() => setEditA(a)} className="block w-full py-0.5 text-left text-xs hover:underline">{KINDS[a.kind]?.label ?? a.kind} · {a.title}</button>)}
              </div>
            </div>
          </Card>
        ))}
      </div>
      <Modal open={!!edit} title="Strategisches Geschäft" onClose={() => setEdit(null)} wide>{edit && <EntityForm fields={fields} initial={edit} onSubmit={async (v) => { await bz.save(v); setEdit(null) }} onDelete={async (id) => { await bz.remove(id); setEdit(null) }} />}</Modal>
      <AnalyseModal a={editA} onClose={() => setEditA(null)} table={an} businesses={bz.rows} />
    </div>
  )
}

function Portfolio({ rows }) {
  const pts = rows.filter((b) => b.markt_attraktivitaet && b.wettbewerbsstaerke)
  if (!pts.length) return <Empty>Marktattraktivität und Wettbewerbsstärke (1–5) je Geschäft erfassen – dann erscheint das Portfolio.</Empty>
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <svg viewBox="0 0 320 240" className="w-full max-w-md rounded-lg bg-cream">
        {[0, 1, 2].map((i) => <line key={'v' + i} x1={40 + i * 130} y1={10} x2={40 + i * 130} y2={200} stroke="#D9D3C2" />)}
        {[0, 1, 2].map((i) => <line key={'h' + i} x1={40} y1={10 + i * 95} x2={300} y2={10 + i * 95} stroke="#D9D3C2" />)}
        <text x="170" y="228" fontSize="9" textAnchor="middle" fill="#5B6660">Wettbewerbsstärke →</text>
        <text x="14" y="105" fontSize="9" textAnchor="middle" fill="#5B6660" transform="rotate(-90 14 105)">Marktattraktivität →</text>
        <text x="235" y="24" fontSize="8" fill="#1F3D32">investieren / ausbauen</text>
        <text x="46" y="196" fontSize="8" fill="#9b2c2c">abschöpfen / devestieren</text>
        {pts.map((b) => { const x = 40 + ((b.wettbewerbsstaerke - 1) / 4) * 260; const y = 200 - ((b.markt_attraktivitaet - 1) / 4) * 190; const r = 8 + (Number(b.umsatz_anteil_pct) || 20) / 5; return <g key={b.id}><circle cx={x} cy={y} r={r} fill="#1F3D32" opacity="0.75" /><text x={x} y={y - r - 3} fontSize="8" textAnchor="middle" fill="#1F3D32">{b.name}</text></g> })}
      </svg>
      <div className="text-sm">
        {pts.map((b) => <div key={b.id} className="border-b border-sand/70 py-1"><span className="font-semibold">{b.name}</span> · Attraktivität {b.markt_attraktivitaet} · Stärke {b.wettbewerbsstaerke}{b.umsatz_anteil_pct ? ` · ${b.umsatz_anteil_pct} % Umsatz` : ''}{b.stossrichtung && <span className="chip ml-2 bg-sand">{RICHTUNG[b.stossrichtung]}</span>}</div>)}
        <p className="mt-2 text-xs text-inkSoft">Kreisgrösse = Umsatzanteil. Das Ist-Portfolio ist die Ausgangslage; das Zielportfolio ergibt sich aus der gewählten Gesamtoption (Schritt 3.2).</p>
      </div>
    </div>
  )
}

/** Analyse-Editor: strukturierte Listen pro Feld + Diagnose */
function AnalyseModal({ a, onClose, table, businesses }) {
  const [kind, setKind] = useState(null)
  const [content, setContent] = useState(null)
  const k = kind ?? a?.kind ?? 'swot'
  const def = KINDS[k]
  const c = content ?? a?.content ?? {}
  const fields = [
    { name: 'title', label: 'Titel', type: 'text', required: true, half: true },
    { name: 'business_id', label: 'Ebene', type: 'select', half: true, options: { gesamt: 'Gesamtunternehmen', ...Object.fromEntries(businesses.map((b) => [b.id, b.name])) } },
    { name: 'summary', label: 'Diagnose – was heisst das für uns? (drei Sätze, Herausforderungen)', type: 'textarea', rows: 3 },
    { name: 'visibility', label: 'Sichtbarkeit', type: 'select', half: true, options: VISIBILITY },
  ]
  return (
    <Modal open={!!a} title="Analyse" onClose={() => { setKind(null); setContent(null); onClose() }} wide>
      {a && <>
        <div className="mb-3 flex flex-wrap gap-1">{Object.entries(KINDS).map(([key, d]) => <button key={key} type="button" onClick={() => { setKind(key); setContent({}) }} className={`rounded-md border px-2 py-1 text-xs ${k === key ? 'border-forest bg-forest text-white' : 'border-sand bg-white'}`}>{d.label}</button>)}</div>
        <div className="mb-3 grid gap-3 md:grid-cols-2">
          {def.fields.map((f) => (
            <div key={f} className="rounded-lg border border-sand p-2"><div className="eyebrow mb-1">{f}</div>
              <JsonList value={c[f] ?? []} onChange={(v) => setContent({ ...c, [f]: v })} addLabel="Punkt" columns={def.cols} /></div>
          ))}
        </div>
        <EntityForm fields={fields} initial={{ ...a, business_id: a.business_id ?? 'gesamt' }} onSubmit={async (v) => { await table.save({ ...v, business_id: v.business_id && v.business_id !== 'gesamt' ? v.business_id : null, kind: k, content: c, updated_at: new Date().toISOString() }); setKind(null); setContent(null); onClose() }} onDelete={async (id) => { await table.remove(id); setKind(null); setContent(null); onClose() }} />
      </>}
    </Modal>
  )
}

/** Seite 4: Analysen (Gesamt), Ziele & Projekte */
export function StrategieZiele() {
  const bz = useTable('strat_businesses', { order: { column: 'sort' } })
  const an = useTable('strat_analyses', { order: { column: 'updated_at', ascending: false }, filter: (q) => q.is('business_id', null) })
  const gl = useTable('strat_goals', { order: { column: 'sort' } })
  const pj = useTable('strat_projects', { order: { column: 'start_date' } })
  const ms = useTable('v_milestones', { order: { column: 'due_date' } })
  const { profiles } = useAuth()
  const [editA, setEditA] = useState(null)
  const [editG, setEditG] = useState(null)
  const [zw, setZw] = useState([])
  const [editP, setEditP] = useState(null)
  const name = (id) => profiles.find((p) => p.id === id)?.full_name ?? '–'
  const bname = (id) => id ? (bz.rows.find((b) => b.id === id)?.name ?? '–') : 'Gesamtunternehmen'
  const bOpts = { gesamt: 'Gesamtunternehmen', ...Object.fromEntries(bz.rows.map((b) => [b.id, b.name])) }
  const gFields = [
    { name: 'category', label: 'Zielkategorie', type: 'select', half: true, required: true, options: ZIEL_CAT },
    { name: 'business_id', label: 'Ebene', type: 'select', half: true, options: bOpts },
    { name: 'text', label: 'Ziel', type: 'textarea', rows: 2, required: true },
    { name: 'messgroesse', label: 'Messgrösse', type: 'text', half: true },
    { name: 'ist', label: 'Ist', type: 'text', half: true },
    { name: 'zielwert', label: 'Zielwert', type: 'text', half: true },
    { name: 'horizont', label: 'Horizont (Jahr)', type: 'text', half: true },
    { name: 'bsc', label: 'BSC-Perspektive', type: 'select', half: true, options: BSC },
    { name: 'owner_id', label: 'Verantwortlich', type: 'profile', half: true },
    { name: 'stakeholder_relevanz', label: 'Materialität · Bedeutung für Stakeholder 1–5', type: 'number', half: true },
    { name: 'unternehmens_relevanz', label: 'Materialität · Bedeutung für das Unternehmen 1–5', type: 'number', half: true },
  ]
  const pFields = [
    { name: 'title', label: 'Projekt', type: 'text', required: true },
    { name: 'art', label: 'Art', type: 'select', half: true, options: PROJ_ART },
    { name: 'business_id', label: 'Geschäft', type: 'select', half: true, options: bOpts },
    { name: 'ziel', label: 'Ziel / Beitrag zur Strategie', type: 'textarea', rows: 2 },
    { name: 'owner_id', label: 'Verantwortlich', type: 'profile', half: true },
    { name: 'budget', label: 'Budget / Investition', type: 'text', half: true },
    { name: 'start_date', label: 'Start', type: 'date', half: true },
    { name: 'end_date', label: 'Ende', type: 'date', half: true },
    { name: 'status', label: 'Status', type: 'select', half: true, options: { geplant: 'geplant', laufend: 'laufend', abgeschlossen: 'abgeschlossen', gestoppt: 'gestoppt' } },
    { name: 'milestone_id', label: 'Verknüpfter Meilenstein', type: 'select', half: true, options: Object.fromEntries(ms.rows.map((m) => [m.id, `${m.nr} ${m.title}`])) },
  ]
  return (
    <div>
      <PageHeader eyebrow="Strategie · Analysen, Ziele, Projekte" title="Analysen, Ziele & Projekte"
        intro="Analysen auf Gesamtebene (PESTEL, Szenarien, SWOT/TOWS, Materialität), die strategischen Ziele in vier Kategorien mit BSC-Perspektive, und die Projekte zur Implementierung – verknüpft mit dem Meilensteinplan." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card eyebrow="Schritte 2.1 · 2.3 · 3.2" title="Analysen Gesamtebene" actions={<button className="btn-gold text-xs" onClick={() => setEditA({ business_id: null, kind: 'swot', title: 'SWOT Emmenpark AG', content: {}, visibility: 'gl' })}>+ Analyse</button>}>
          {an.rows.length ? an.rows.map((a) => <button key={a.id} onClick={() => setEditA(a)} className="block w-full border-b border-sand/70 py-2 text-left text-sm hover:bg-cream"><span className="chip mr-2 bg-sand">{KINDS[a.kind]?.label ?? a.kind}</span><span className="font-semibold">{a.title}</span>{a.summary && <div className="text-xs italic text-inkSoft">{a.summary}</div>}</button>) : <Empty>Noch keine Analyse. Start mit PESTEL und SWOT an der Klausur.</Empty>}
        </Card>
        <Card eyebrow="Schritte 3.2 · 5.2 · 6.3" title="Strategische Ziele" actions={<button className="btn-gold text-xs" onClick={() => { setEditG({ category: 'marktposition', sort: gl.rows.length + 1 }); setZw([]) }}>+ Ziel</button>}>
          {Object.entries(ZIEL_CAT).map(([k, l]) => { const rows = gl.rows.filter((g) => g.category === k); return rows.length ? (
            <div key={k} className="mb-2"><div className="eyebrow">{l}</div>
              {rows.map((g) => <button key={g.id} onClick={() => { setEditG(g); setZw(g.zwischenziele ?? []) }} className="block w-full border-b border-sand/70 py-1.5 text-left text-sm hover:bg-cream">
                <div>{g.text}</div><div className="text-xs text-inkSoft">{bname(g.business_id)} · {g.messgroesse ?? '–'}: {g.ist ?? '?'} → {g.zielwert ?? '?'} ({g.horizont ?? '–'}){g.bsc ? ` · BSC ${BSC[g.bsc]}` : ''} · {name(g.owner_id)}</div>
              </button>)}
            </div>) : null })}
          {!gl.rows.length && <Empty>Noch keine Ziele. Vier Kategorien: Marktposition, leistungswirtschaftlich, gesellschaftsbezogen, finanziell.</Empty>}
        </Card>
      </div>
      <Card eyebrow="Schritte 3.4 · 5.4" title="Strategische Projekte" className="mt-4" actions={<button className="btn-gold text-xs" onClick={() => setEditP({ status: 'geplant', sort: pj.rows.length + 1 })}>+ Projekt</button>}>
        {pj.rows.length ? <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-inkSoft"><th className="py-1 pr-3">Projekt</th><th className="py-1 pr-3">Art</th><th className="py-1 pr-3">Geschäft</th><th className="py-1 pr-3">Wer</th><th className="py-1 pr-3">Zeitraum</th><th className="py-1 pr-3">Budget</th><th className="py-1 pr-3">Status</th></tr></thead>
          <tbody>{pj.rows.map((p) => <tr key={p.id} className="cursor-pointer border-t border-sand/70 hover:bg-cream" onClick={() => setEditP(p)}><td className="py-1 pr-3 font-semibold">{p.title}</td><td className="py-1 pr-3">{PROJ_ART[p.art] ?? '–'}</td><td className="py-1 pr-3">{bname(p.business_id)}</td><td className="py-1 pr-3">{name(p.owner_id)}</td><td className="py-1 pr-3">{fmtDate(p.start_date)} – {fmtDate(p.end_date)}</td><td className="py-1 pr-3">{p.budget ?? '–'}</td><td className="py-1 pr-3"><span className="chip bg-sand">{p.status}</span></td></tr>)}</tbody></table></div>
          : <Empty>Noch keine Projekte. Jedes strategische Projekt wird mit einem Meilenstein verknüpft – ein Plan, nicht zwei.</Empty>}
      </Card>
      <AnalyseModal a={editA} onClose={() => setEditA(null)} table={an} businesses={bz.rows} />
      <Modal open={!!editG} title="Strategisches Ziel" onClose={() => setEditG(null)} wide>
        {editG && <>
          <EntityForm fields={gFields} initial={{ ...editG, business_id: editG.business_id ?? 'gesamt' }} onSubmit={async (v) => { await gl.save({ ...v, business_id: v.business_id && v.business_id !== 'gesamt' ? v.business_id : null, zwischenziele: zw }); setEditG(null) }} onDelete={async (id) => { await gl.remove(id); setEditG(null) }} />
          <div className="mt-3 border-t border-sand pt-3"><label>Jährliche Zwischenziele</label><JsonList value={zw} onChange={setZw} addLabel="Jahr" columns={[{ key: 'jahr', label: 'Jahr', w: '1fr' }, { key: 'wert', label: 'Zwischenziel', w: '3fr' }]} /><p className="mt-1 text-xs text-inkSoft">Zwischenziele werden mit «Speichern» oben übernommen.</p></div>
        </>}
      </Modal>
      <Modal open={!!editP} title="Strategisches Projekt" onClose={() => setEditP(null)} wide>{editP && <EntityForm fields={pFields} initial={{ ...editP, business_id: editP.business_id ?? 'gesamt' }} onSubmit={async (v) => { await pj.save({ ...v, business_id: v.business_id && v.business_id !== 'gesamt' ? v.business_id : null, milestone_id: v.milestone_id || null }); setEditP(null) }} onDelete={async (id) => { await pj.remove(id); setEditP(null) }} />}</Modal>
    </div>
  )
}
