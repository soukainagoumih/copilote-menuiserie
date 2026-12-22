import { useEffect, useState } from 'react'
import { api } from '../api.js'
import TexteSimple from '../components/TexteSimple.jsx'

const EXEMPLES = [
  'Quelle TVA pour une fenêtre PVC dans une maison de 1978 ?',
  'Quels accords fournisseurs arrivent à échéance ?',
  "Quel est le prix d'achat d'une baie coulissante alu ?",
  'Faut-il être RGE pour poser une porte d’entrée à 5,5 % ?',
]

// Bruno pose une question sur son référentiel (produits, règles TVA/RGE, accords).
// Chaque réponse affiche les sources lues par l'agent, pour pouvoir la vérifier.
export default function Questions() {
  const [question, setQuestion] = useState('')
  const [historique, setHistorique] = useState([]) // réponses, la plus récente en premier
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState(null)
  const [referentiel, setReferentiel] = useState(null)

  useEffect(() => {
    api.etatReferentiel().then(setReferentiel).catch(() => setReferentiel(null))
  }, [])

  async function poser(texte) {
    const q = texte.trim()
    if (q.length < 3 || enCours) return
    setEnCours(true)
    setErreur(null)
    try {
      const reponse = await api.poserQuestion(q)
      setHistorique((h) => [{ ...reponse, cle: Date.now() }, ...h])
      setQuestion('')
    } catch (e) {
      setErreur(e.message)
    } finally {
      setEnCours(false)
    }
  }

  return (
    <div className="page-etroite">
      <form
        className="carte"
        onSubmit={(e) => {
          e.preventDefault()
          poser(question)
        }}
      >
        <h1>Questions au référentiel</h1>
        <p className="discret">
          Posez une question sur vos produits, les règles de TVA et RGE ou vos accords fournisseurs. Le
          copilote ne répond qu'à partir du référentiel et cite ses sources.
          {referentiel && (
            <>
              {' '}
              Référentiel : {referentiel.produits} produits, {referentiel.regles} règles, {referentiel.accords}{' '}
              accords ({referentiel.origine === 'neo4j' ? 'graphe Neo4j' : 'fichier Excel'}).
            </>
          )}
        </p>

        <div className="exemples">
          <span className="discret">Exemples :</span>
          {EXEMPLES.map((ex) => (
            <button key={ex} type="button" className="bouton petit" onClick={() => setQuestion(ex)}>
              {ex}
            </button>
          ))}
        </div>

        <label htmlFor="question" className="libelle">
          Votre question
        </label>
        <div className="champ-question">
          <input
            id="question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Quelle TVA pour…"
            autoComplete="off"
          />
          <button className="bouton principal" type="submit" disabled={enCours || question.trim().length < 3}>
            {enCours ? 'Recherche…' : 'Demander'}
          </button>
        </div>
        {erreur && <p className="erreur">{erreur}</p>}
      </form>

      {enCours && <p className="discret">Le copilote consulte le référentiel…</p>}

      {historique.map((r) => (
        <Reponse key={r.cle} reponse={r} />
      ))}
    </div>
  )
}

function Reponse({ reponse }) {
  return (
    <article className="carte reponse">
      <p className="question-posee">{reponse.question}</p>
      <TexteSimple texte={reponse.reponse} />

      {reponse.sans_source && (
        <div className="alerte alerte-attention">
          <span className="niveau">attention</span>
          Aucune source du référentiel n'a été consultée : ne vous fiez pas à cette réponse sans vérifier.
        </div>
      )}
      {!reponse.sans_source && !reponse.sources_verifiees && (
        <div className="alerte alerte-info">
          <span className="niveau">info</span>
          La réponse ne cite pas ses sources : voici celles que le copilote a consultées.
        </div>
      )}

      {reponse.sources.length > 0 && (
        <>
          <h3>Sources</h3>
          <ul className="sources">
            {reponse.sources.map((s) => (
              <li key={`${s.type}:${s.id}`}>
                <strong>{s.id}</strong> {s.libelle && <>· {s.libelle}</>}
                <div className="discret">
                  {s.reference} · {s.origine}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {reponse.outils_appeles?.length > 0 && (
        <details>
          <summary className="discret">Recherches faites ({reponse.outils_appeles.length})</summary>
          <ul className="outils">
            {reponse.outils_appeles.map((o, i) => (
              <li key={i}>
                <code>{o.outil}</code>{' '}
                <span className="discret">
                  {Object.entries(o.arguments ?? {})
                    .map(([k, v]) => `${k} = ${JSON.stringify(v)}`)
                    .join(', ')}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  )
}
