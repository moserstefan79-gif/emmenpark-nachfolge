import { useEffect, useState } from 'react'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { useTable, fmtDate } from '../lib/db'
import { PageHeader, Card, Modal, EntityForm, Empty, Stat, JsonList } from '../components/ui'
import { FIELDS, FIELD, sector, labelPos } from '../lib/wertetarget'
import QRCode from 'qrcode'

/**
 * Werkstatt: interaktive Workshop-Bausteine – Wertetarget, Punkte verteilen, Geschichten sammeln.
 * Teilnahme anonym per Link/QR (Route /w/<token>), Resultate live aggregiert, Workshop-Modus für den Beamer.
 */
const KINDS = { wertetarget: 'Wertetarget', voting: 'Punkte verteilen', geschichten: 'Geschichten sammeln' }
const KIND_HINT = {
  wertetarget: 'Jede Person wählt ihre drei Top-Werte im Kreis der sechs Bedürfnisfelder. Das Gesamtbild zeigt, wo das Team steht – und wo es für eine neue Aufgabe fehlt (Permantier).',
  voting: 'Optionen erfassen, alle verteilen ihre Punkte vom Handy, Rangliste live. Für Handlungsfelder (PS-Methode Phase 4), Stärken, strategische Optionen.',
  geschichten: 'Erzählanlässe vorgeben, Mitarbeitende reichen ihre Geschichte ein und ordnen sie einem Bedürfnisfeld zu. Die Werte stecken in den Geschichten.',
}

export default function Werkstatt() {
  const { profile, isGast } = useAuth()
  const ws = useTable('ws_sessions', { order: { column: 'created_at', ascending: false } })
  const [sel, setSel] = useState(null)
  const [edit, setEdit] = useState(null)
  const session = ws.rows.find((s) => s.id === sel) ?? ws.rows[0]
  const fields = [
    { name: 'kind', label: 'Art', type: 'select', required: true, half: true, options: KINDS },
    { name: 'status', label: 'Status', type: 'select', half: true, options: { offen: 'offen', geschlossen: 'geschlossen' } },
    { name: 'title', label: 'Titel', type: 'text', required: true },
    { name: 'intro', label: 'Einleitung für die Teilnehmenden', type: 'textarea', rows: 3 },
    { name: '_points', label: 'Punkte bzw. Werte pro Person', type: 'number', half: true, hint: 'Voting: Punkte · Wertetarget: Anzahl Werte (Standard 3)' },
  ]
  return (
    <div>
      <PageHeader eyebrow="Workshop-Bausteine" title="Werkstatt"
        intro="Interaktive Bausteine für Klausur, Werteprozess und Retros: Teilnahme anonym per Link oder QR-Code ohne Login, Resultate sofort als Gesamtbild. Im Workshop-Modus auf dem Beamer zeigen, auf dem Handy mitmachen."
        actions={!isGast && <button className="btn-gold" onClick={() => setEdit({ kind: 'voting', status: 'offen', settings: {}, created_by: profile?.id, _points: 3 })}>+ Werkstatt</button>} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-3">
          <Card eyebrow="Werkstätten" title="Sessions">
            {ws.rows.length ? ws.rows.map((s) => (
              <button key={s.id} onClick={() => setSel(s.id)} className={`block w-full border-b border-sand/70 py-2 text-left text-sm hover:bg-cream ${session?.id === s.id ? 'bg-cream' : ''}`}>
                <div className="flex justify-between gap-2"><span className="font-semibold">{s.title}</span><span className={`chip ${s.status === 'offen' ? 'bg-gold/30' : 'bg-sand'}`}>{s.status}</span></div>
                <div className="text-xs text-inkSoft">{KINDS[s.kind]} · {fmtDate(s.created_at)}</div>
              </button>
            )) : <Empty>Noch keine Werkstatt.</Empty>}
          </Card>
          <Card eyebrow="So geht es" title="Ablauf im Raum">
            <ol className="list-decimal space-y-1 pl-4 text-sm">
              <li>Werkstatt anlegen, auf «offen» stellen, Optionen bzw. Anlässe erfassen.</li>
              <li>Workshop-Modus öffnen: QR-Code an die Wand, alle scannen mit dem Handy.</li>
              <li>Zwei bis fünf Minuten ausfüllen; die Anzeige aktualisiert sich alle paar Sekunden.</li>
              <li>Gemeinsam auf das Gesamtbild schauen und sprechen – das Tool liefert den Anlass, nicht das Ergebnis.</li>
              <li>Danach schliessen; Resultate bleiben für den Review erhalten.</li>
            </ol>
          </Card>
        </div>
        <div className="lg:col-span-2">
          {session ? <SessionDetail session={session} readOnly={isGast} onEdit={() => setEdit({ ...session, _points: session.settings?.points ?? session.settings?.values ?? 3 })} onChanged={ws.reload} /> : <Card><Empty>Werkstatt wählen oder anlegen.</Empty></Card>}
        </div>
      </div>
      <Modal open={!!edit} title="Werkstatt" onClose={() => setEdit(null)}>
        {edit && <>
          <p className="mb-3 text-sm text-inkSoft">{KIND_HINT[edit.kind]}</p>
          <EntityForm fields={fields} initial={edit} onSubmit={async (v) => { const n = Number(v._points) || 3; const settings = v.kind === 'voting' ? { points: n } : v.kind === 'wertetarget' ? { values: n } : {}; const r = await ws.save({ ...v, settings }); setEdit(null); setSel(r.id) }} onDelete={async (id) => { if (!confirm('Werkstatt mit allen Beiträgen löschen?')) return; await ws.remove(id); setEdit(null) }} />
        </>}
      </Modal>
    </div>
  )
}

