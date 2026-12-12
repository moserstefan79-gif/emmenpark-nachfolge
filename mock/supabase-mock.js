// Nur für lokale Sichtprüfung: minimaler In-Memory-Ersatz für @supabase/supabase-js
import seed from './data.json'

const db = JSON.parse(JSON.stringify(seed))
// Puls-Mockdaten
const TPL='t-1'; const CATS=['Psychologische Sicherheit','Wohlbefinden','Zusammenarbeit','Führung','Nachfolge']
db.puls_templates=[{id:TPL,title:'Teampuls Emmenpark (Entwurf)',description:'Kurzer Puls, ca. 5 Minuten, anonym.',active:true,scale_max:5}]
db.puls_items=Array.from({length:12},(_,k)=>({id:'i-'+(k+1),template_id:TPL,nr:k+1,category:CATS[Math.floor(k/2.5)]??'Nachfolge',text:'Beispielaussage Nr. '+(k+1)+' zur Zusammenarbeit im Team.',type:'scale',reverse:k===11,active:true,source:k<4?'angelehnt an Edmondson (1999)':null}))
db.puls_items.push({id:'i-13',template_id:TPL,nr:13,category:'Freitext',text:'Was sollten wir beibehalten?',type:'text',reverse:false,active:true})
db.puls_runs=[{id:'r-1',template_id:TPL,title:'Teampuls Q2 2027',target_group:'GL',token:'abcdef123456789012',opens_at:'2027-05-01',closes_at:'2027-05-15',status:'offen',min_responses:5,intro:'Dieser Puls dauert etwa fünf Minuten und ist anonym.'},
 {id:'r-0',template_id:TPL,title:'Teampuls Q1 2027',target_group:'GL',token:'zzz',opens_at:'2027-02-01',status:'geschlossen',min_responses:5}]
