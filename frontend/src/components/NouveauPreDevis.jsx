import { useEffect, useState } from 'react'
import { api } from '../api.js'

// Bruno colle ses notes de chantier (ou choisit un exemple) et lance la lecture.
export default function NouveauPreDevis({ onCree }) {
  const [notes, setNotes] = useState('')
  const [exemples, setExemples] = useState([])
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState(null)

  useEffect(() => {
    api.notesExemples().then(setExemples).catch(() => setExemples([]))
  }, [])

  async function generer(e) {
    e.preventDefault()
    setEnCours(true)
    setErreur(null)
    try {
      onCree(await api.creerPreDevis(notes))
    } catch (err) {
      setErreur(err.message)
    } finally {
      setEnCours(false)
    }
  }

  return (
    <form className="carte" onSubmit={generer}>
      <h1>Nouveau pré-devis</h1>
      <p className="discret">
        Collez vos notes de chantier telles quelles. Le copilote les lit et propose un pré-devis
        chiffré à partir du référentiel. Rien n'est envoyé au client tant que vous ne l'avez pas validé.
      </p>

      {exemples.length > 0 && (
        <div className="exemples">
          <span className="discret">Exemples :</span>
          {exemples.map((ex) => (
            <button key={ex.fichier} type="button" className="bouton petit" onClick={() => setNotes(ex.notes)}>
              {ex.fichier}
            </button>
          ))}
        </div>
      )}

      <label htmlFor="notes" className="libelle">
        Notes de chantier
      </label>
      <textarea
        id="notes"
        rows={12}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder={'visite Gaudin 14/10\nsalon : baie 240 alu RAL 7016…'}
      />

      {erreur && <p className="erreur">{erreur}</p>}

      <div className="actions">
        <button className="bouton principal" type="submit" disabled={enCours || notes.trim().length < 5}>
          {enCours ? 'Lecture des notes…' : 'Générer le pré-devis'}
        </button>
      </div>
    </form>
  )
}