function SessionDetail({ session, onEdit, onChanged, readOnly = false }) {
  const items = useTable('ws_items', { order: { column: 'nr' }, filter: (q) => q.eq('session_id', session.id), deps: [session.id] })
  const [res, setRes] = useState(null)
  const [editI, setEditI] = useState(null)
  const link = `${window.location.origin}/w/${session.token}`
  const load = async () => { const { data, error } = await supabase.rpc('ws_results', { p_session_id: session.id }); setRes(error ? { error: error.message } : data) }
  useEffect(() => { load(); const t = setInterval(load, session.status === 'offen' ? 6000 : 60000); return () => clearInterval(t) }, [session.id, session.status]) // eslint-disable-line
  const toggle = async () => { await supabase.from('ws_sessions').update({ status: session.status === 'offen' ? 'geschlossen' : 'offen' }).eq('id', session.id); onChanged?.() }
  const iFields = [{ name: 'nr', label: 'Nr.', type: 'number', half: true }, { name: 'text', label: session.kind === 'geschichten' ? 'Erzählanlass' : 'Option', type: 'text', required: true }, { name: 'hint', label: 'Hinweis', type: 'text' }, { name: 'active', label: 'Aktiv', type: 'checkbox', half: true }]
  return (
    <div className="space-y-4">
      <Card eyebrow={KINDS[session.kind]} title={session.title} actions={<div className="flex gap-1"><a className="btn-gold text-xs" href={`/workshop/${session.id}`} target="_blank" rel="noreferrer">Workshop-Modus</a>{!readOnly && <><button className="btn-ghost text-xs" onClick={onEdit}>Bearbeiten</button><button className="btn-ghost text-xs" onClick={toggle}>{session.status === 'offen' ? 'Schliessen' : 'Öffnen'}</button></>}</div>}>
        <p className="mb-2 text-sm text-inkSoft">{session.intro}</p>
        <div className="rounded-lg bg-cream p-3 text-sm">
          <div className="eyebrow">Teilnahme-Link (anonym, kein Login)</div>
          <div className="mt-1 flex flex-wrap items-center gap-2"><code className="rounded bg-white px-2 py-1 text-xs">{link}</code><button className="btn-ghost text-xs" onClick={() => navigator.clipboard?.writeText(link)}>Kopieren</button><a className="btn-ghost text-xs" href={link} target="_blank" rel="noreferrer">Öffnen</a></div>
        </div>
      </Card>
      {session.kind !== 'wertetarget' && (
        <Card eyebrow={session.kind === 'geschichten' ? 'Erzählanlässe' : 'Optionen'} title={`${items.rows.filter((i) => i.active).length} aktiv`} actions={!readOnly && <button className="btn-ghost text-xs" onClick={() => setEditI({ session_id: session.id, nr: items.rows.length + 1, active: true })}>+ Eintrag</button>}>
          {items.rows.map((i) => <button key={i.id} onClick={() => !readOnly && setEditI(i)} className={`block w-full border-b border-sand/70 py-1.5 text-left text-sm hover:bg-cream ${!i.active ? 'opacity-50 line-through' : ''}`}><span className="font-semibold text-goldSoft">{i.nr}.</span> {i.text}{i.hint && <span className="ml-2 text-xs text-inkSoft">{i.hint}</span>}</button>)}
          {!items.rows.length && <Empty>Noch keine Einträge.</Empty>}
        </Card>
      )}
      <Card eyebrow={`${res?.n ?? 0} Beiträge`} title="Resultat (live)">
        {!res ? <Empty>Lade …</Empty> : res.error ? <Empty>{res.error}</Empty> : <Results res={res} items={items.rows} />}
      </Card>
      <Modal open={!!editI} title="Eintrag" onClose={() => setEditI(null)}>{editI && <EntityForm fields={iFields} initial={editI} onSubmit={async (v) => { await items.save(v); setEditI(null) }} onDelete={async (id) => { await items.remove(id); setEditI(null) }} />}</Modal>
    </div>
  )
}

