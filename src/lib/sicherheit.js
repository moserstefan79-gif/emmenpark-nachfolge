/**
 * Playbook Psychologische Sicherheit – nach Amy C. Edmondson, «Die angstfreie Organisation» (Vahlen 2020),
 * Kap. 7 Methodenkoffer / Kap. 8. Eigene Übertragung auf die Emmenpark AG; keine wörtliche Wiedergabe.
 */

export const GESPRAECHSREGELN = [
  ['Fragen zuerst', 'Jedes Thema beginnt mit einer Frage der Sitzungsleitung; Vorgaben kommen nach dem Input.'],
  ['Reihum vor Debatte', 'Jede Person sagt kurz ihre Sicht – auch Gäste. Wer schweigt, wird gefragt.'],
  ['Der Hut wird benannt', 'Markus sagt, ob er als Eigentümer, VRP oder CEO spricht. «Entscheiden wir das als VR, oder entscheidest du das als Eigentümer?»'],
  ['Dank vor Analyse', 'Auf schlechte Nachrichten folgt zuerst «Danke, dass du das sagst», dann die Analyse.'],
  ['Grenzen gelten für alle', 'Herablassung, Lächerlichmachen und Vertraulichkeitsbruch werden sofort angesprochen – unabhängig von der Rolle.'],
]

export const ARBEITSABKOMMEN_DEFAULT =
  'Fragen zuerst · Reihum vor Debatte · Der Hut wird benannt · Dank vor Analyse · Grenzen gelten für alle · Ich-Form statt Etiketten · was hier gesagt wird, bleibt im Raum'

export const FRAGEN_DIE_WIRKEN = [
  ['Retrospektive', 'War diese Woche alles so, wie du es dir für unsere Gäste und unser Team gewünscht hättest? Wo nicht?'],
  ['Delegations-Review', 'Was hättest du diesen Monat gern selbst entschieden – und was hat dich davon abgehalten?'],
  ['Vor einem Entscheid', 'Was würden die sagen, die anderer Meinung sind? – Wenn niemand: Dann haben wir noch nicht genug zugehört.'],
  ['Rollenwahl', 'Was müsste anders sein, damit du mehr Verantwortung übernehmen willst – nicht nur kannst?'],
  ['Inhaber an die GL', 'Wo bin ich im Weg?'],
  ['Nach einem Fehler', 'Was hat das System dazu beigetragen, dass das passieren konnte?'],
]

export const FEHLER_TYPEN = [
  ['Vermeidbar', 'Abweichung von einem bekannten Prozess (Lagertemperatur, Allergen-Deklaration)', 'Training, Prozess verbessern, System so gestalten, dass das Richtige leicht ist'],
  ['Komplex', 'Neue Kombination vieler Faktoren (Grossevent mit Lieferengpass und Ausfall)', 'Analyse aus mehreren Perspektiven, Risikofaktoren finden – keine Schuldfrage'],
  ['Intelligent', 'Durchdachter Vorstoss in Neuland (neues Format, Delegations-Pilot)', 'Würdigen, Folgen auswerten, nächste Experimente ableiten'],
]

export const SELBSTEINSCHAETZUNG = [
  ['Voraussetzungen schaffen', [
    'Habe ich in diesem Quartal ausgesprochen, dass der Nachfolgeprozess unsicher ist und Fehler enthalten wird?',
    'Habe ich gesagt, warum er wichtig ist und für wen? Wissen die Leute, dass ich nicht alle Antworten habe?',
  ]],
  ['Zur Mitwirkung einladen', [
    'Wie oft habe ich Fragen gestellt, deren Antwort ich nicht kannte? Habe ich häufiger gefragt als meine Sicht erklärt?',
    'Gibt es Gefässe, in denen Bedenken systematisch abgefragt werden – und funktionieren sie?',
  ]],
  ['Produktiv reagieren', [
    'Wie habe ich reagiert, als jemand mit einer schlechten Nachricht kam – war es für die Person eine positive Erfahrung?',
    'Habe ich intelligentes Scheitern gewürdigt? Habe ich Grenzen klar gemacht und bei Verstössen reagiert?',
  ]],
  ['Nur für den Inhaber', [
    'Wo habe ich eine Entscheidung zurückgeholt, die ich delegiert hatte?',
    'Wie oft habe ich den Hut gewechselt, ohne es zu sagen?',
  ]],
]
