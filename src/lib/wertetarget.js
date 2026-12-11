/** Wertetarget nach Permantier: sechs Bedürfnisfelder, gegenüberliegende Felder sind Gegenpole. Wertbegriffe als Vorschläge. */
export const FIELDS = [
  { key: 'wachstum', label: 'Wachstum & Stimulanz', short: 'Wachstum', color: '#D4A23A', values: ['Neugier', 'Kreativität', 'Entdeckung', 'Fantasie', 'Erfindungsgabe', 'Intuition', 'Heiterkeit', 'Freude', 'Offenheit', 'Lernen'] },
  { key: 'abwechslung', label: 'Abwechslung & Abenteuer', short: 'Abenteuer', color: '#B8862A', values: ['Mut', 'Abenteuer', 'Dynamik', 'Originalität', 'Spontanität', 'Freiheit', 'Herausforderung', 'Abwechslung', 'Extravaganz'] },
  { key: 'bedeutung', label: 'Bedeutung, Status & Dominanz', short: 'Bedeutung', color: '#6B4F1D', values: ['Leistung', 'Erfolg', 'Führung', 'Ehrgeiz', 'Bestätigung', 'Effizienz', 'Macht', 'Einfluss', 'Hartnäckigkeit', 'Exzellenz'] },
  { key: 'sicherheit', label: 'Sicherheit & Stabilität', short: 'Sicherheit', color: '#1F3D32', values: ['Stabilität', 'Ordnung', 'Genauigkeit', 'Disziplin', 'Pflicht', 'Ausdauer', 'Sparsamkeit', 'Vertrauen', 'Tradition', 'Glaubwürdigkeit', 'Gelassenheit'] },
  { key: 'zugehoerigkeit', label: 'Zugehörigkeit & Gemeinschaft', short: 'Zugehörigkeit', color: '#27483B', values: ['Familie', 'Nähe', 'Geselligkeit', 'Harmonie', 'Loyalität', 'Kooperation', 'Gemütlichkeit', 'Frieden', 'Treue', 'Zusammenhalt'] },
  { key: 'beitrag', label: 'Beitrag leisten', short: 'Beitrag', color: '#4E6B5C', values: ['Fairness', 'Grosszügigkeit', 'Demut', 'Hilfsbereitschaft', 'Verantwortung', 'Nachhaltigkeit', 'Flexibilität', 'Sinn', 'Respekt', 'Fleiss'] },
]
export const FIELD = Object.fromEntries(FIELDS.map((f) => [f.key, f]))

/** Sektor-Pfad für ein Feld (Index 0..5, Kreis 0..360 Grad, Start oben) */
export function sector(i, cx, cy, r0, r1) {
  const a0 = (i * 60 - 90) * Math.PI / 180, a1 = ((i + 1) * 60 - 90) * Math.PI / 180
  const p = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)]
  const [x0, y0] = p(r1, a0), [x1, y1] = p(r1, a1), [x2, y2] = p(r0, a1), [x3, y3] = p(r0, a0)
  return `M${x0},${y0} A${r1},${r1} 0 0 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 0 0 ${x3},${y3} Z`
}
export function labelPos(i, cx, cy, r) {
  const a = ((i + 0.5) * 60 - 90) * Math.PI / 180
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
}
