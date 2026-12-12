import { useState } from 'react'
import { useAuth } from '../lib/auth'
import { PageHeader, Card } from '../components/ui'
import { GESPRAECHSREGELN, FRAGEN_DIE_WIRKEN, FEHLER_TYPEN, SELBSTEINSCHAETZUNG } from '../lib/sicherheit'

/**
 * Kulturfahrplan 2027–2029 (nach Permantier, «Haltung entscheidet») und
 * Playbook Psychologische Sicherheit (nach Edmondson, «Die angstfreie Organisation») – eigene Übertragung auf die Emmenpark AG.
 * Inhalt identisch mit den Word-Dokumenten in docs/.
 */

const T = ({ head, rows }) => (
  <div className="overflow-x-auto"><table className="w-full text-sm">
    <thead><tr className="bg-forest text-left text-xs text-white">{head.map((h) => <th key={h} className="px-2 py-1.5">{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i} className={`align-top ${i % 2 ? 'bg-cream/60' : ''}`}>{r.map((c, j) => <td key={j} className={`px-2 py-1.5 ${j === 0 ? 'font-semibold' : ''}`}>{c}</td>)}</tr>)}</tbody>
  </table></div>
)
const Callout = ({ label, children }) => <div className="my-3 rounded-lg bg-cream p-3 text-sm"><span className="font-semibold text-goldSoft">{label} · </span>{children}</div>
const H = ({ children }) => <h3 className="mt-5 mb-2 font-serif text-lg font-bold text-forest">{children}</h3>
const Pp = ({ children }) => <p className="mb-2 text-sm">{children}</p>
const Ul = ({ items }) => <ul className="mb-2 list-disc space-y-1 pl-5 text-sm">{items.map((x, i) => <li key={i}>{Array.isArray(x) ? <><b>{x[0]}</b> {x[1]}</> : x}</li>)}</ul>