/** Resultat-Darstellung je Art (auch im Workshop-Modus verwendet) */
export function Results({ res, items = [], big = false }) {
  if (!res || !res.n) return <Empty>Noch keine Beiträge.</Empty>
  if (res.kind === 'wertetarget') return <TargetChart fields={res.fields} labels={res.labels} big={big} />
  if (res.kind === 'voting') {
    const max = Math.max(1, ...res.items.map((i) => i.points))
    return <div className="space-y-2">{res.items.map((i, k) => (
      <div key={i.item_id} className={big ? 'text-xl' : 'text-sm'}>
        <div className="flex justify-between"><span><span className="mr-2 font-semibold text-goldSoft">{k + 1}.</span>{i.text}</span><span className="font-semibold">{i.points}</span></div>
        <div className={`mt-1 overflow-hidden rounded-full bg-sand ${big ? 'h-4' : 'h-2'}`}><div className="h-full bg-forest" style={{ width: `${(i.points / max) * 100}%` }} /></div>
      </div>))}</div>
  }
  const name = (id) => items.find((i) => i.id === id)?.text
  return (
    <div>
      {Object.keys(res.fields ?? {}).length > 0 && <div className="mb-3 flex flex-wrap gap-1">{FIELDS.map((f) => res.fields[f.key] ? <span key={f.key} className="chip text-white" style={{ background: f.color }}>{f.short}: {res.fields[f.key]}</span> : null)}</div>}
      <div className={`grid gap-3 ${big ? 'md:grid-cols-2' : ''}`}>{res.stories.map((s, k) => (
        <div key={k} className="rounded-lg border border-sand bg-white p-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-inkSoft">{s.item_id && <span className="chip bg-sand">{name(s.item_id) ?? 'Geschichte'}</span>}{s.field && FIELD[s.field] && <span className="chip text-white" style={{ background: FIELD[s.field].color }}>{FIELD[s.field].short}</span>}</div>
          {s.title && <div className="mt-1 font-semibold">{s.title}</div>}
          <p className={`mt-1 whitespace-pre-line ${big ? 'text-base' : 'text-sm'}`}>{s.text}</p>
        </div>))}</div>
    </div>
  )
}

