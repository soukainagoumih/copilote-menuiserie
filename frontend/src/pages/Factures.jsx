import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { formatEuros, formatTaux } from '../format.js'
import Alertes from '../components/Alertes.jsx'

const PAIEMENT = { paye: 'Payée', inconnu: 'Paiement non indiqué' }

// Bruno envoie une facture fournisseur scannée : le copilote la lit, recalcule les totaux
// et compare les prix au catalogue. Tout reste « à vérifier » : rien n'est enregistré.
export default function Factures() {
  const [exemples, setExemples] = useState([])
  const [resultat, setResultat] = useState(null)
  const [enCours, setEnCours] = useState(null) // nom du fichier en cours de lecture
  const [erreur, setErreur] = useState(null)
  const [apercu, setApercu] = useState(null) // URL locale de l'image envoyée

  useEffect(() => {
    api.facturesExemples().then(setExemples).catch((e) => setErreur(e.message))
  }, [])

  // Libère l'aperçu précédent quand on en change.
  useEffect(() => () => apercu && URL.revokeObjectURL(apercu), [apercu])

  async function lire(nom, appel, image = null) {
    setEnCours(nom)
    setErreur(null)
    setResultat(null)
    setApercu(image)
    try {
      setResultat(await appel())
    } catch (e) {
      setErreur(e.message)
    } finally {
      setEnCours(null)
    }
  }

  function envoyerFichier(e) {
    const fichier = e.target.files?.[0]
    e.target.value = '' // pour pouvoir renvoyer le même fichier
    if (!fichier) return
    if (!['image/jpeg', 'image/png'].includes(fichier.type)) {
      setErreur('Image JPG ou PNG attendue.')
      return
    }
    lire(fichier.name, () => api.lireFacture(fichier), URL.createObjectURL(fichier))
  }

  return (
    <div className="pre-devis">
      <aside className="liste-devis">
        <label className={`bouton principal plein${enCours ? ' desactive' : ''}`}>
          Envoyer une facture scannée
          <input type="file" accept="image/jpeg,image/png" onChange={envoyerFichier} disabled={Boolean(enCours)} hidden />
        </label>
        <p className="discret">JPG ou PNG, 8 Mo maximum.</p>
        <h2 className="titre-section">Factures d'exemple</h2>
        <ul>
          {exemples.map((nom) => (
            <li key={nom}>
              <button
                className={resultat?.fichier === nom || enCours === nom ? 'element-liste actif' : 'element-liste'}
                onClick={() => lire(nom, () => api.lireFactureExemple(nom))}
                disabled={Boolean(enCours)}
              >
                {nom}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <section className="zone-devis">
        {erreur && <p className="erreur">{erreur}</p>}
        {enCours && <p className="discret">Lecture de « {enCours} »… (quelques secondes)</p>}
        {!enCours && !resultat && !erreur && (
          <div className="carte">
            <h1>Contrôle des factures fournisseurs</h1>
            <p className="discret">
              Choisissez une facture d'exemple ou envoyez un scan. Le copilote relève les lignes, refait les
              calculs, compare les prix à votre catalogue et signale les mentions manuscrites (payé, avoir…).
            </p>
          </div>
        )}
        {resultat && <ResultatFacture resultat={resultat} apercu={apercu} />}
      </section>
    </div>
  )
}

function ResultatFacture({ resultat, apercu }) {
  const f = resultat.extraction
  const c = resultat.controles
  return (
    <div className="fiche">
      <div className="carte en-tete-devis">
        <div>
          <h1>
            {f.fournisseur}
            {f.numero && <span className="discret"> · n° {f.numero}</span>}
          </h1>
          <p className="discret">
            {f.date ? `Facture du ${f.date}` : 'Date non lue'} · {resultat.fichier}
          </p>
          <p>
            <span className={`pastille ${resultat.fournisseur_dans_referentiel ? 'pastille-ok' : 'pastille-attention'}`}>
              {resultat.fournisseur_dans_referentiel ? 'Fournisseur connu' : 'Fournisseur hors référentiel'}
            </span>{' '}
            <span className={`pastille ${resultat.statut_paiement === 'paye' ? 'pastille-ok' : 'pastille-neutre'}`}>
              {PAIEMENT[resultat.statut_paiement] ?? resultat.statut_paiement}
            </span>
          </p>
        </div>
        <div className="total-en-tete">
          <span className="discret">Total TTC lu</span>
          <strong>{formatEuros(f.total_ttc)}</strong>
        </div>
      </div>

      {resultat.a_verifier_par_bruno && (
        <div className="bandeau-verifier">
          Lecture automatique : vérifiez les chiffres sur la facture avant de la saisir ou de la payer.
        </div>
      )}

      <Alertes alertes={resultat.alertes} />

      <h2 className="titre-section">Lignes lues</h2>
      <div className="carte tableau-defilant">
        <table className="tableau">
          <thead>
            <tr>
              <th>Désignation</th>
              <th className="nombre">Qté</th>
              <th className="nombre">PU HT</th>
              <th className="nombre">Montant HT</th>
              <th>Équivalent catalogue</th>
              <th className="nombre">Prix catalogue</th>
              <th className="nombre">Écart</th>
            </tr>
          </thead>
          <tbody>
            {resultat.lignes.map((l) => (
              <tr key={l.index}>
                <td>
                  {l.designation}
                  {l.ref_fournisseur && <div className="discret">réf. {l.ref_fournisseur}</div>}
                  {l.remarques?.map((r) => (
                    <div key={r} className="remarque-ligne">
                      {r}
                    </div>
                  ))}
                </td>
                <td className="nombre">{String(l.quantite).replace('.', ',')}</td>
                <td className="nombre">{formatEuros(l.prix_unitaire_ht)}</td>
                <td className="nombre">{formatEuros(l.montant_ht)}</td>
                <td>
                  {l.ref_produit ? (
                    <>
                      <strong>{l.ref_produit}</strong>
                      <div className="discret">{l.designation_catalogue}</div>
                    </>
                  ) : (
                    <span className="discret">Aucun</span>
                  )}
                </td>
                <td className="nombre">{formatEuros(l.prix_achat_catalogue_ht)}</td>
                <td className="nombre">
                  <Ecart valeur={l.ecart_prix_pct} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="deux-colonnes">
        <div className="carte totaux">
          <h2>Contrôle des totaux</h2>
          <dl>
            <dt>Somme des lignes</dt>
            <dd>{formatEuros(c.somme_lignes_ht)}</dd>
            <dt>
              Total HT imprimé <Controle ok={c.total_ht_ok} />
            </dt>
            <dd>{formatEuros(f.total_ht)}</dd>
            <dt>
              TVA {formatTaux(f.taux_tva_pct)} <Controle ok={c.tva_ok} />
            </dt>
            <dd>{formatEuros(f.montant_tva)}</dd>
            <dt className="ttc">
              Total TTC <Controle ok={c.ttc_ok} />
            </dt>
            <dd className="ttc">{formatEuros(f.total_ttc)}</dd>
          </dl>
        </div>

        <div className="carte">
          <h2>Mentions manuscrites</h2>
          {f.mentions_manuscrites.length ? (
            <ul>
              {f.mentions_manuscrites.map((m) => (
                <li key={m}>« {m} »</li>
              ))}
            </ul>
          ) : (
            <p className="discret">Aucune mention relevée.</p>
          )}
        </div>
      </div>

      {apercu && (
        <details className="carte" open>
          <summary>Facture envoyée</summary>
          <img className="apercu-facture" src={apercu} alt={`Scan de la facture ${resultat.fichier}`} />
        </details>
      )}
    </div>
  )
}

// Vérifié / faux / pas vérifiable (valeur absente de la facture) : toujours un mot, pas seulement une couleur.
function Controle({ ok }) {
  if (ok === null || ok === undefined) return <span className="pastille pastille-neutre">non vérifiable</span>
  return ok ? <span className="pastille pastille-ok">✓ juste</span> : <span className="pastille pastille-bloquant">✗ faux</span>
}

function Ecart({ valeur }) {
  if (valeur == null) return <span className="discret">—</span>
  const signe = valeur > 0 ? '+' : ''
  const fort = Math.abs(valeur) >= 15 // même seuil que l'agent (SEUIL_ECART_PRIX_PCT)
  return (
    <span className={fort ? (valeur > 0 ? 'ecart ecart-cher' : 'ecart ecart-bas') : 'ecart'}>
      {signe}
      {String(valeur).replace('.', ',')} %
    </span>
  )
}
