import { useEffect, useState } from 'react'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { useTable, fmtDate } from '../lib/db'
import { PageHeader, Card, Modal, EntityForm, Empty, Stat } from '../components/ui'

const CATS = ['Psychologische Sicherheit', 'Wohlbefinden', 'Zusammenarbeit', 'Führung', 'Nachfolge', 'Menschen', 'Vision', 'Daten', 'Prozesse', 'Umsetzung', 'Probleme & Themen', 'Freitext']
const FOLLOWUP = 'Was müsste passieren, damit du einen Punkt höher gehst?'
const scaleLabel = (v, max) => max === 10 ? (v === 1 ? 'gar nicht' : v === 10 ? 'voll und ganz' : '') : SCALE[v - 1]
const range = (max) => Array.from({ length: max }, (_, k) => k + 1)
const SCALE = ['trifft gar nicht zu', 'trifft eher nicht zu', 'teils-teils', 'trifft eher zu', 'trifft voll zu']

/** Pulsbefragung: Katalog (VR + GL gemeinsam), Läufe per anonymem Link, Auswertung ab Schwellenwert */
export default function Puls() {
  const { isVR, isGast, profile } = useAuth()
  const templates = useTable('puls_templates', { order: { column: 'created_at' } })
  const runs = useTable('puls_runs', { order: { column: 'created_at', ascending: false }, enabled: !isGast })
  const [tab, setTab] = useState(isGast ? 'katalog' : 'laeufe')
  const [sel, setSel] = useState(null)
  const [editRun, setEditRun] = useState(null)
  const tplName = (id) => templates.rows.find((t) => t.id === id)?.title ?? '–'

  const runFields = [
    { name: 'title', label: 'Titel des Laufs', type: 'text', required: true, placeholder: 'Teampuls Q2 2027' },
    { name: 'template_id', label: 'Fragenkatalog', type: 'select', required: true, options: Object.fromEntries(templates.rows.filter((t) => t.active).map((t) => [t.id, t.title])) },
    { name: 'target_group', label: 'Zielgruppe', type: 'select', half: true, required: true, options: { GL: 'Geschäftsleitung', 'Alle Mitarbeitenden': 'Alle Mitarbeitenden', 'Küche & Produktion': 'Küche & Produktion', 'Service & Events': 'Service & Events', VR: 'Verwaltungsrat' } },
    { name: 'min_responses', label: 'Auswertung ab … Antworten', type: 'number', half: true, hint: 'Anonymität: unter dieser Zahl wird nichts angezeigt. Für die GL (7 Personen) sind 5 sinnvoll.' },
    { name: 'opens_at', label: 'Offen ab', type: 'date', half: true },
    { name: 'closes_at', label: 'Offen bis', type: 'date', half: true },
    { name: 'intro', label: 'Einleitungstext für die Teilnehmenden', type: 'textarea', hint: 'Warum machen wir das, wer sieht die Resultate, wie lange dauert es.' },
  ]

  return (
    <div>
      <PageHeader eyebrow="Hebel 3 · Frühindikator" title="Pulsbefragung"
        intro="Ein kurzer, anonymer Puls alle paar Wochen: Wie sicher fühlt sich das Team, wie geht es den Leuten, wie klar sind Rollen und Richtung? Den Fragenkatalog bauen VR und GL gemeinsam auf. Antworten sind nie einer Person zuzuordnen; Resultate erscheinen erst ab dem Schwellenwert."
        actions={!isGast && <div className="flex rounded-md border border-sand bg-white p-0.5 text-sm">
          {[['laeufe', 'Befragungen'], ['katalog', 'Fragenkatalog']].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded px-3 py-1 ${tab === k ? 'bg-forest text-white' : 'text-forest'}`}>{l}</button>)}
        </div>} />

      {tab === 'katalog' && <Katalog templates={templates} />}

      {tab === 'laeufe' && (
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Card eyebrow="Läufe" title="Befragungen" actions={isVR && <button className="btn-gold text-xs" onClick={() => setEditRun({ target_group: 'GL', min_responses: 5, opens_at: new Date().toISOString().slice(0, 10), status: 'offen', template_id: templates.rows[0]?.id ?? '', intro: 'Dieser Puls dauert etwa fünf Minuten und ist anonym. Die Resultate sieht das Team gemeinsam – nie einzelne Antworten.' })}>+ Puls starten</button>}>
              {runs.rows.length ? runs.rows.map((r) => (
                <button key={r.id} onClick={() => setSel(r)} className={`block w-full border-b border-sand/70 py-2 text-left hover:bg-cream ${sel?.id === r.id ? 'bg-cream' : ''}`}>
                  <div className="flex justify-between gap-2 text-sm"><span className="font-semibold">{r.title}</span><span className={`chip ${r.status === 'offen' ? 'bg-forest/10 text-forest' : 'bg-sand'}`}>{r.status}</span></div>
                  <div className="text-xs text-inkSoft">{r.target_group} · {fmtDate(r.opens_at)}{r.closes_at ? ' – ' + fmtDate(r.closes_at) : ''} · {tplName(r.template_id)}</div>
                </button>
              )) : <Empty>Noch keine Befragung. Erst den Katalog mit der GL durchgehen, dann den ersten Puls starten.</Empty>}
            </Card>
          </div>
          <div className="lg:col-span-3">
            {sel ? <RunDetail run={sel} onEdit={() => setEditRun(sel)} onChanged={async () => { await runs.reload() }} /> : <Card><Empty>Befragung auswählen.</Empty></Card>}
          </div>
        </div>
      )}

      <Modal open={!!editRun} title={editRun?.id ? 'Befragung bearbeiten' : 'Puls starten'} onClose={() => setEditRun(null)}>
        {editRun && <EntityForm fields={editRun.id ? [...runFields, { name: 'status', label: 'Status', type: 'select', half: true, options: { offen: 'offen', geschlossen: 'geschlossen' } }] : runFields} initial={editRun}
          onSubmit={async (v) => { const r = await runs.save({ ...v, started_by: v.started_by ?? profile?.id }); setEditRun(null); setSel(r) }}
          onDelete={async (id) => { if (!confirm('Befragung samt allen Antworten löschen?')) return; await runs.remove(id); setEditRun(null); setSel(null) }} submitLabel={editRun.id ? 'Speichern' : 'Starten'} />}
      </Modal>
    </div>
  )
}

function RunDetail({ run, onEdit, onChanged }) {
  const { isVR } = useAuth()
  const [res, setRes] = useState(null)
  const [hist, setHist] = useState([])
  const link = `${window.location.origin}/puls/${run.token}`
  const load = async () => {
    const { data, error } = await supabase.rpc('puls_results', { p_run_id: run.id })
    setRes(error ? { error: error.message } : data)
    // Trend: frühere Läufe gleicher Vorlage + Zielgruppe
    const { data: prev } = await supabase.from('puls_runs').select('id,title,opens_at').eq('template_id', run.template_id).eq('target_group', run.target_group).neq('id', run.id).lt('opens_at', run.opens_at).order('opens_at', { ascending: false }).limit(4)
    const h = []
    for (const p of prev ?? []) { const { data: d } = await supabase.rpc('puls_results', { p_run_id: p.id }); if (d && !d.locked) h.push({ ...p, items: d.items }) }
    setHist(h.reverse())
  }
  useEffect(() => { load() }, [run.id]) // eslint-disable-line
  const close = async () => { await supabase.from('puls_runs').update({ status: run.status === 'offen' ? 'geschlossen' : 'offen' }).eq('id', run.id); onChanged?.(); load() }

  const byCat = {}
  ;(res?.items ?? []).forEach((i) => { (byCat[i.category] ??= []).push(i) })
  const max = res?.scale_max ?? 5
  const tone = (m) => (m / max) >= 0.8 ? 'bg-forest' : (m / max) >= 0.6 ? 'bg-gold' : 'bg-red-600'
  const prevMean = (item_id) => hist.length ? hist[hist.length - 1].items.find((x) => x.item_id === item_id)?.mean : null

  return (
    <div className="space-y-4">
      <Card eyebrow={run.target_group} title={run.title} actions={isVR && <div className="flex gap-1"><button className="btn-ghost text-xs" onClick={onEdit}>Bearbeiten</button><button className="btn-ghost text-xs" onClick={close}>{run.status === 'offen' ? 'Schliessen' : 'Wieder öffnen'}</button></div>}>
        <div className="rounded-lg bg-cream p-3 text-sm">
          <div className="eyebrow">Teilnahme-Link (anonym, kein Login)</div>
          <div className="mt-1 flex flex-wrap items-center gap-2"><code className="rounded bg-white px-2 py-1 text-xs">{link}</code>
            <button className="btn-ghost text-xs" onClick={() => navigator.clipboard?.writeText(link)}>Kopieren</button>
            <a className="btn-ghost text-xs" href={link} target="_blank" rel="noreferrer">Öffnen</a></div>
          <p className="mt-1 text-xs text-inkSoft">Per Mail, Chat oder als QR-Code im Pausenraum verteilen. Jede Person kann mehrfach antworten – darauf vertrauen wir; dafür ist niemand nachverfolgbar.</p>
        </div>
      </Card>

      {!res ? <Card><Empty>Lade Auswertung …</Empty></Card> : res.error ? <Card><Empty>{res.error}</Empty></Card> : res.locked ? (
        <Card><div className="grid grid-cols-2 gap-3"><Stat label="Antworten" value={res.n} /><Stat label="Schwellenwert" value={res.min} sub="Anonymität: Resultate erst ab dieser Zahl" /></div>
          <Empty>Noch {res.min - res.n} Antwort(en) bis zur Auswertung.</Empty></Card>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Antworten" value={res.n} />
            <Stat label="Gesamtmittel" value={(res.items.reduce((a, i) => a + Number(i.mean || 0), 0) / Math.max(1, res.items.length)).toFixed(2)} sub={`Skala 1–${max}, negativ gepolte Items umgerechnet`} />
            <Stat label="Tiefster Wert" value={Math.min(...res.items.map((i) => Number(i.mean))).toFixed(2)} sub={res.items.slice().sort((a, b) => a.mean - b.mean)[0]?.category} tone={Math.min(...res.items.map((i) => Number(i.mean))) / max < 0.6 ? 'text-red-700' : undefined} />
          </div>
          {Object.entries(byCat).map(([cat, items]) => (
            <Card key={cat} eyebrow={cat} title={`Ø ${(items.reduce((a, i) => a + Number(i.mean), 0) / items.length).toFixed(2)}`}>
              {items.map((i) => {
                const pm = prevMean(i.item_id)
                return (
                  <div key={i.item_id} className="border-b border-sand/70 py-2 text-sm">
                    <div className="flex items-start justify-between gap-3"><span>{i.nr}. {i.text}{i.reverse && <span className="text-xs text-inkSoft"> (umgepolt)</span>}</span>
                      <span className="whitespace-nowrap font-semibold">{Number(i.mean).toFixed(2)}{pm != null && <span className={`ml-1 text-xs ${i.mean - pm >= 0 ? 'text-forest' : 'text-red-700'}`}>{i.mean - pm >= 0 ? '▲' : '▼'} {Math.abs(i.mean - pm).toFixed(2)}</span>}</span></div>
                    <div className="mt-1 flex h-2 overflow-hidden rounded-full bg-sand">
                      {range(max).map((v) => { const c = i.dist?.[v] ?? 0; return c ? <div key={v} title={`${v}: ${c}`} style={{ width: `${(c / i.n) * 100}%`, opacity: 0.3 + (v / max) * 0.7 }} className={tone(i.mean)} /> : null })}
                    </div>
                  </div>
                )
              })}
            </Card>
          ))}
          {res.comments?.length > 0 && (
            <Card eyebrow="Freitext" title="Stimmen aus dem Team (gemischt, anonym)">
              {res.comments.map((c, k) => <div key={k} className="border-b border-sand/70 py-2 text-sm">{c.nr && <span className="mr-2 text-xs text-goldSoft">zu {c.nr}.</span>}<span className="italic">«{c.text}»</span></div>)}
            </Card>
          )}
          {hist.length > 0 && <p className="text-xs text-inkSoft">Trend gegenüber «{hist[hist.length - 1].title}» ({fmtDate(hist[hist.length - 1].opens_at)}).</p>}
          <p className="text-xs text-inkSoft">Lesehilfe: {max === 10 ? '≥ 8 stabil · 6–7.9 beobachten · < 6 im nächsten Review besprechen – und bei jedem Aspekt die Folgefrage lesen: Was müsste passieren für einen Punkt mehr?' : '≥ 4.0 stabil · 3.0–3.9 beobachten · < 3.0 im nächsten Review besprechen.'} Ergebnisse gehören dem Team – im Review & Erfolgscheck gemeinsam anschauen, nicht als Einzelbeurteilung verwenden.</p>
        </>
      )}
    </div>
  )
}

function Katalog({ templates }) {
  const { profile, isGast } = useAuth()
  const [sel, setSel] = useState(null)
  const t = templates.rows.find((x) => x.id === sel) ?? templates.rows[0]
  const items = useTable('puls_items', { order: { column: 'nr' }, filter: (q) => q.eq('template_id', t?.id ?? '00000000-0000-0000-0000-000000000000'), deps: [t?.id] })
  const [edit, setEdit] = useState(null)
  const [editT, setEditT] = useState(null)
  const fields = [
    { name: 'nr', label: 'Nr.', type: 'number', half: true, required: true },
    { name: 'category', label: 'Kategorie', type: 'select', half: true, required: true, options: Object.fromEntries(CATS.map((c) => [c, c])) },
    { name: 'text', label: 'Aussage (Ich-Form, ein Gedanke pro Item)', type: 'textarea', required: true, rows: 2 },
    { name: 'type', label: 'Typ', type: 'select', half: true, options: { scale: 'Skala', text: 'Freitext' } },
    { name: 'reverse', label: 'Negativ gepolt (wird umgerechnet)', type: 'checkbox', half: true },
    { name: 'followup', label: 'Folgefrage «+1 Punkt» stellen', type: 'checkbox', half: true },
    { name: 'source', label: 'Quelle / Anlehnung', type: 'text', half: true },
    { name: 'active', label: 'Aktiv', type: 'checkbox', half: true },
  ]
  const tFields = [
    { name: 'title', label: 'Titel', type: 'text', required: true },
    { name: 'description', label: 'Beschreibung / Hinweise für Teilnehmende', type: 'textarea' },
    { name: 'scale_max', label: 'Skala', type: 'select', half: true, options: { 5: '1–5 (trifft zu)', 10: '1–10 (Einschätzung)' }, hint: 'Nach dem ersten Lauf nicht mehr ändern.' },
    { name: 'active', label: 'Aktiv', type: 'checkbox', half: true },
  ]
  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <div className="lg:col-span-2 space-y-3">
        <Card eyebrow="Vorlagen" title="Fragenkataloge" actions={!isGast && <button className="btn-gold text-xs" onClick={() => setEditT({ active: true, created_by: profile?.id, scale_max: 5 })}>+ Katalog</button>}>
          {templates.rows.map((x) => (
            <button key={x.id} onClick={() => setSel(x.id)} className={`block w-full border-b border-sand/70 py-2 text-left text-sm hover:bg-cream ${t?.id === x.id ? 'bg-cream' : ''}`}>
              <div className="font-semibold">{x.title} {!x.active && <span className="chip bg-sand">inaktiv</span>}</div><div className="text-xs text-inkSoft line-clamp-2">{x.description}</div>
            </button>
          ))}
        </Card>
        <Card eyebrow="Spielregeln" title="Gute Puls-Items">
          <ul className="list-disc pl-4 text-sm space-y-1">
            <li>Kurz, Ich-Form, ein Gedanke pro Aussage; beobachtbares Verhalten statt Urteil.</li>
            <li>10–14 Items, davon zwei Freitexte – mehr senkt die Rücklaufquote.</li>
            <li>Items zwischen zwei Läufen möglichst nicht ändern, sonst bricht der Trend.</li>
            <li>Negativ gepolte Items markieren – die Auswertung rechnet sie um.</li>
            <li>Vor dem ersten Lauf: Katalog in der GL durchsprechen und freigeben (Klausur April 2027).</li>
          </ul>
        </Card>
      </div>
      <div className="lg:col-span-3">
        {t ? (
          <Card eyebrow={`${items.rows.filter((i) => i.active).length} aktive Items · Skala 1–${t.scale_max ?? 5}`} title={t.title} actions={!isGast && <div className="flex gap-1"><button className="btn-ghost text-xs" onClick={() => setEditT(t)}>Katalog bearbeiten</button><button className="btn-gold text-xs" onClick={() => setEdit({ template_id: t.id, nr: items.rows.length + 1, type: 'scale', category: CATS[0], active: true, reverse: false, followup: t.scale_max === 10 })}>+ Item</button></div>}>
            <p className="mb-3 text-sm text-inkSoft">{t.description}</p>
            {CATS.filter((c) => items.rows.some((i) => i.category === c)).map((c) => (
              <div key={c} className="mb-3">
                <div className="eyebrow">{c}</div>
                {items.rows.filter((i) => i.category === c).map((i) => (
                  <button key={i.id} onClick={() => !isGast && setEdit(i)} className={`block w-full border-b border-sand/70 py-1.5 text-left text-sm hover:bg-cream ${!i.active ? 'opacity-50 line-through' : ''}`}>
                    <span className="font-semibold text-goldSoft">{i.nr}.</span> {i.text}
                    <span className="ml-2 text-xs text-inkSoft">{i.type === 'text' ? 'Freitext' : `Skala 1–${t.scale_max ?? 5}`}{i.reverse ? ' · negativ gepolt' : ''}{i.followup ? ' · Folgefrage' : ''}{i.source ? ' · ' + i.source : ''}</span>
                  </button>
                ))}
              </div>
            ))}
          </Card>
        ) : <Card><Empty>Noch kein Katalog.</Empty></Card>}
      </div>
      <Modal open={!!edit} title="Item" onClose={() => setEdit(null)}>{edit && <EntityForm fields={fields} initial={edit} onSubmit={async (v) => { await items.save(v); setEdit(null) }} onDelete={async (id) => { await items.remove(id); setEdit(null) }} />}</Modal>
      <Modal open={!!editT} title="Fragenkatalog" onClose={() => setEditT(null)}>{editT && <EntityForm fields={tFields} initial={editT} onSubmit={async (v) => { const r = await templates.save(v); setEditT(null); setSel(r.id) }} onDelete={async (id) => { if (!confirm('Katalog mit allen Items löschen? Läufe mit diesem Katalog bleiben erhalten.')) return; await templates.remove(id); setEditT(null) }} />}</Modal>
    </div>
  )
}

/** Öffentliches Formular – ohne Login, Route /puls/:token */
export function PulsForm({ token }) {
  const [data, setData] = useState(undefined)
  const [answers, setAnswers] = useState({})
  const [comments, setComments] = useState({})
  const [done, setDone] = useState(false)
  const [err, setErr] = useState(null)
  useEffect(() => { supabase.rpc('puls_get', { p_token: token }).then(({ data }) => setData(data ?? null)) }, [token])
  const items = data?.items ?? []
  const fmax = data?.run?.scale_max ?? 5
  const scaleItems = items.filter((i) => i.type === 'scale')
  const missing = scaleItems.filter((i) => !answers[i.id]).length
  const submit = async (e) => {
    e.preventDefault(); setErr(null)
    if (missing) return setErr(`Bitte alle Aussagen bewerten (${missing} fehlen).`)
    const { error } = await supabase.rpc('puls_submit', { p_token: token, p_answers: answers, p_comments: comments })
    if (error) return setErr(error.message)
    setDone(true)
  }
  const Shell = ({ children }) => (
    <div className="min-h-screen bg-cream"><div className="bg-forest px-4 py-5 text-white"><div className="mx-auto max-w-2xl"><div className="eyebrow !text-gold">Emmenpark AG · Teampuls</div><div className="font-serif text-2xl font-bold">{data?.run?.title ?? 'Pulsbefragung'}</div></div></div>
      <div className="mx-auto max-w-2xl p-4 md:p-6">{children}</div></div>
  )
  if (data === undefined) return <Shell><p className="text-inkSoft">Lade …</p></Shell>
  if (data === null) return <Shell><div className="card p-5"><h2 className="font-bold text-forest">Diese Befragung ist nicht (mehr) offen.</h2><p className="mt-2 text-sm text-inkSoft">Der Link ist abgelaufen oder die Befragung wurde geschlossen.</p></div></Shell>
  if (done) return <Shell><div className="card p-5"><h2 className="font-bold text-forest">Danke – deine Antworten sind gespeichert.</h2><p className="mt-2 text-sm text-inkSoft">Anonym und nicht nachverfolgbar. Die Resultate schaut das Team gemeinsam an.</p></div></Shell>
  let lastCat = null
  return (
    <Shell>
      <div className="card mb-4 p-4 text-sm"><p>{data.run.intro || 'Dieser Puls dauert etwa fünf Minuten und ist anonym.'}</p><p className="mt-2 text-xs text-inkSoft">Anonym: Es wird weder Name noch E-Mail noch Gerät gespeichert. Resultate erscheinen erst ab mehreren Antworten und nur als Gesamtbild.</p></div>
      <form onSubmit={submit} className="space-y-3">
        {items.map((i) => {
          const head = i.category !== lastCat; lastCat = i.category
          return (
            <div key={i.id}>
              {head && <div className="eyebrow mt-4 mb-1">{i.category}</div>}
              <div className="card p-4">
                <div className="text-sm font-semibold">{i.text}</div>
                {i.type === 'scale' ? (
                  <>
                    <div className={`mt-3 grid gap-1 ${fmax === 10 ? 'grid-cols-10' : 'grid-cols-5'}`}>
                      {range(fmax).map((v) => <button type="button" key={v} onClick={() => setAnswers({ ...answers, [i.id]: v })} className={`rounded-md border px-1 py-2 text-xs ${answers[i.id] === v ? 'border-forest bg-forest text-white' : 'border-sand bg-white text-ink hover:bg-cream'}`}><div className="text-base font-bold">{v}</div><div className="hidden sm:block">{scaleLabel(v, fmax)}</div></button>)}
                    </div>
                    {i.followup && <div className="mt-3"><div className="text-xs font-semibold text-goldSoft">{FOLLOWUP}</div><textarea className="mt-1" rows={2} value={comments[i.id] ?? ''} onChange={(e) => setComments({ ...comments, [i.id]: e.target.value })} placeholder="konkret, aus deiner Erfahrung – optional" /></div>}
                  </>
                ) : <textarea className="mt-2" rows={3} value={comments[i.id] ?? ''} onChange={(e) => setComments({ ...comments, [i.id]: e.target.value })} placeholder="optional" />}
              </div>
            </div>
          )
        })}
        {err && <div className="rounded bg-red-50 p-2 text-sm text-red-800">{err}</div>}
        <button className="btn-primary w-full justify-center py-3">Antworten anonym absenden</button>
      </form>
    </Shell>
  )
}