db.puls_templates.push({id:'t-2',title:'Unternehmer-Check (6 Aspekte)',description:'Sechs Aspekte, Skala 1–10, mit Folgefrage.',active:true,scale_max:10})
;['Menschen','Vision','Daten','Prozesse','Umsetzung','Probleme & Themen'].forEach((c,k)=>db.puls_items.push({id:'u-'+(k+1),template_id:'t-2',nr:k+1,category:c,text:'Aspekt '+c+' – Beispielaussage.',type:'scale',reverse:false,followup:true,active:true}))
db.puls_runs.push({id:'r-2',template_id:'t-2',title:'Unternehmer-Check 2027',target_group:'GL',token:'bbbbbb123456789012',opens_at:'2027-06-01',status:'offen',min_responses:5})
db.puls_responses=[]
db.strat_steps=[['1.1',1,'Initialisierung','Leitbild','K 6'],['1.2',1,'Initialisierung','Geschäfte definieren','K 7'],['2.1',2,'Analyse Gesamtebene','Globales Umfeld','K 9'],['2.3',2,'Analyse Gesamtebene','Diagnose','K 11'],['3.1',3,'Gesamtstrategie','Optionen','K 12'],['4.1',4,'Analyse Geschäft','Erfolgsfaktoren','K 16'],['5.3',5,'Geschäftsstrategie','Formulierung','K 24'],['6.3',6,'Finalisierung','BSC','K 28']].map((x,k)=>({id:'st-'+k,nr:x[0],step:x[1],step_title:x[2],title:x[3],chapter:x[4],level:'gesamt',tools:'Tool',hint:'Hinweis',status:k<2?'erledigt':k==2?'in_arbeit':'offen',sort:k}))
db.strat_businesses=[{id:'b-1',name:'Gastronomie 1881 Kantine',art:'geschaeftsbereich',angebot:'Mittag',markt:'Standort',stossrichtung:'halten',markt_attraktivitaet:2,wettbewerbsstaerke:4,umsatz_anteil_pct:45,sort:1,active:true},{id:'b-2',name:'Events',art:'geschaeftsbereich',angebot:'Anlässe',markt:'Region',stossrichtung:'ausbauen',markt_attraktivitaet:4,wettbewerbsstaerke:3,umsatz_anteil_pct:35,sort:2,active:true},{id:'b-3',name:'Catering',art:'geschaeftsbereich',angebot:'Ausser Haus',markt:'Firmen',stossrichtung:'ausbauen',sort:3,active:true}]
db.strat_analyses=[{id:'a-1',kind:'swot',business_id:null,title:'SWOT Emmenpark AG',content:{'Stärken':[{text:'Standort',gewicht:'3'}]},summary:'Personenabhängigkeit.',visibility:'gl',updated_at:'2027-04-30'}]
db.strat_options=[{id:'o-1',business_id:null,title:'Fokus Kantine & Catering',grundidee:'Kernkompetenz Küche.',stossrichtungen:[{geschaeft:'Gastronomie 1881 Kantine',richtung:'halten'},{geschaeft:'Events',richtung:'halten'},{geschaeft:'Catering',richtung:'ausbauen'}],vorteile:'Tragbar ohne Inhaber',nachteile:'Wachstum begrenzt',bewertung:4,chosen:true,sort:1}]
db.strat_goals=[{id:'g-1',business_id:null,category:'finanzen',text:'EBITA-Marge 8 %',messgroesse:'EBITA %',ist:'6.7',zielwert:'8',horizont:'2030',bsc:'finanzen',zwischenziele:[{jahr:'2028',wert:'7.2'}],sort:1}]
db.strat_projects=[]
db.profiles.push({id:'user-gast',user_id:'user-gast',email:'noemi.balsiger@emmenpark.ch',full_name:'Noemi Balsiger',role:'gast',gremium:'Gast',active:true,sort:999})
db.ws_sessions=[{id:'ws-1',kind:'wertetarget',title:'Wertetarget Emmenpark',intro:'Drei Werte wählen.',token:'cccccc123456789012',status:'offen',settings:{values:3},created_at:'2027-05-01'},{id:'ws-2',kind:'voting',title:'Handlungsfelder',intro:'Drei Punkte.',token:'dddddd123456789012',status:'offen',settings:{points:3},created_at:'2027-04-30'},{id:'ws-3',kind:'geschichten',title:'Zehn Geschichten',intro:'Erzähl.',token:'eeeeee123456789012',status:'offen',settings:{},created_at:'2027-04-29'}]
db.ws_items=[{id:'wi-1',session_id:'ws-2',nr:1,text:'Delegation',active:true},{id:'wi-2',session_id:'ws-2',nr:2,text:'Kommunikation',active:true},{id:'wi-3',session_id:'ws-3',nr:1,text:'Gästegeschichte',hint:'Ein Gast',active:true}]
db.ws_entries=[{session_id:'ws-1',payload:{values:[{field:'sicherheit',label:'Ordnung'},{field:'zugehoerigkeit',label:'Familie'},{field:'beitrag',label:'Fairness'}]}},{session_id:'ws-1',payload:{values:[{field:'sicherheit',label:'Ordnung'},{field:'wachstum',label:'Neugier'}]}},{session_id:'ws-2',payload:{votes:{'wi-1':2,'wi-2':1}}},{session_id:'ws-3',payload:{title:'Der Apéro',text:'Ein Gast kam zu spät und wir haben trotzdem alles frisch gemacht.',item_id:'wi-3',field:'beitrag'}}]
function wsResults(id){ const s=db.ws_sessions.find(x=>x.id===id); const es=db.ws_entries.filter(e=>e.session_id===id); let r={}
  if(s.kind==='wertetarget'){ const f={}, l={}; es.forEach(e=>e.payload.values.forEach(v=>{f[v.field]=(f[v.field]||0)+1; const k=v.label+'|'+v.field; l[k]=(l[k]||0)+1})); r={fields:f,labels:Object.entries(l).map(([k,n])=>({label:k.split('|')[0],field:k.split('|')[1],n})).sort((a,b)=>b.n-a.n)} }
  else if(s.kind==='voting'){ const p={}; es.forEach(e=>Object.entries(e.payload.votes).forEach(([k,v])=>p[k]=(p[k]||0)+v)); r={items:db.ws_items.filter(i=>i.session_id===id&&i.active).map(i=>({item_id:i.id,nr:i.nr,text:i.text,points:p[i.id]||0})).sort((a,b)=>b.points-a.points)} }
  else { const f={}; es.forEach(e=>e.payload.field&&(f[e.payload.field]=(f[e.payload.field]||0)+1)); r={stories:es.map(e=>e.payload),fields:f} }
  return {...r,n:es.length,kind:s.kind} }