/** Wertetarget-Heatmap: Sektoren nach Häufigkeit eingefärbt, häufigste Wertbegriffe daneben */
export function TargetChart({ fields = {}, labels = [], big = false, selectable = false, selected = [], onSelect }) {
  const max = Math.max(1, ...Object.values(fields).map(Number))
  const cx = 160, cy = 160
  return (
    <div className={`grid gap-4 ${big ? 'md:grid-cols-2' : 'md:grid-cols-5'}`}>
      <svg viewBox="0 0 320 320" className={`w-full ${big ? '' : 'md:col-span-2'} max-w-md`}>
        {FIELDS.map((f, i) => { const n = Number(fields[f.key] ?? 0); const sel = selected.includes(f.key); return (
          <g key={f.key} onClick={() => selectable && onSelect?.(f.key)} style={{ cursor: selectable ? 'pointer' : 'default' }}>
            <path d={sector(i, cx, cy, 34, 150)} fill={f.color} opacity={selectable ? (sel ? 0.95 : 0.35) : 0.2 + 0.75 * (n / max)} stroke="#fff" strokeWidth="2" />
            {(() => { const [x, y] = labelPos(i, cx, cy, 100); return <>
              <text x={x} y={y - (n && !selectable ? 6 : 0)} fontSize="11" fontWeight="700" textAnchor="middle" fill="#fff" style={{ pointerEvents: 'none' }}>{f.short}</text>
              {n > 0 && !selectable && <text x={x} y={y + 12} fontSize="13" fontWeight="700" textAnchor="middle" fill="#fff" style={{ pointerEvents: 'none' }}>{n}</text>}
            </> })()}
          </g>) })}
        <circle cx={cx} cy={cy} r="32" fill="#F2EFE6" />
        <text x={cx} y={cy + 4} fontSize="9" textAnchor="middle" fill="#5B6660">Werte</text>
      </svg>
      {!selectable && <div className={`${big ? '' : 'md:col-span-3'} text-sm`}>
        <div className="eyebrow mb-1">Genannte Werte</div>
        <div className="flex flex-wrap gap-1">{labels.slice(0, 40).map((l, k) => <span key={k} className={`chip text-white ${big ? 'text-base' : ''}`} style={{ background: FIELD[l.field]?.color ?? '#999' }}>{l.label}{l.n > 1 ? ` ×${l.n}` : ''}</span>)}</div>
        <p className="mt-3 text-xs text-inkSoft">Gegenüberliegende Felder sind Gegenpole. Ballen sich die Werte unten (Sicherheit, Zugehörigkeit, Beitrag), ist das Team auf Stabilität gebaut – für Innovation braucht es dann bewusst Menschen oder Rollen aus der oberen Hälfte.</p>
      </div>}
    </div>
  )
}

/** Workshop-Modus: Vollbild ohne Seitenleiste – QR-Code, Titel, Live-Resultat (Route /workshop/:id, nur Mitglieder) */
export function WorkshopMode({ id }) {
  const [session, setSession] = useState(null)
  const [items, setItems] = useState([])
  const [res, setRes] = useState(null)
  const [qr, setQr] = useState(null)
  const [showRes, setShowRes] = useState(true)
  useEffect(() => {
    supabase.from('ws_sessions').select('*').eq('id', id).single().then(({ data }) => { setSession(data); if (data) QRCode.toDataURL(`${window.location.origin}/w/${data.token}`, { width: 360, margin: 1, color: { dark: '#1F3D32', light: '#FFFFFF' } }).then(setQr) })
    supabase.from('ws_items').select('*').eq('session_id', id).order('nr').then(({ data }) => setItems(data ?? []))
  }, [id])
  useEffect(() => { if (!session) return; const load = async () => { const { data } = await supabase.rpc('ws_results', { p_session_id: id }); setRes(data) }; load(); const t = setInterval(load, 5000); return () => clearInterval(t) }, [id, session])
  if (!session) return <div className="flex min-h-screen items-center justify-center bg-cream text-inkSoft">Lade …</div>
  const link = `${window.location.origin}/w/${session.token}`
  return (
    <div className="min-h-screen bg-cream">
      <div className="flex items-center justify-between bg-forest px-8 py-4 text-white">
        <div><div className="eyebrow !text-gold">Emmenpark AG · Werkstatt · {KINDS[session.kind]}</div><div className="font-serif text-3xl font-bold">{session.title}</div></div>
        <div className="flex items-center gap-3 text-sm"><span className="rounded-full bg-white/10 px-3 py-1">{res?.n ?? 0} Beiträge</span><button className="rounded-md border border-white/30 px-3 py-1" onClick={() => setShowRes(!showRes)}>{showRes ? 'Resultat ausblenden' : 'Resultat zeigen'}</button><a className="rounded-md border border-white/30 px-3 py-1" href="/gl/werkstatt">Schliessen</a></div>
      </div>
      <div className="grid gap-8 p-8 lg:grid-cols-3">
        <div className="card p-6 text-center">
          {qr && <img src={qr} alt="QR-Code" className="mx-auto w-full max-w-xs" />}
          <div className="mt-3 text-lg font-semibold text-forest">Mitmachen: QR scannen</div>
          <div className="mt-1 break-all text-xs text-inkSoft">{link}</div>
          <p className="mt-4 text-sm">{session.intro}</p>
        </div>
        <div className="card p-6 lg:col-span-2">
          {showRes ? <Results res={res} items={items} big /> : <div className="flex h-full min-h-[300px] items-center justify-center text-2xl text-inkSoft">Resultat erscheint, wenn alle abgegeben haben.</div>}
        </div>
      </div>
    </div>
  )
}

