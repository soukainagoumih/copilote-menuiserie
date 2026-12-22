import { useState } from 'react'
import PreDevis from './pages/PreDevis.jsx'

const PAGES = [
  { id: 'pre-devis', titre: 'Pré-devis', composant: PreDevis },
  { id: 'questions', titre: 'Questions', composant: null },
  { id: 'factures', titre: 'Factures', composant: null },
  { id: 'tableau-de-bord', titre: 'Tableau de bord', composant: null },
]

export default function App() {
  const [pageId, setPageId] = useState('pre-devis')
  const page = PAGES.find((p) => p.id === pageId)
  const Page = page.composant

  return (
    <div className="app">
      <header className="entete">
        <div className="marque">
          Copilote <strong>Ateliers Michel</strong>
        </div>
        <nav className="navigation">
          {PAGES.map((p) => (
            <button
              key={p.id}
              className={p.id === pageId ? 'onglet actif' : 'onglet'}
              onClick={() => setPageId(p.id)}
              disabled={!p.composant}
              title={p.composant ? undefined : 'Bientôt disponible'}
            >
              {p.titre}
            </button>
          ))}
        </nav>
      </header>
      <main className="contenu">{Page && <Page />}</main>
    </div>
  )
}