function Kulturfahrplan({ gast = false }) {
  return (
    <Card>
      <div className="eyebrow">Kulturfahrplan 2027–2029 · nach Martin Permantier, «Haltung entscheidet» (Vahlen 2019) · eigene Übertragung · Entwurf für Kick-off VR Januar 2027</div>
      <H>1 Ausgangspunkt: Kultur ist nicht steuerbar – aber entwickelbar</H>
      <Pp>Unternehmenskultur ist die Summe meist unbewusster kollektiver Glaubenssätze, Verhaltens- und Kommunikationsmuster. Direkt beeinflussen lässt sie sich nicht – nur über das Führungsverhalten, über Strukturen und darüber, Werte mit erlebter Wirklichkeit aufzuladen.</Pp>
      <Ul items={[['Entwicklung statt Etikett.', 'Jede Organisation durchläuft eine Reifung in sechs Haltungen. Der nächste Schritt ist immer individuell; Überspringen funktioniert nicht, und eine frühere Haltung abzuwerten verlangsamt die Entwicklung nur.'], ['Führung zuerst.', 'Der Engpass liegt meist in der Haltung der Führung, selten bei den Mitarbeitenden. Führungskräfte sind Kulturträger; Personalentscheide auf Führungsebene sind Kulturentscheide.'], ['Investition, nicht Appell.', 'Zwei bis drei Jahre sind ein realistischer Horizont; Kultur ist ein budgetiertes Investitionsprojekt, kein Teamevent.']]} />
      <Pp>Für einen Nachfolgeprozess ist das entscheidend: «Nachfolgefähig werden» heisst, dass Verantwortung tatsächlich wandert. Das gelingt nur, wenn die Geschäftsleitung in einer Haltung arbeitet, in der sie Verantwortung übernehmen will – nicht nur darf.</Pp>

      <H>2 Die sechs Haltungen – mit Blick auf einen Gastronomiebetrieb</H>
      <T head={['Haltung', 'Leitsatz im Team', 'Führung', 'Typisch für …']} rows={[
        ['Selbstorientiert-impulsiv', 'Die anderen ausstechen', 'Druck, Alleinentscheide, Nähe als Köder', 'Krisen, Saisonbetriebe, Rückfälle unter Stress'],
        ['Gemeinschaftsbestimmt-konformistisch', 'Wir machen, was man uns sagt', 'Regeln, Ansagen, «so macht man das hier»', 'Dienst nach Vorschrift, eingespielte Betriebe'],
        ['Rationalistisch-funktional', 'Prozesse einhalten, Ziele erreichen', 'Zahlen, Controlling, Stellenprofile', 'Normalprogramm der meisten KMU – auch Emmenpark heute'],
        ['Eigenbestimmt-souverän', 'Mitdenken und gestalten', 'Empowerment: Kompetenz, Einfluss, Bedeutsamkeit, Selbstbestimmung', 'Zielbild für die GL im Aufbaujahr'],
        ['Relativierend-individualistisch', 'Stärkenorientiert zusammenarbeiten, Dialog', 'Werte gemeinsam erarbeiten, emotionale Offenheit, Vielheit als Bereicherung', 'Retros, Werteprozess, Rollenwahl'],
        ['Systemisch-autonom', 'Kreativer Austausch auf Augenhöhe', 'Sinnorientiert, kann alle Haltungen führen', 'Anspruch an VR und Inhaber, nicht an alle'],
      ]} />
      <Callout label="Merksatz">Reiferegression ist normal: Unter Druck fallen Menschen und Teams in frühere Haltungen zurück – auch ein Inhaber, der im Alltag souverän führt, entscheidet in der Krise wieder allein. Das ist kein Charakterfehler, sondern ein Muster, das man kennen und benennen muss. Die Gesprächsregel «Der Hut wird benannt» ist genau dafür da.</Callout>

      {!gast && <>
      <H>3 Standortbestimmung Emmenpark AG (Hypothese, an der Klausur zu prüfen)</H>
      <T head={['Ebene', 'Heute (Hypothese)', 'Woran man es erkennt']} rows={[
        ['Inhaber – Persönlichkeit und Verhalten', 'Eigenbestimmt-souverän als Gestalter und Innovator; unter Druck Rückfall in impulsive Alleinentscheide', 'Hohe Ideenkraft, kurze Wege, aber Entscheide werden zurückgeholt; GL wartet auf Freigaben'],
        ['Geschäftsleitung – Haltung', 'Überwiegend rationalistisch-funktional: Prozesse einhalten, Ziele erreichen, Verantwortung so weit wie nötig', 'Ideen bleiben unter Kollegen; «Was sagt Markus dazu?»; wenig Initiative über den Bereich hinaus'],
        ['Kultur – kollektive Glaubenssätze', '«Fehler fallen auf», «Der Chef weiss es am besten», «Wir sind Fachleute, keine Unternehmer»', 'Absicherung statt Vorschlag; Werte nicht formuliert; Erfolge werden nicht erzählt'],
        ['Strukturen und Prozesse', 'Keine AKV, keine schriftlichen Delegationen, kein Gremium ohne den Inhaber', 'Alles läuft über eine Person; keine Routinen, die Verantwortung verteilen'],
      ]} />
      <Pp>Permantiers Warnung: Wenn eigenbestimmte Arbeitsweisen auf funktionale Strukturen treffen – oder umgekehrt –, stagniert die Organisation und die reiferen Leute gehen. Die Strukturen (AKV, Mandate, Gremien) müssen deshalb gleichzeitig mit der Haltung entwickelt werden, nicht danach.</Pp>
      </>}

      <H>4 Zielhaltung: der nächste Schritt, nicht die höchste Stufe</H>
      <Pp>Ziel für 2027–2029 ist eine eigenbestimmt-souveräne GL-Kultur: Bereichsleitungen, die mitdenken, gestalten und Verantwortung übernehmen wollen – mit Elementen der relativierend-individualistischen Haltung in Dialog und Werten (Retros, Puls, Werteprozess). Für VR und Inhaber gilt der Anspruch der systemisch-autonomen Haltung: Mitarbeitende in allen Haltungen führen können und die «noch»-Perspektive wahren – die GL ist nicht funktional, sie ist es noch.</Pp>
      <T head={['Hebel', 'Von', 'Zu', 'Instrument in der Plattform']} rows={[
        ['Teamgeist', 'Fachkraft, die funktioniert', 'Mitgestalterin mit eigenem Gestaltungsraum', 'Rollenwahl, Team-Canvas GL, Gesprächsregeln'],
        ['Teamführung', 'Freigabe durch den Inhaber', 'Flexible Ziele, Empowerment-Check je Mandat', 'Delegationsmandate (vier Empowerment-Fragen)'],
        ['Teamstrukturen', 'Alles über eine Person', 'AKV 100 %, drei Delegationspiloten, GL-Routinen', 'AKV, Meilensteine 8/21, Retros, Reviews'],
        ['Werte', 'Unausgesprochen', 'Gemeinsam erarbeitet, in Geschichten lebendig', 'Werteprozess MS 20, Puls-Freitext'],
        ['Messung', 'Keine', 'Unternehmer-Check jährlich, Teampuls quartalsweise', 'Pulsbefragung (zwei Kataloge)'],
      ]} />

      <H>5 Die vier Empowerment-Faktoren als Delegations-Checkliste</H>
      <T head={['Faktor', 'Prüffrage im Mandat', 'Typische Falle bei Emmenpark']} rows={[
        ['Kompetenz', 'Ist die Person gefordert, aber nicht überfordert? Welche Begleitung braucht sie?', 'Delegation ohne Einarbeitung; starres Stellenprofil statt Aufgaben nach Talent'],
        ['Einfluss', 'Darf sie wirklich entscheiden – oder holt der Inhaber Entscheide zurück? Welche Entscheide bleiben bewusst beim Inhaber?', 'Entscheid delegiert, Freigabe trotzdem nötig; Druck wird zu Stress, weil Einfluss fehlt'],
        ['Bedeutsamkeit', 'Sieht sie, was ihre Arbeit bewirkt? Wie wird Erfolg sichtbar gemacht und gefeiert?', '«Nicht geschimpft ist genug gelobt»; Erfolge wandern in andere Bereiche und werden vergessen'],
        ['Selbstbestimmung', 'Bestimmt sie das Wie, die Zeit und die Mittel? Gibt es flexible Ziele statt Vorgaben?', 'Ziel wird mit dem Weg vorgegeben; Kontrolle statt Vertrauen'],
      ]} />
      <Callout label="Bremser benennen">Die Frage «Was sagt Markus später dazu?» ist der rosa Elefant der Emmenpark AG – die Person, die abwesend ist und trotzdem den grössten Raum einnimmt. Ohne Klarheit über Freiräume, die nicht willkürlich zurückgenommen werden, entsteht kein eigenbestimmter Teamgeist. Deshalb schriftliche Mandate, die Hut-Regel und die monatliche Frage «Wo habe ich einen Entscheid zurückgeholt?».</Callout>

      <H>6 Werteprozess für Meilenstein 20 (bis 30.06.2027)</H>
      <Pp>Hygienewerte (Qualität, Zuverlässigkeit, Kundenorientierung) sind Voraussetzung, aber kein Unterscheidungsmerkmal. Wirksam werden Werte erst im gemeinsamen emotionalen Erleben. Vorgeschlagenes Design, zwei Tage, möglichst alle Mitarbeitenden:</Pp>
      <T head={['Schritt', 'Inhalt', 'Methode', 'Dauer']} rows={[
        ['1 Eigene Werte', 'Jede Person positioniert ihre drei Top-Werte', 'Wertetarget: sechs Bedürfnisfelder – Sicherheit, Zugehörigkeit, Wachstum, Abwechslung, Bedeutung, Beitrag', '1 h'],
        ['2 Identität', 'Wer sind wir? Was machen wir? Wem nützt das? – Wie? Warum? Wofür?', 'Sechs Fragen zur Unternehmensidentität (funktionaler und emotionaler Kern)', '1.5 h'],
        ['3 Geschichten', 'Zehn typische Emmenpark-Geschichten: Herkunft, Gründung, Gäste, Referenzen, Unterschiede, Helden', 'Storytelling; Analyse, welche Bedürfnisfelder und Werte darin stecken', '2 h'],
        ['4 Kundensicht', 'Welche Werte erleben unsere Gäste und Firmenkunden tatsächlich mit uns?', 'Kundenerlebnisse erzählen; Abgleich Anspruch – Erleben', '1 h'],
        ['5 Cluster', 'Drei Wertecluster: funktionale Werte (mit der Konkurrenz geteilt) vs. emotionale Werte (unser Wie/Warum/Wofür)', '«Drei Dinge, die uns unterscheiden / das Leben besser machen / die wir stärken wollen»', '2 h'],
        ['6 Verhaltensanker', 'Je Wert zwei bis drei beobachtbare Verhaltensbeispiele pro Bereich', 'Werte mit gelebter Wirklichkeit untermauern', '2 h'],
        ['7 Verankerung', 'Entwicklungsgespräche, Rekrutierung («hire for attitude»), Sitzungsbeginn, Einkaufs- und Fuhrparkentscheide', 'Positionierung – Emotionalisierung – Multiplikation', 'laufend'],
      ]} />
      <Pp><i>Vorbedingung: Die Führung betrachtet den Prozess als echte Investition und klärt vorab die Ressourcen für Massnahmen – sonst folgt Frust. Und: Die Werte gelten zuerst für den Inhaber selbst.</i></Pp>

      <H>7 Klausur April 2027: PS-Methode statt Problemmodus</H>
      <Pp>Teams bewegen sich in die Richtung, in die sie schauen – die Interviewfragen entscheiden, was man findet. Ablauf der PS-Methode (Potenziale und Stärken):</Pp>
      <T head={['Phase', 'Leitfrage', 'Format', 'Ergebnis']} rows={[
        ['1 Ziel', 'Was wollen wir? Welche Themen sind heute bewusst nicht Thema?', 'Führung und Kernteam vorab; anonymer Puls im Vorfeld', 'Gemeinsames Ziel, Spielfeldgrösse, Ressourcen'],
        ['2 Stärken', 'Wann warst du stolz auf …? Welche positive Erfahrung hast du mit … gemacht?', 'Zweier-Interviews, wechselnde Paare; Dreifach-Zuhören: sachlich → stärkenorientiert → emotional', 'Geclusterte Stärkenlandkarte'],
        ['3 Potenziale', 'Beschreibe einen Arbeitstag bei Emmenpark in drei Jahren, wenn alle Stärken gestärkt sind.', 'Einzelarbeit, dann Kleingruppen', 'Multiperspektivisches Zukunftsbild'],
        ['4 Handlungsfelder', 'Zufriedenheit 1–10 – was müsste passieren für einen Punkt mehr? Was loslassen, bewahren, entwickeln?', 'Unternehmer-Check (6 Aspekte) als Struktur', 'Priorisierte Handlungsfelder mit Akteuren'],
        ['5 Massnahmen', 'Wie sorgen wir dafür, dass es passiert?', 'Kernteam verteilt Aufgaben; bevorzugt Ideen, die Kommunikationsmuster ändern ohne Zusatzzeit', 'Experimente im Team-Canvas, Retros'],
      ]} />
      <Callout label="Einstieg">Ein Finanzvortrag über schwierige Zahlen als Einstieg in einen Kulturteil triggert die funktionale Haltung und erzeugt Ohnmacht. Die Zahlen aus dem Cockpit gehören in den Review, nicht an den Anfang. Einstieg mit Rahmung durch Markus (Lernaufgabe, eigene Fehler), dann Dialog – und ein «Workshop-Du».</Callout>

      <H>8 Messen: Unternehmer-Check und Teampuls</H>
      <Ul items={['Mai 2027: Teampuls-Nullmessung GL (Skala 1–5); danach quartalsweise.', 'Juni 2027: erster Unternehmer-Check GL (Skala 1–10 mit Folgefragen); ab 2028 jährlich, ab 2028 auch an alle Mitarbeitenden.', 'Resultate gehören dem Team: im Review & Erfolgscheck besprechen, nie als Einzelbeurteilung. Kernwerte sind das Kriterium, welche Massnahmen zur Wunschzukunft passen.']} />

      <H>9 Fahrplan 2027–2029</H>
      <T head={['Wann', 'Was', 'Wer']} rows={[
        ['Kick-off VR, Jan 2027', 'Kulturfahrplan und Playbook beschliessen; Markus rahmt den Prozess als eigene Haltungsarbeit; Budget für Werteprozess und zwei Workshops', 'Markus Balsiger, Stefan Moser'],
        ['März 2027', 'Delegationsmandate mit Empowerment-Check verabschieden; Gesprächsregeln im Organisationsreglement', 'VR, GL'],
        ['Klausur, April 2027', 'PS-Methode; Standortbestimmung mit der GL prüfen; Fehler-Typologie; Pulskatalog freigeben; Strategieprojekt starten', 'Sitzungsleitung, GL'],
        ['Mai–Juni 2027', 'Werteprozess (zwei Tage) → Meilenstein 20; Teampuls-Nullmessung; Unternehmer-Check GL', 'Markus, GL, Moderation'],
        ['Juli–Dez 2027', 'Rollenwahl-Gespräche; Delegations-Pilot als Experiment; Werte in Rekrutierung und Entwicklungsgespräche; Gesamtstrategie 2027–2030', 'CEO, GL, VR'],
        ['2028', 'Opting-in VSOP; Potenzialanalysen; zweiter Unternehmer-Check (alle); Review der Zielhaltung', 'VR, GL'],
        ['2029', 'Kultur-Review im Rahmen der Standortbestimmung Eigentumsnachfolge: Trägt die Kultur das Unternehmen ohne den Inhaber?', 'VR'],
      ]} />
      <Pp><i>Die Führung sieht sich beim Kulturwandel meist aussen vor und versteht nicht, dass sie selbst Teil des Alten ist. Der Kulturfahrplan ist deshalb zuerst ein Fahrplan für Markus – und erst dann für die Geschäftsleitung.</i></Pp>
    </Card>
  )
}