db.strat_overall=[{id:'ov-1',planungsperiode:'2027–2030',status:'entwurf',oberste_ziele:'Eigenständigkeit.'}]
for (let r=0;r<6;r++){ const a={}; db.puls_items.filter(i=>i.template_id==='t-2').forEach(i=>a[i.id]=1+((r*3+i.nr*2)%10)); db.puls_responses.push({run_id:'r-2',answers:a,comments:{'u-2':'Strategie einmal pro Quartal in der GL erklären.'}}) }
for (let r=0;r<6;r++){ const a={}; db.puls_items.filter(i=>i.type==='scale').forEach(i=>a[i.id]=1+((r*3+i.nr)%5)); db.puls_responses.push({run_id:'r-1',answers:a,comments:{'i-13':'Die kurzen Dienstags-Briefings.'}}) }
for (let r=0;r<5;r++){ const a={}; db.puls_items.filter(i=>i.type==='scale').forEach(i=>a[i.id]=1+((r*2+i.nr)%5)); db.puls_responses.push({run_id:'r-0',answers:a,comments:{}}) }
function pulsResults(run_id){ const run=db.puls_runs.find(r=>r.id===run_id); const rs=db.puls_responses.filter(r=>r.run_id===run_id); if(rs.length<run.min_responses) return {n:rs.length,min:run.min_responses,locked:true}
  const items=db.puls_items.filter(i=>i.template_id===run.template_id&&i.type==='scale').map(i=>{const max=db.puls_templates.find(t=>t.id===run.template_id)?.scale_max??5; const vals=rs.map(r=>i.reverse?max+1-r.answers[i.id]:r.answers[i.id]); const dist={}; vals.forEach(v=>dist[v]=(dist[v]||0)+1); return {item_id:i.id,nr:i.nr,category:i.category,text:i.text,reverse:i.reverse,mean:(vals.reduce((a,b)=>a+b,0)/vals.length).toFixed(2),n:vals.length,dist}})
  const comments=rs.flatMap(r=>Object.entries(r.comments).filter(([,v])=>v).map(([k,v])=>({item_id:k,text:v}))); return {n:rs.length,min:run.min_responses,locked:false,scale_max:db.puls_templates.find(t=>t.id===run.template_id)?.scale_max??5,items,comments} }
const me = db.profiles.find((p) => p.email === 'moser.stefan79@gmail.com')
const USER = { id: 'user-1', email: me.email }
me.user_id = USER.id
let session = JSON.parse(localStorage.getItem('mock-session') || 'null')
const listeners = []

