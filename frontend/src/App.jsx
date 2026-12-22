import { useEffect, useState } from 'react'
import { api } from './api.js'
import TableauDeBord from './pages/TableauDeBord.jsx'
import PreDevis from './pages/PreDevis.jsx'
import Questions from './pages/Questions.jsx'
import Factures from './pages/Factures.jsx'

const PAGES = [
  { id: 'tableau-de-bord', titre: 'Tableau de bord', composant: TableauDeBord },
  { id: 'pre-devis', titre: 'Pré-devis', composant: PreDevis },
  { id: 'questions', titre: 'Questions', composant: Questions },
  { id: 'factures', titre: 'Factures', composant: Factures },
]

// La page ouverte est gardée dans l'adresse (#pre-devis…) : un rechargement ne la perd pas.
function pageDepuisAdresse() {
  const id = window.location.hash.slice(1)
  return PAGES.some((p) => p.id === id) ? id : PAGES[0].id
}

export default function App() {
  const [pageId, setPageId] = useState(pageDepuisAdresse)
  const [sante, setSante] = useState(null) // null : pas encore vérifié
  const Page = PAGES.find((p) => p.id === pageId).composant

  useEffect(() => {
    const suivre = () => setPageId(pageDepuisAdresse())
    window.addEventListener('hashchange', suivre)
    return () => window.removeEventListener('hashchange', suivre)
  }, [])

  useEffect(() => {
    api
      .sante()
      .then(setSante)
      .catch(() => setSante({ status: 'injoignable' }))
  }, [])

  return (
    <div className="app">
      <header className="entete">
        <div className="marque">
          Copilote <strong>Ateliers Michel</strong>
        </div>
        <nav className="navigation">
          {PAGES.map((p) => (
            <a key={p.id} href={`#${p.id}`} className={p.id === pageId ? 'onglet actif' : 'onglet'}>
              {p.titre}
            </a>
          ))}
        </nav>
      </header>
      {sante?.status === 'injoignable' && (
        <div className="bandeau-api">
          L'API ne répond pas : lancez-la avec <code>.venv\Scripts\python -m uvicorn backend.api.main:app --reload</code>
        </div>
      )}
      {sante?.services && !sante.services.llm_gemini && (
        <div className="bandeau-api">
          Clé Gemini absente côté API : pré-devis, questions et lecture des factures ne marcheront pas.
        </div>
      )}
      <main className="contenu">
        <Page key={pageId} />
      </main>
    </div>
  )
}
