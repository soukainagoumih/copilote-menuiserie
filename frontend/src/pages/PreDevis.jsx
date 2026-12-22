import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import { formatDate, formatEuros } from '../format.js'
import NouveauPreDevis from '../components/NouveauPreDevis.jsx'
import FichePreDevis from '../components/FichePreDevis.jsx'
import Statut from '../components/Statut.jsx'

// Écran principal : la liste des pré-devis à gauche, le pré-devis ouvert (ou le formulaire) à droite.
export default function PreDevis() {
  const [liste, setListe] = useState([])
  const [erreurListe, setErreurListe] = useState(null)
  const [devis, setDevis] = useState(null) // null : formulaire « nouveau pré-devis »
  const [chargement, setChargement] = useState(false)

  const rafraichirListe = useCallback(() => {
    api
      .listerPreDevis()
      .then((l) => {
        setListe(l)
        setErreurListe(null)
      })
      .catch((e) => setErreurListe(e.message))
  }, [])

  useEffect(rafraichirListe, [rafraichirListe])

  async function ouvrir(id) {
    setChargement(true)
    try {
      setDevis(await api.lirePreDevis(id))
    } catch (e) {
      setErreurListe(e.message)
    } finally {
      setChargement(false)
    }
  }

  function apresEnregistrement(nouveau) {
    setDevis(nouveau)
    rafraichirListe()
  }

  return (
    <div className="pre-devis">
      <aside className="liste-devis">
        <button className="bouton principal plein" onClick={() => setDevis(null)}>
          + Nouveau pré-devis
        </button>
        {erreurListe && <p className="erreur">{erreurListe}</p>}
        {!erreurListe && liste.length === 0 && <p className="discret">Aucun pré-devis pour l'instant.</p>}
        <ul>
          {liste.map((d) => (
            <li key={d.id}>
              <button
                className={devis?.id === d.id ? 'element-liste actif' : 'element-liste'}
                onClick={() => ouvrir(d.id)}
              >
                <span className="ligne-haut">
                  <strong>{d.client || 'Client inconnu'}</strong>
                  <Statut statut={d.statut} />
                </span>
                <span className="ligne-bas">
                  <span>{formatDate(d.cree_le)}</span>
                  <span>
                    {formatEuros(d.total_ttc)} TTC{!d.complet && ' *'}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <section className="zone-devis">
        {chargement && <p className="discret">Chargement…</p>}
        {!chargement && devis === null && <NouveauPreDevis onCree={apresEnregistrement} />}
        {!chargement && devis && (
          <FichePreDevis key={devis.id + devis.statut} devis={devis} onValide={apresEnregistrement} />
        )}
      </section>
    </div>
  )
}

