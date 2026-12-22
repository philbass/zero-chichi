# CLAUDE.md — Zéro Chichi Admin

App d'administration de Zéro Chichi : Eric y ajoute ses recettes depuis son téléphone, sans passer par Claude.
Les règles du fichier `CLAUDE.md` à la racine s'appliquent aussi ici (français simple, sans jargon,
branche + Pull Request, rien sur `main` sans l'accord d'Eric). Ce fichier ajoute ce qui est propre à l'admin.

- Adresse : **https://zc-admin.philbass.workers.dev/** — démonstration sans clé ni envoi : `…/?demo`
- Le relais n'accepte que les appels venant de `https://zero-chichi.com` (et du poste de développement) ;
  les illustrations affichées viennent de `https://zero-chichi.com/` (`SITE` dans `admin/api.js`).
- Icône : fond vert profond, casserole orange, bandeau orange « ADMIN » (`admin/public/icon-*.png`)

## Règles propres à l'admin

- **Fusion des Pull Requests** : Eric valide ; il peut simplement écrire « fusionne » dans la conversation
  et Claude fusionne. Pas de fusion automatique, même pour une petite correction (choix d'Eric, nov. 2026).
- **Changement visuel** de l'admin : maquette ou captures (mode `?demo`) avant de coder pour de bon.
- **Ne jamais remettre l'admin sous `philbass.github.io/zero-chichi/`** : le téléphone la prend alors pour
  une page de Zéro Chichi (« application déjà installée ») et ne peut pas l'installer à part.
  `public/admin/index.html` (côté Zéro Chichi) redirige seulement l'ancienne adresse.
- Les clés ne passent jamais par l'app ni par Claude : Eric les colle lui-même dans les secrets GitHub.

## Comment ça marche

```
Téléphone (admin/)  ──X-Admin-Code──▶  Relais Cloudflare (worker-admin/)  ──▶  Claude · Gemini · GitHub
```

Parcours : photo(s) et/ou texte → **Claude** met en forme → **Gemini** dessine l'illustration →
aperçu (modifier, « Autre illustration ») → date → **publication**.

| Fichier | Rôle |
|---|---|
| `admin/Admin.jsx` | Tous les écrans : code d'accès, accueil, saisie, traitement, aperçu, modifier, publication, calendrier, recettes, réglages. Brouillon gardé sur le téléphone (`localStorage` `zca:brouillon`). |
| `admin/Repliques.jsx` | La réponse du cuisinier : carte de l'accueil, liste (Programmées / Réserve, recherche) et ajout d'une réplique. |
| `admin/LiensAstuce.jsx` + `admin/liens.js` | Écran Modifier : l'astuce et ses recettes liées (tests : `node admin/test/liens.test.mjs`). |
| `admin/api.js` | Appels au relais (même adresse que l'app) ; mode `?demo` avec des réponses simulées. |
| `admin/illus.js` | Prompt d'illustration : le même que `scripts/illustrer.mjs` (style, mise en scène selon la catégorie). |
| `admin/admin.css` | Styles, mêmes couleurs et polices que Zéro Chichi. |
| `admin/public/` | Icônes, manifeste, service worker (ne garde jamais les réponses du relais). |
| `worker-admin/src/index.js` | Relais : `GET /etat`, `GET /recette?id=`, `POST /former` (Claude), `POST /illustrer` (Gemini), `POST /publier`, `POST /corriger` (GitHub), `GET /repliques`, `POST /replique` (La réponse du cuisinier). |
| `worker-admin/wrangler.toml` | Nom `zc-admin`, modèles (`CLAUDE_MODEL`, `GEMINI_MODEL`), dossier de l'app (`../dist-admin`). |
| `vite.admin.config.js` | Build de l'app → `dist-admin/`. |
| `.github/workflows/admin.yml` | À chaque envoi sur `main` qui touche l'admin (ou `src/`) : build de l'app + mise en ligne du relais avec les secrets. Coupé quelques jours fin nov. 2026 (blocage GitHub), **de nouveau actif** (vérifié le 10 déc. 2026 : chaque mise à jour passe). Secours depuis le PC d'Eric : `deployer-admin.bat`. |

Code partagé avec Zéro Chichi (une modification là-bas touche aussi l'admin) : `src/imageTools.js`
(détourage), `src/nutrition.js` (macros), `src/season.js`, `src/lib.js`, `scripts/illustrations/`.

## Publication d'une recette

- **Envoi direct sur `main`**, sans Pull Request : un seul commit avec la ligne ajoutée à la fin de
  `ALL_RECIPES` dans `src/data.js` (format JSON, un objet par ligne) et `public/assets/illus/<id>.webp`.
  C'est l'aperçu dans l'app qui vaut validation. La date `added` fait le reste (date future = programmée).
- Identifiant déjà pris → `-2`, `-3`… Si `main` a bougé pendant l'envoi, le relais recommence (3 essais).
- « Prochain créneau libre » = premier lundi, mercredi ou vendredi libre après la dernière recette programmée.

## Corriger une recette existante (nov. 2026)

- Onglet **Recettes** (« En ligne » / « À venir »), Calendrier et « À venir » de l'accueil : toucher une
  recette l'ouvre (`GET /recette`, ligne de `src/data.js` lue sans l'exécuter par `lireObjet()` : les
  anciennes lignes sont écrites en JavaScript, clés sans guillemets, `'…'`).
- Brouillon de correction à part (`localStorage` `zca:edition`), pour ne pas écraser une nouvelle recette en cours.
- **En ligne** : « Envoyer » met à jour directement, même date. **Programmée** : « Valider » → garder la
  date, en choisir une autre ou tout de suite.
- `POST /corriger` remplace la ligne sur place (même identifiant : liens et favoris conservés), en JSON,
  champs inconnus gardés. Nouvelle illustration → nouveau nom `<id>-<horodatage>.webp` (pas de vieille
  image en cache sur les téléphones), l'ancienne est supprimée si aucune autre recette ne s'en sert.
  Commit direct sur `main` « Correction : … depuis Zéro Chichi Admin ».
- Écran Modifier : un ingrédient dont la ligne n'a pas été touchée est gardé tel quel (la relecture du
  texte arrondit certains cas : « 6 à 8 gousses », ¼…).

## Lier une recette dans l'astuce (déc. 2026)

- Écran Modifier : l'astuce s'affiche en texte simple (jamais les `[[id|texte]]`), avec dessous les recettes liées
  (croix pour retirer) et « Lier une recette » (recherche ; les recettes nommées dans l'astuce sont proposées en premier).
- Le lien se pose sur le texte sélectionné, sinon sur le nom de la recette trouvé dans l'astuce (accents et petits
  mots ignorés), sinon « Voir aussi : … » est ajouté à la fin. Texte du lien effacé ensuite : remis à la fin, avec un avertissement.
- Une recette programmée peut être liée : Zéro Chichi n'affiche sa vignette qu'à partir de sa date.

## La réponse du cuisinier (déc. 2026)

- Carte verte sur l'accueil (réplique du jour, « N programmées · N en réserve », « Voir et ajouter ») →
  écran **Répliques** : onglets Programmées (de la veille à dans un an, aujourd'hui surligné, recherche par mot)
  et Réserve. Toucher une date ouvre l'ajout sur ce jour ; toucher une réplique de la réserve la reprend.
- Ajout : question + réponse, puis **à une date** (elle remplace celle du jour, qui part dans la réserve : rien
  n'est perdu ; l'écran montre laquelle) ou **dans la réserve, sans date**. Maquette validée par Eric le 10 déc.
- Relais : `GET /repliques` lit `src/repliques.js` ; `POST /replique { q, r, date: 'MM-JJ' | null, origine? }`
  réécrit le fichier (`src/repliquesFichier.js`, partagé, testé sans exécuter le fichier) et fait un commit
  **direct sur `main`** « Réplique du cuisinier le JJ/MM : … depuis Zéro Chichi Admin » (3 essais si `main` a
  bougé). `origine` = texte d'une réplique de la réserve qu'on programme : retirée de la réserve.
  Limites : question 160 caractères, réponse 220. Le 29 février est ramené au 28.
- L'envoi prend souvent 10 à 20 secondes (plusieurs appels à GitHub) : message « Envoi en cours… » pendant
  l'attente ; au bout d'une minute sans réponse, l'app arrête d'attendre, recharge la liste et propose « Réessayer ».
- Mode `?demo` : calendrier lu dans `src/repliques.js`, changements gardés en mémoire seulement.

## Claude (mise en forme)

- Consignes et exemples construits dans `consignes()` du relais, à partir de `src/data.js` (quelques
  recettes en exemple + la liste des recettes existantes pour les liens `[[id|texte]]` de l'astuce).
- Réponse attendue via l'outil `recette` (schéma `SCHEMA`), avec `tool_choice: auto` : **le modèle
  `claude-opus-5-5` refuse `tool_choice` « tool » / « any »** (erreur 400). Filet de sécurité : recette
  lue aussi si Claude la renvoie en JSON dans son texte.
- `remarques` : ce que Claude a dû deviner, affiché à Eric dans l'aperçu, jamais publié.

## Avis des utilisateurs (onglet Avis, déc. 2026)

- L'app appelle directement le service des avis `https://avis.philbass.workers.dev` (`AVIS` dans `admin/api.js`,
  routes `/admin/avis?vue=a-relire|publies|refuses` et `/admin/decision`), avec le même code d'accès
  (secret `ADMIN_CODE`, copié aussi sur ce service par `.github/workflows/avis.yml`). Le relais n'y est pour rien.
- À relire : commentaires retenus par le tri automatique (lien, mail, téléphone, mot interdit) → Publier / Refuser ;
  commentaires signalés (visibles, ou masqués au 3e signalement) → Garder / Retirer. Pastille du nombre sur l'onglet
  et rappel sur l'accueil. Démonstration : `?demo`.
- Le service lui-même est décrit dans le `CLAUDE.md` racine (ligne `worker-avis/`).

## Secrets (dépôt GitHub › Settings › Secrets and variables › Actions)

| Secret | Contenu |
|---|---|
| `ADMIN_CODE` | Code d'accès choisi par Eric (tapé une fois sur le téléphone) |
| `ANTHROPIC_API_KEY` | Clé Claude (console.anthropic.com, facturation à part de l'abonnement Claude) |
| `GEMINI_API_KEY` | Clé Gemini (déjà utilisée par les illustrations automatiques) |
| `ADMIN_GITHUB_TOKEN` | Jeton GitHub « fine-grained », dépôt zero-chichi seulement, Contents en lecture/écriture. **Expire** : à renouveler (même nom de secret), puis relancer le workflow « Publier Zéro Chichi Admin ». |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | Partagés avec les liens courts (`worker/`) et les avis (`worker-avis/`, le jeton doit avoir aussi le droit « D1 : Edit ») |

Après un changement de secret, relancer le workflow (onglet Actions › « Publier Zéro Chichi Admin » ›
Run workflow) : les secrets ne sont copiés sur Cloudflare qu'à la mise en ligne.

## Vérifier

```bash
npx vite build -c vite.admin.config.js     # l'app
npx eslint admin worker-admin
cd worker-admin && npx wrangler@4 deploy --dry-run   # la configuration Cloudflare
```

Pour les captures : `npx vite preview` après le build, puis ouvrir l'app avec `?demo`.
