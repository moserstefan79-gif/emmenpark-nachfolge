import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Meilensteine from './pages/Meilensteine'
import Sitzungen from './pages/Sitzungen'
import { VRDokumente, GLDokumente } from './pages/Dokumente'
import { Kennzahlen, Risiken } from './pages/Kennzahlen'
import Zieltreppe from './pages/Zieltreppe'
import { TeamCanvas, NfCanvas } from './pages/Canvas'
import { Reviews, Retros, Weg12 } from './pages/Routinen'
import { GLMitglieder, Delegation } from './pages/GL'
import Kultur from './pages/Kultur'
import { StrategieProzess, StrategieGesamt, StrategieGeschaefte, StrategieZiele } from './pages/Strategie'
import Vsop from './pages/Vsop'
import MeinBereich from './pages/MeinBereich'
import Admin from './pages/Admin'
import Puls, { PulsForm } from './pages/Puls'
import Werkstatt, { WerkstattForm, WorkshopMode } from './pages/Werkstatt'

function WorkshopRoute() { const { id } = useParams(); return <WorkshopMode id={id} /> }

function Gate() {
  const { session, profile, isVR, isAdmin, isGast, signOut } = useAuth()
  // Öffentliche Puls-Route ohne Login
  const m = window.location.pathname.match(/^\/puls\/([a-f0-9]{12,})$/)
  if (m) return <PulsForm token={m[1]} />
  const w = window.location.pathname.match(/^\/w\/([a-f0-9]{12,})$/)
  if (w) return <WerkstattForm token={w[1]} />
  if (session === undefined || (session && !profile)) return <div className="flex min-h-screen items-center justify-center text-inkSoft">Lade …</div>
  if (!session) return <Login />
  if (profile?.missing) return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="card max-w-md p-6 text-center">
        <h1 className="text-xl font-bold text-forest">Kein Zugang</h1>
        <p className="mt-2 text-sm text-inkSoft">Für {profile.email} ist kein Mitgliedsprofil hinterlegt. Bitte beim Administrator melden.</p>
        <button className="btn-ghost mt-4" onClick={signOut}>Abmelden</button>
      </div>
    </div>
  )
  const G = (el) => (isGast ? <Navigate to="/gl/kultur" /> : el)   // Gäste: nur Kultur, Puls-Katalog, Werkstatt
  const VR = ({ children }) => (isVR ? children : <Navigate to="/" />)
  const AD = ({ children }) => (isAdmin ? children : <Navigate to="/" />)
  return (
    <Routes>
      <Route path="workshop/:id" element={<WorkshopRoute />} />
      <Route element={<Layout />}>
        <Route index element={G(<Dashboard />)} />
        <Route path="meilensteine" element={G(<Meilensteine />)} />
        <Route path="mein-bereich" element={G(<MeinBereich />)} />
        <Route path="vr/sitzungen" element={G(<VR><Sitzungen /></VR>)} />
        <Route path="vr/dokumente" element={G(<VR><VRDokumente /></VR>)} />
        <Route path="vr/kennzahlen" element={G(<VR><Kennzahlen /></VR>)} />
        <Route path="vr/risiken" element={G(<VR><Risiken /></VR>)} />
        <Route path="instrumente/zieltreppe" element={G(<Zieltreppe />)} />
        <Route path="instrumente/team-canvas" element={G(<TeamCanvas />)} />
        <Route path="instrumente/nf-canvas" element={G(<NfCanvas />)} />
        <Route path="instrumente/reviews" element={G(<Reviews />)} />
        <Route path="instrumente/retros" element={G(<Retros />)} />
        <Route path="instrumente/12-monate" element={G(<Weg12 />)} />
        <Route path="strategie" element={G(<StrategieProzess />)} />
        <Route path="strategie/gesamt" element={G(<StrategieGesamt />)} />
        <Route path="strategie/geschaefte" element={G(<StrategieGeschaefte />)} />
        <Route path="strategie/ziele" element={G(<StrategieZiele />)} />
        <Route path="gl" element={G(<GLMitglieder />)} />
        <Route path="gl/delegation" element={G(<Delegation />)} />
        <Route path="gl/dokumente" element={G(<GLDokumente />)} />
        <Route path="gl/puls" element={<Puls />} />
        <Route path="gl/kultur" element={<Kultur />} />
        <Route path="gl/werkstatt" element={<Werkstatt />} />
        <Route path="vsop" element={G(<VR><Vsop /></VR>)} />
        <Route path="admin/mitglieder" element={G(<AD><Admin /></AD>)} />
        <Route path="*" element={<Navigate to={isGast ? "/gl/kultur" : "/"} />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return <AuthProvider><BrowserRouter><Gate /></BrowserRouter></AuthProvider>
}
