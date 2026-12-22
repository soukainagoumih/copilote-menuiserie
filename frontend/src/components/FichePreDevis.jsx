import { Fragment, useState } from 'react'
import { api } from '../api.js'
import { formatDate, formatEuros, formatTaux } from '../format.js'
import Statut from './Statut.jsx'
import LigneDevis from './LigneDevis.jsx'

const ORDRE_ALERTES = { bloquant: 0, attention: 1, info: 2 }

// Affiche un pré-devis. En brouillon, Bruno peut corriger les lignes puis valider.
// Les totaux affichés après une correction sont un aperçu : l'API refait le calcul à la validation.
export default function FichePreDevis({ devis, onValide }) {
  const modifiable = devis.statut === 'brouillon'
  const [modifs, setModifs] = useState({}) // index de ligne -> { quantite, prix_fourniture_unitaire_ht, taux_tva, supprimer }
  const [validePar, setValidePar] = useState('Bruno')
  const [commentaire, setCommentaire] = useState('')
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState(null)

  const fiche = devis.fiche ?? {}
  const lignes = devis.lignes.map((l) => apercuLigne(l, modifs[l.index]))
  const restantes = lignes.filter((l) => !l.supprimee)
  const aChiffrer = restantes.filter((l) => l.total == null)
  const corrige = Object.keys(modifs).length > 0
  const totaux = corrige ? apercuTotaux(restantes) : devis.totaux
  const alertes = [...devis.alertes].sort((a, b) => ORDRE_ALERTES[a.niveau] - ORDRE_ALERTES[b.niveau])

  function modifier(index, champ, valeur) {
    setModifs((m) => {
      const ligne = { ...m[index], [champ]: valeur }
      if (valeur === undefined) delete ligne[champ]
      const suite = { ...m, [index]: ligne }
      if (Object.keys(ligne).length === 0) delete suite[index]
      return suite
    })
  }

  async function valider() {
    setEnCours(true)
    setErreur(null)
    const corrections = Object.entries(modifs).map(([index, m]) => ({ index: Number(index), ...m }))
    try {
      onValide(
        await api.validerPreDevis(devis.id, {
          valide_par: validePar.trim(),
          corrections,
          commentaire: commentaire.trim() || null,
        }),
      )
    } catch (e) {
      setErreur(e.message)
    } finally {
      setEnCours(false)
    }
  }

  return (
    <div className="fiche">
      <div className="carte en-tete-devis">
        <div>
          <h1>
            {fiche.client || 'Client inconnu'}
            {fiche.ville && <span className="discret"> · {fiche.ville}</span>}
          </h1>
          <p className="discret">
            Créé le {formatDate(devis.cree_le)}
            {fiche.date_visite && ` · visite du ${fiche.date_visite}`}
            {fiche.annee_construction && ` · construit en ${fiche.annee_construction}`}
            {fiche.budget_max_ttc && ` · budget ${formatEuros(fiche.budget_max_ttc)} TTC`}
          </p>
        </div>
        <div className="total-en-tete">
          <Statut statut={devis.statut} />
          <strong>{formatEuros(totaux.total_ttc)} TTC</strong>
        </div>
      </div>

      {devis.validation && (
        <div className="bandeau-valide">
          Validé par <strong>{devis.validation.par}</strong> le {formatDate(devis.validation.le)}
          {devis.validation.commentaire && <> : « {devis.validation.commentaire} »</>}
        </div>
      )}

      {alertes.length > 0 && (
        <div className="alertes">
          {alertes.map((a) => (
            <div key={a.message} className={`alerte alerte-${a.niveau}`}>
              <span className="niveau">{a.niveau}</span>
              {a.message}
            </div>
          ))}
        </div>
      )}

      {(devis.questions.length > 0 || devis.elements_reportes.length > 0) && (
        <div className="deux-colonnes">
          {devis.questions.length > 0 && (
            <div className="carte">
              <h2>Questions à poser</h2>
              <ul>
                {devis.questions.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
          )}
          {devis.elements_reportes.length > 0 && (
            <div className="carte">
              <h2>Reporté par le client</h2>
              <ul>
                {devis.elements_reportes.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <h2 className="titre-section">Lignes du pré-devis</h2>
      {lignes.map((l) => (
        <LigneDevis
          key={l.ligne.index}
          apercu={l}
          modifiable={modifiable}
          modifier={(champ, valeur) => modifier(l.ligne.index, champ, valeur)}
        />
      ))}

      <div className="deux-colonnes">
        <div className="carte">
          <h2>Mentions à reporter sur le devis</h2>
          {devis.mentions_devis?.length ? (
            <ul>
              {devis.mentions_devis.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          ) : (
            <p className="discret">Aucune.</p>
          )}
        </div>

        <div className="carte totaux">
          <h2>Totaux{corrige && <span className="discret"> (aperçu)</span>}</h2>
          <dl>
            <dt>Total HT</dt>
            <dd>{formatEuros(totaux.total_ht)}</dd>
            {totaux.tva.map((t) => (
              <Fragment key={t.taux}>
                <dt>
                  TVA {formatTaux(t.taux)} <span className="discret">sur {formatEuros(t.base_ht)}</span>
                </dt>
                <dd>{formatEuros(t.montant)}</dd>
              </Fragment>
            ))}
            <dt className="ttc">Total TTC</dt>
            <dd className="ttc">{formatEuros(totaux.total_ttc)}</dd>
          </dl>
          {!totaux.complet && <p className="erreur">Des lignes restent à chiffrer : total incomplet.</p>}
          {corrige && <p className="discret">Le calcul définitif est refait par le serveur à la validation.</p>}
        </div>
      </div>

      {modifiable && (
        <div className="carte validation">
          <h2>Validation</h2>
          <div className="champs-validation">
            <label>
              <span className="libelle">Validé par</span>
              <input value={validePar} onChange={(e) => setValidePar(e.target.value)} />
            </label>
            <label className="large">
              <span className="libelle">Commentaire (facultatif)</span>
              <input value={commentaire} onChange={(e) => setCommentaire(e.target.value)} />
            </label>
          </div>
          {aChiffrer.length > 0 && (
            <p className="erreur">
              Saisissez le prix des lignes hors catalogue (ou supprimez-les) avant de valider.
            </p>
          )}
          {restantes.length === 0 && <p className="erreur">Le pré-devis ne contient plus aucune ligne.</p>}
          {erreur && <p className="erreur">{erreur}</p>}
          <div className="actions">
            <button
              className="bouton principal"
              onClick={valider}
              disabled={enCours || aChiffrer.length > 0 || restantes.length === 0 || validePar.trim().length < 2}
            >
              {enCours ? 'Validation…' : 'Valider le pré-devis'}
            </button>
          </div>
        </div>
      )}

      <details className="carte">
        <summary>Sources utilisées ({devis.sources.length})</summary>
        <ul className="sources">
          {devis.sources.map((s) => (
            <li key={`${s.type}:${s.id}`}>
              <strong>{s.id}</strong> {s.libelle && <>· {s.libelle}</>}
              <div className="discret">
                {s.reference} · {s.origine}
              </div>
            </li>
          ))}
        </ul>
      </details>

      {devis.notes && (
        <details className="carte">
          <summary>Notes de chantier d'origine</summary>
          <pre className="notes">{devis.notes}</pre>
        </details>
      )}
    </div>
  )
}

// Applique les corrections en cours à une ligne, pour l'affichage.
// Une ligne hors catalogue n'a pas de coût de pose : le prix saisi est pose comprise.
function apercuLigne(ligne, modif = {}) {
  const quantite = modif.quantite ?? ligne.quantite
  const prix = modif.prix_fourniture_unitaire_ht ?? ligne.prix_fourniture_unitaire_ht
  const pose = ligne.cout_pose_unitaire_ht ?? 0
  const total = prix == null ? null : arrondi(quantite * (prix + pose))
  return {
    ligne,
    modif,
    quantite,
    prix,
    tauxTva: modif.taux_tva ?? ligne.taux_tva,
    total: modif.quantite === undefined && modif.prix_fourniture_unitaire_ht === undefined ? ligne.total_ligne_ht : total,
    supprimee: Boolean(modif.supprimer),
  }
}

function apercuTotaux(lignes) {
  const parTaux = new Map()
  let totalHt = 0
  for (const l of lignes) {
    if (l.total == null) continue
    totalHt += l.total
    parTaux.set(l.tauxTva, (parTaux.get(l.tauxTva) ?? 0) + l.total)
  }
  const tva = [...parTaux.entries()]
    .sort(([a], [b]) => a - b)
    .map(([taux, base]) => ({ taux, base_ht: arrondi(base), montant: arrondi((base * taux) / 100) }))
  const totalTva = tva.reduce((s, t) => s + t.montant, 0)
  return {
    total_ht: arrondi(totalHt),
    tva,
    total_ttc: arrondi(totalHt + totalTva),
    complet: lignes.length > 0 && lignes.every((l) => l.total != null),
  }
}

function arrondi(x) {
  return Math.round(x * 100) / 100
}