class Q {
  constructor(table) { this.table = table; this.filters = []; this.orders = []; this.op = 'select'; this.payload = null; this._single = false }
  select() { if (this.op === 'select') this.op = 'select'; return this }
  eq(k, v) { this.filters.push((r) => r[k] === v); return this }
  in(k, arr) { this.filters.push((r) => arr.includes(r[k])); return this }
  is(k, v) { this.filters.push((r) => r[k] === v); return this }
  neq(k, v) { this.filters.push((r) => r[k] !== v); return this }
  lt(k, v) { this.filters.push((r) => r[k] < v); return this }
  limit(n) { this._limit = n; return this }
  order(col, { ascending = true } = {}) { this.orders.push([col, ascending]); return this }
  maybeSingle() { this._single = 'maybe'; return this }
  single() { this._single = true; return this }
  insert(p) { this.op = 'insert'; this.payload = p; return this }
  update(p) { this.op = 'update'; this.payload = p; return this }
  upsert(p) { this.op = 'upsert'; this.payload = p; return this }
  delete() { this.op = 'delete'; return this }
  _rows() { let rows = (db[this.table] ?? []).filter((r) => this.filters.every((f) => f(r))); for (const [c, a] of this.orders.reverse()) rows.sort((x, y) => (x[c] > y[c] ? 1 : x[c] < y[c] ? -1 : 0) * (a ? 1 : -1)); return rows }
  then(res) {
    let data = null, error = null
    if (this.op === 'select') { let rows = this._rows(); if (this._limit) rows = rows.slice(0, this._limit); data = this._single ? rows[0] ?? null : rows }
    if (this.op === 'insert') { const row = { id: crypto.randomUUID(), ...this.payload }; (db[this.table] ??= []).push(row); data = row; this._sync() }
    if (this.op === 'update') { const rows = this._rows(); rows.forEach((r) => Object.assign(r, this.payload)); data = rows[0]; this._sync() }
    if (this.op === 'upsert') { const p = this.payload; const ex = (db[this.table] ?? []).find((r) => r.canvas_id === p.canvas_id && r.dimension === p.dimension); if (ex) Object.assign(ex, p); else db[this.table].push({ id: crypto.randomUUID(), ...p }); data = p }
    if (this.op === 'delete') { const rows = this._rows(); db[this.table] = db[this.table].filter((r) => !rows.includes(r)); this._sync() }
    res({ data, error })
  }
  _sync() { if (this.table === 'milestones') db.v_milestones = db.milestones.map((m) => ({ ...m, phase_title: db.phases.find((p) => p.id === m.phase_id)?.title, phase_nr: db.phases.find((p) => p.id === m.phase_id)?.nr, owner_name: db.profiles.find((p) => p.id === m.owner_id)?.full_name })) }
}

export function createClient() {
  return {
    from: (t) => new Q(t),
    rpc: async (fn, args) => {
      if (fn === 'puls_get') { const run = db.puls_runs.find(r => r.token === args.p_token && r.status === 'offen'); if (!run) return { data: null }; return { data: { run: { ...run, scale_max: db.puls_templates.find(t=>t.id===run.template_id)?.scale_max ?? 5 }, items: db.puls_items.filter(i => i.template_id === run.template_id && i.active) } } }
      if (fn === 'puls_submit') { const run = db.puls_runs.find(r => r.token === args.p_token); db.puls_responses.push({ run_id: run.id, answers: args.p_answers, comments: args.p_comments }); return { data: true, error: null } }
      if (fn === 'puls_results') return { data: pulsResults(args.p_run_id), error: null }
      if (fn === 'ws_get') { const s = db.ws_sessions.find(x => x.token === args.p_token && x.status === 'offen'); if (!s) return { data: null }; return { data: { session: s, items: db.ws_items.filter(i => i.session_id === s.id && i.active) } } }
      if (fn === 'ws_submit') { const s = db.ws_sessions.find(x => x.token === args.p_token); db.ws_entries.push({ session_id: s.id, payload: args.p_payload }); return { data: true, error: null } }
      if (fn === 'ws_results') return { data: wsResults(args.p_session_id), error: null }
      return { data: null, error: { message: 'unknown rpc ' + fn } }
    },
    auth: {
      getSession: async () => ({ data: { session } }),
      onAuthStateChange: (cb) => { listeners.push(cb); return { data: { subscription: { unsubscribe() {} } } } },
      signInWithPassword: async ({ email }) => { session = { user: { ...USER, email } }; localStorage.setItem('mock-session', JSON.stringify(session)); listeners.forEach((l) => l('SIGNED_IN', session)); return { error: null } },
      signInWithOtp: async () => ({ error: null }),
      signOut: async () => { session = null; localStorage.removeItem('mock-session'); listeners.forEach((l) => l('SIGNED_OUT', null)) },
    },
    storage: { from: () => ({ upload: async () => ({ error: null }), createSignedUrl: async () => ({ data: { signedUrl: '#' } }), remove: async () => ({}) }) },
  }
}