function Playbook() {
  return (
    <Card>
      <div className="eyebrow">Playbook Psychologische Sicherheit · nach Amy C. Edmondson, «Die angstfreie Organisation» (Vahlen 2020) · eigene Übertragung</div>
      <H>1 Warum psychologische Sicherheit das Kernthema unserer Nachfolge ist</H>
      <Pp>Menschen schweigen am Arbeitsplatz, weil das zwischenmenschliche Risiko des Redens sofort spürbar ist, der Nutzen aber erst später und für andere anfällt. Diese Asymmetrie wird umso stärker, je grösser das Machtgefälle im Raum ist. Drei Besonderheiten bei Emmenpark:</Pp>
      <Ul items={[['Personalunion.', 'Markus Balsiger vereint Präsidium, CEO-Funktion und Eigentum – das Machtgefälle ist strukturell, nicht persönlich.'], ['Zweierphase.', 'Bis Herbst 2027 ist Stefan Moser das einzige nicht-exekutive VR-Mitglied.'], ['Zwei Arten von Arbeit.', 'Wiederholbare Prozesse (Prozessabweichungen sind teuer) und Innovationsanteile (Events, Catering, neue Formate) brauchen einen unterschiedlichen Umgang mit Fehlern.']]} />
      <Callout label="Begriff">Psychologische Sicherheit ist nicht Nettigkeit, nicht Vertrauen und nicht das Senken der Standards. Sie bedeutet, dass man in der Gruppe ein zwischenmenschliches Risiko eingehen kann – fragen, widersprechen, einen Fehler zugeben –, ohne blossgestellt zu werden. Hohe Standards und hohe Sicherheit zusammen ergeben die Lernzone.</Callout>

      <H>2 Der Methodenkoffer: drei Praktiken</H>
      <T head={['Praktik', 'Was gemeint ist', 'Bei der Emmenpark AG', 'Wer · wann']} rows={[
        ['Voraussetzungen schaffen', 'Erwartungen zu Unsicherheit, Abhängigkeit und Scheitern aussprechen; sagen, was auf dem Spiel steht; den Chef neu rahmen: lädt Input ein, statt die Antworten zu kennen', 'Der Inhaber rahmt den Nachfolgeprozess als Lernaufgabe, bei der er selbst Fehler machen wird. Die GL hört: «Ihr seid Mitwirkende mit Wissen, das ich nicht habe.»', 'Markus · Kick-off, Klausur, All-Hands'],
        ['Zur Mitwirkung einladen', 'Zugeben, dass man nicht alles weiss; echte Fragen stellen; Foren und Gesprächsregeln, in denen Schweigen auffälliger ist als Reden', 'Rollenwahl-Gespräche, Retros und Reviews beginnen mit Fragen; Reihum-Input vor der Diskussion; Delegations-Review fragt «Was hat dich gehindert, selbst zu entscheiden?»', 'Sitzungsleitung · Retro, Review, Delegations-Review'],
        ['Produktiv reagieren', 'Danken, nach vorn schauen, Hilfe anbieten; Scheitern nach Typ behandeln; eindeutige Verstösse klar sanktionieren', 'Wer eine schlechte Nachricht bringt, erlebt das als positiv – zuerst Dank, dann Analyse. Klare Grenzen: Vertraulichkeit, Hygiene/Sicherheit, Respekt.', 'Alle Führenden · jede Sitzung'],
      ]} />

      <H>3 Scheitern unterscheiden – drei Typen, drei Reaktionen</H>
      <T head={['Typ', 'Definition', 'Beispiel Emmenpark', 'Produktive Reaktion']} rows={FEHLER_TYPEN.map(([t, d, r]) => [`${t}es Scheitern`, t === 'Vermeidbar' ? 'Abweichung von einem bekannten Prozess' : t === 'Komplex' ? 'Neue Kombination vieler Faktoren in einem bekannten Ablauf' : 'Durchdachter Vorstoss in Neuland', d, r])} />
      <Callout label="Kernzahl">Führungskräfte weltweit schätzen den Anteil schädlichen Scheiterns im einstelligen Prozentbereich – behandelt werden 70 bis 90 Prozent so. Diese Lücke ist der Grund, warum Fehler nicht gemeldet werden. Für uns: Der Delegations-Pilot darf intelligent scheitern – das muss der Inhaber vorab sagen, nicht erst im Nachhinein.</Callout>

      <H>4 Gesprächsregeln für VR und GL</H>
      <ol className="mb-2 list-decimal space-y-1 pl-5 text-sm">{GESPRAECHSREGELN.map(([t, d]) => <li key={t}><b>{t}.</b> {d}</li>)}</ol>
      <Callout label="Zweierphase">Regel 3 ist die wichtigste. Ohne benannten Hut verschmelzen Antrag, Entscheid und Eigentümerwille zu einem einzigen «So machen wir das». Die Sitzungsleitung fragt bei jedem Entscheid: «Entscheiden wir das als VR, oder entscheidest du das als Eigentümer?»</Callout>

      <H>5 Fragen, die wirken</H>
      <T head={['Situation', 'Frage']} rows={FRAGEN_DIE_WIRKEN.map(([s, q]) => [s, `«${q}»`])} />

      <H>6 Selbsteinschätzung für Markus Balsiger und Stefan Moser (Quartals-Check)</H>
      <T head={['Praktik', 'Fragen an mich selbst']} rows={SELBSTEINSCHAETZUNG.map(([t, qs]) => [t, qs.join(' ')])} />

      <H>7 Messen, ohne zu vermessen</H>
      <Ul items={['GL-Puls im Mai 2027 als Nullmessung, danach quartalsweise; Resultate im Review & Erfolgscheck, nie als Einzelbeurteilung.', 'Lesehilfe (Skala 1–5): ≥ 4 stabil, 3–3.9 beobachten, < 3 im nächsten Review besprechen. Mehr als 0.5 Veränderung zwischen zwei Läufen ist ein Gesprächsanlass.', 'Ergänzend: 360°-Feedback für den CEO (Etappe 2 der Plattform).']} />

      <H>8 Die ersten 90 Tage</H>
      <T head={['Wann', 'Was', 'Wer']} rows={[
        ['Kick-off VR, Jan 2027', 'Markus rahmt den Prozess als Lernaufgabe; Gesprächsregeln 1–5 beschlossen; Hut-Regel vereinbart', 'Markus Balsiger, Stefan Moser'],
        ['Konstituierung, März 2027', 'Gesprächsregeln ins Organisationsreglement; Sitzungsleitung erhält das Mandat, Regeln einzufordern – auch gegenüber dem VRP', 'VR'],
        ['Klausur VR/GL, April 2027', 'Rahmung gegenüber der GL; Fehler-Typologie mit Beispielen aus dem Betrieb; Team-Canvas GL mit Spielregeln; Pulskatalog freigeben', 'Sitzungsleitung, Markus, GL'],
        ['Mai 2027', 'Erster GL-Puls; erste Retrospektive mit der Frage «Wo bin ich im Weg?»; Delegations-Pilot als Experiment deklariert', 'GL, Markus'],
        ['Juni 2027', 'Review & Erfolgscheck: Puls-Resultate, Selbsteinschätzung der beiden VR-Mitglieder, Entscheide für die nächste Etappe', 'VR, GL'],
      ]} />
      <Pp><i>Edmondsons Schlussbild ist das Segeln gegen den Wind: Man kann das Ziel nie direkt ansteuern, sondern nur in Schlägen, mit Korrekturen. Für uns: nicht auf die eine grosse Kulturveränderung warten, sondern in jedem Gespräch eine kleine Wende einbauen.</i></Pp>
    </Card>
  )
}

export default function Kultur() {
  const { isGast } = useAuth()
  const [tab, setTab] = useState('fahrplan')
  return (
    <div>
      <PageHeader eyebrow="Hebel 3 · Kultur" title="Kulturfahrplan & Playbook"
        intro="Die beiden Grundlagendokumente zur Kulturentwicklung – direkt in der Plattform lesbar."
        actions={<div className="flex rounded-md border border-sand bg-white p-0.5 text-sm">{[['fahrplan', 'Kulturfahrplan 2027–2029'], ['playbook', 'Playbook Sicherheit']].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded px-3 py-1 ${tab === k ? 'bg-forest text-white' : ''}`}>{l}</button>)}</div>} />
      {tab === 'fahrplan' ? <Kulturfahrplan gast={isGast} /> : <Playbook />}
    </div>
  )
}