/** Öffentliches Formular (Route /w/:token) */
export function WerkstattForm({ token }) {
  const [data, setData] = useState(undefined)
  const [done, setDone] = useState(false)
  const [err, setErr] = useState(null)
  useEffect(() => { supabase.rpc('ws_get', { p_token: token }).then(({ data }) => setData(data ?? null)) }, [token])
  const Shell = ({ children }) => (
    <div className="min-h-screen bg-cream"><div className="bg-forest px-4 py-5 text-white"><div className="mx-auto max-w-2xl"><div className="eyebrow !text-gold">Emmenpark AG · Werkstatt</div><div className="font-serif text-2xl font-bold">{data?.session?.title ?? 'Werkstatt'}</div></div></div>
      <div className="mx-auto max-w-2xl p-4 md:p-6">{children}</div></div>
  )
  if (data === undefined) return <Shell><p className="text-inkSoft">Lade …</p></Shell>
  if (data === null) return <Shell><div className="card p-5"><h2 className="font-bold text-forest">Diese Werkstatt ist nicht (mehr) offen.</h2></div></Shell>
  if (done) return <Shell><div className="card p-5"><h2 className="font-bold text-forest">Danke – dein Beitrag ist drin.</h2><p className="mt-2 text-sm text-inkSoft">Anonym und nicht nachverfolgbar. Das Gesamtbild schauen wir gemeinsam an.</p><button className="btn-ghost mt-3 text-xs" onClick={() => setDone(false)}>Noch einen Beitrag</button></div></Shell>
  const submit = async (payload) => { setErr(null); const { error } = await supabase.rpc('ws_submit', { p_token: token, p_payload: payload }); if (error) return setErr(error.message); setDone(true) }
  const s = data.session
  return (
    <Shell>
      <div className="card mb-4 p-4 text-sm"><p>{s.intro}</p><p className="mt-2 text-xs text-inkSoft">Anonym: weder Name noch E-Mail noch Gerät werden gespeichert.</p></div>
      {s.kind === 'wertetarget' && <TargetForm max={s.settings?.values ?? 3} onSubmit={submit} />}
      {s.kind === 'voting' && <VotingForm items={data.items} max={s.settings?.points ?? 3} onSubmit={submit} />}
      {s.kind === 'geschichten' && <StoryForm items={data.items} onSubmit={submit} />}
      {err && <div className="mt-3 rounded bg-red-50 p-2 text-sm text-red-800">{err}</div>}
    </Shell>
  )
}

function TargetForm({ max, onSubmit }) {
  const [field, setField] = useState(null)
  const [vals, setVals] = useState([])   // [{field,label}]
  const [custom, setCustom] = useState('')
  const add = (label) => { if (vals.length >= max || vals.some((v) => v.label === label)) return; setVals([...vals, { field, label }]); setCustom('') }
  return (
    <div className="space-y-3">
      <div className="card p-4"><div className="text-sm font-semibold">1 · Tippe auf ein Bedürfnisfeld, 2 · wähle darin einen Wert – bis du {max} Werte hast.</div>
        <TargetChart selectable selected={field ? [field] : []} onSelect={setField} />
        {field && <div className="mt-2">
          <div className="eyebrow mb-1">{FIELD[field].label}</div>
          <div className="flex flex-wrap gap-1">{FIELD[field].values.map((v) => <button type="button" key={v} onClick={() => add(v)} className="rounded-md border border-sand bg-white px-2 py-1 text-sm hover:bg-cream">{v}</button>)}</div>
          <div className="mt-2 flex gap-2"><input placeholder="eigener Wert …" value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={40} /><button type="button" className="btn-ghost text-xs" onClick={() => custom.trim() && add(custom.trim())}>Hinzufügen</button></div>
        </div>}
      </div>
      <div className="card p-4"><div className="eyebrow mb-1">Meine Werte ({vals.length}/{max})</div>
        <div className="flex flex-wrap gap-1">{vals.map((v, k) => <button type="button" key={k} onClick={() => setVals(vals.filter((_, j) => j !== k))} className="chip text-white" style={{ background: FIELD[v.field].color }}>{v.label} ×</button>)}{!vals.length && <span className="text-sm text-inkSoft">noch keine</span>}</div>
        <button className="btn-primary mt-3 w-full justify-center py-3" disabled={!vals.length} onClick={() => onSubmit({ values: vals })}>Anonym absenden</button>
      </div>
    </div>
  )
}

function VotingForm({ items, max, onSubmit }) {
  const [votes, setVotes] = useState({})
  const used = Object.values(votes).reduce((a, b) => a + b, 0)
  return (
    <div className="space-y-2">
      <div className="card p-3 text-sm"><b>{max - used}</b> von {max} Punkten übrig</div>
      {items.map((i) => (
        <div key={i.id} className="card flex items-center justify-between gap-3 p-3">
          <div><div className="text-sm font-semibold">{i.text}</div>{i.hint && <div className="text-xs text-inkSoft">{i.hint}</div>}</div>
          <div className="flex items-center gap-2"><button type="button" className="btn-ghost" onClick={() => setVotes({ ...votes, [i.id]: Math.max(0, (votes[i.id] ?? 0) - 1) })}>−</button><span className="w-6 text-center font-bold">{votes[i.id] ?? 0}</span><button type="button" className="btn-ghost" disabled={used >= max} onClick={() => setVotes({ ...votes, [i.id]: (votes[i.id] ?? 0) + 1 })}>+</button></div>
        </div>))}
      <button className="btn-primary w-full justify-center py-3" disabled={!used} onClick={() => onSubmit({ votes: Object.fromEntries(Object.entries(votes).filter(([, v]) => v > 0)) })}>Anonym absenden</button>
    </div>
  )
}

function StoryForm({ items, onSubmit }) {
  const [item, setItem] = useState(items[0]?.id ?? null)
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [field, setField] = useState('')
  return (
    <div className="space-y-3">
      {items.length > 0 && <div className="card p-4"><label>Erzählanlass</label><select value={item ?? ''} onChange={(e) => setItem(e.target.value)}>{items.map((i) => <option key={i.id} value={i.id}>{i.text}{i.hint ? ` – ${i.hint}` : ''}</option>)}</select></div>}
      <div className="card p-4"><label>Titel (optional)</label><input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} />
        <label className="mt-3">Deine Geschichte</label><textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder="Was ist passiert? Wer war beteiligt? Warum ist das typisch für uns?" />
        <label className="mt-3">Welches Bedürfnis steckt für dich darin? (optional)</label>
        <div className="flex flex-wrap gap-1">{FIELDS.map((f) => <button type="button" key={f.key} onClick={() => setField(field === f.key ? '' : f.key)} className={`chip ${field === f.key ? 'text-white' : 'bg-sand'}`} style={field === f.key ? { background: f.color } : {}}>{f.short}</button>)}</div>
      </div>
      <button className="btn-primary w-full justify-center py-3" disabled={text.trim().length < 10} onClick={() => onSubmit({ item_id: item, title, text, field })}>Anonym absenden</button>
    </div>
  )
}
