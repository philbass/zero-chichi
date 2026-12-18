# CLAUDE.md — Zéro Chichi

Appli de recettes courtes et simples, en français. PWA installable (téléphone, tablette).
Adresse principale : **https://zero-chichi.com/** (Cloudflare Pages, projet `zero-chichi-app`, depuis le 28 nov. 2026,
après le blocage temporaire du compte GitHub). L'ancienne adresse https://philbass.github.io/zero-chichi/ reste
publiée en parallèle pour les téléphones qui ont installé l'app depuis là.

Le propriétaire (Eric) n'est pas développeur : réponds-lui en français, simplement, sans jargon.

## Règles de travail

- **Rien ne part sur `main` sans validation.** Un envoi sur `main` publie immédiatement l'app.
  Travaille sur une branche, ouvre une Pull Request, montre un aperçu (capture, maquette ou description
  claire) et attends l'accord d'Eric avant de fusionner.
- **Changements visuels** : toujours une maquette ou un aperçu avant de coder pour de bon.
- Les nouveautés visibles par l'utilisateur s'ajoutent en tête de `src/news.js` (page « Quoi de neuf ? »).
  Les nouvelles recettes y apparaissent toutes seules grâce à leur champ `added` : pas besoin de les lister.
- Ne pas réintroduire la commande vocale : abandonnée (trop aléatoire). La lecture à voix haute, elle, reste.

## Commandes

```bash
npm install
npm run dev      # développement
npm run build    # vite build + precache.mjs (liste des fichiers pour le hors ligne) → dist/
npm run lint     # ESLint (quelques erreurs/avertissements existants, à ne pas aggraver)
```

Pas de tests automatisés : vérifie au minimum que `npm run build` passe.

## Architecture

React 19 + Vite, JavaScript (pas de TypeScript), aucune bibliothèque d'interface. Seule dépendance
en plus de React : `qrcode-generator`. `vite.config.js` utilise `base: './'` (chemins relatifs).

| Fichier | Rôle |
|---|---|
| `src/App.jsx` | Presque toute l'interface : accueil, recherche, catégories, fiche recette, mode cuisine, favoris, courses |
| `src/data.js` | **Toutes les recettes** (`ALL_RECIPES`) et la liste des catégories `CATS` |
| `src/store.js` | Recettes perso et modifications de l'utilisateur (localStorage `zc:userdata` ; base partagée quand l'app tourne dans une page Claude) |
| `src/RecipeEditor.jsx` | Saisie d'une recette perso (photo, titre, ingrédients, étapes, « Coller une recette entière ») |
| `src/lib.js` | Utilitaires : formats de temps/quantités, analyse de texte de recette, prompts IA, images |
| `src/season.js` | Saison d'une recette devinée d'après ingrédients et type de plat |
| `src/seasonLogo.jsx` | Accessoire aquarelle du logo, qui change selon la date (`public/assets/saisons/`) : saisons, Noël/Nouvel An, et 16 animations de l'année (`EVENTS`, 3 jours avant et après chaque fête, dates variables calculées depuis Pâques) |
| `src/news.js` | Journal des nouveautés (le plus récent en premier) |
| `src/cuisinier.jsx` + `src/repliques.js` + `src/repliquesFichier.js` | Rubrique « La réponse du cuisinier » en haut de l'accueil : une réplique par jour (voir la section dédiée) |
| `src/onboarding.jsx` | Visite guidée vidéo au format « Stories », affichée au premier lancement |
| `src/speech.js` | Lecture à voix haute (voix française de France par défaut) |
| `src/timers.jsx`, `share.jsx`, `shareCard.js`, `print.jsx`, `nutrition.js`, `pull.jsx` | Minuteurs, partage (lien + QR code), impression A4, macros, tirer pour actualiser |
| `src/stats.js` | Statistiques GoatCounter (`zerochichi`), actives seulement sur `zero-chichi.com` |
| `src/imageTools.js` | Détourage des illustrations (partagé avec le script d'illustration) |
| `public/sw.js` | Service worker hors ligne (cache `zero-chichi-vN`) |
| `src/shortLink.js` + `worker/` | Liens courts des recettes perso : service Cloudflare `lien.philbass.workers.dev` (KV `PARTAGES`, recettes gardées un an), mis en ligne par `.github/workflows/lien.yml` (secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`). Sans réponse en 4 s, l'app garde le lien long. |
| `src/avis.js` + `src/avisUI.jsx` + `worker-avis/` | Notes et commentaires des recettes du catalogue (pas des recettes perso) : service Cloudflare `avis.philbass.workers.dev`, base D1 `zc-avis` (tables dans `worker-avis/migrations/`), mis en ligne par `.github/workflows/avis.yml` (crée la base au premier passage ; jeton Cloudflare avec le droit « D1 : Edit », secret `ADMIN_CODE` partagé avec l'admin). Publication automatique, sauf lien, adresse mail, numéro ou mot interdit (`worker-avis/src/moderation.js`, tests : `node worker-avis/test/moderation.test.mjs`) : l'avis attend alors une décision dans l'onglet Avis de l'admin. Masqué au 3e signalement. Moyenne affichée dès 3 notes (pastille des vignettes, tri « Mieux notées »). `src/ui.jsx` : feuille du bas et icônes partagées. Essais en local : `cd worker-avis && npx wrangler@4 d1 migrations apply zc-avis --local && npx wrangler@4 dev --port 8788`, puis `VITE_AVIS_API=http://localhost:8788 npm run dev`. |
| `pages-recettes.mjs` | Au build : une page par recette publiée (`dist/r/<id>/`, aperçu illustré `og.jpg`) qui ouvre `#recette=<id>` ; `public/404.html` rattrape les recettes publiées depuis le dernier build. |

## Ajouter une recette

Dans `src/data.js`, un objet par ligne dans `ALL_RECIPES` :

```js
{"id":"tartiflette","added":"2026-11-13","img":"tartiflette.webp","name":"Tartiflette",
 "cats":["Plats"],"t":50,"p":4,
 "ing":[[1,"kg","pommes de terre"],[200,"g","lardons fumés"],["","","sel, poivre"]],
 "steps":["Fais fondre les oignons émincés.","Enfourne 20 min."],
 "tip":"Accompagne d'une [[sauce-gribiche|sauce gribiche]]."}
```

- `id` : unique, en minuscules avec tirets. Sert aussi de nom d'image (`public/assets/illus/<id>.webp`).
- `added` : date AAAA-MM-JJ. **Une date future = publication programmée** : la recette reste cachée
  jusqu'à ce jour-là, sans remise en ligne. Rythme actuel : lundi, mercredi et vendredi, dans un
  ordre qui suit les saisons. Montrer la liste et les recettes à Eric avant de programmer.
- `cats` : catégories prises dans `CATS` (Apéro, Cakes, Entrées, Soupe, Plats, Viandes,
  Pâtes, Tartes salées, Accompagnement, Sauces, Pain, Desserts — ordre d'un repas, cakes salés à l'apéro).
- `t` : temps actif en minutes ; `p` : portions de base.
- `ing` : `[quantité, unité, nom]`. Quantité vide ou texte libre (`"300 à 400 g"`) si non ajustable.
- Facultatifs : `tip` (astuce ; lien vers une autre recette avec `[[id|texte]]`), `wait`
  (`[minutes, "de repos"]` : marinade, repos, au frais…), `yield` (`["croque","croques"]` au lieu de
  « pers. »), `parts`, `season` (forcer la saison : `['été']`, `[]` = toute l'année).

**Style de rédaction** : tutoiement, étapes courtes (une action par étape), précisions dans `tip`.

## La réponse du cuisinier (accueil)

Carte verte en haut de l'accueil, juste sous le logo (mise en ligne le 10 déc. 2026, PR #33) : une question
sérieuse, une réponse lunaire liée à la cuisine. Une seule réplique par jour, la même pour tout le monde,
pour donner envie de revenir chaque jour. Maquette validée : version A « carte verte, réponse à révéler »
(canvas Claude Design « Zéro Chichi – La réponse du cuisinier »).

- `src/repliques.js` : `CALENDRIER`, un objet `'MM-JJ': [question, réponse]` avec **365 dates**, du 1er janvier
  au 31 décembre. Le 29 février reprend la réplique du 28. Pas de doublon de question.
- `src/cuisinier.jsx` : `repliqueDuJour(date)` (date locale du téléphone) et la carte `CuisinierCard`, appelée
  dans l'accueil de `src/App.jsx` juste après « Des recettes courtes. Rien de plus. ».
- Fonctionnement : la question s'affiche, « Voir la réponse » la découvre ; elle reste découverte jusqu'au
  lendemain (localStorage `zc-cuisinier-vu` = date du jour). Bouton « Partager » : texte de la réplique + lien
  de l'app (`shareLink`, sinon « Lien copié »). « La suivante, demain. »
- Statistiques GoatCounter : événements `cuisinier-revele` et `cuisinier-partage`.
- Ordre : rangé selon les saisons (soupes et fondues en hiver, barbecue et tomates en été, champignons en
  automne…) et les fêtes à date fixe. Dates réservées à garder telles quelles :

  | Date | Réplique (question) |
  |---|---|
  | 10 déc. | Tu préfères ton père ou ta mère ? (« Je préfère le lard », réplique fétiche d'Eric, jour du lancement) |
  | 9 déc. | Tu reviens demain ? |
  | 21, 24, 25, 26 déc. | Calme ou sanguin (bouillon) · Maison de rêve (pain d'épices) · Père Noël · Dire au revoir (restes) |
  | 31 déc., 1er et 2 janv. | Regrets de l'année · Bonnes résolutions · Objectif de l'année |
  | 6 janv. | Tu as de la chance ? (la fève) |
  | 1er, 2, 14, 15 févr. | Sixième sens (crêpes) · Goût du risque (Chandeleur) · Amour (Saint-Valentin) · Coup de foudre |
  | 20 mars, 1er avril | Main verte (printemps) · Tu sais mentir ? (poisson d'avril) |
  | 1er et 8 mai | Sérieux au travail · Paix ou guerre |
  | 20, 21, 22 juin | Sens du rythme · Instrument (Fête de la musique) · Musique classique |
  | 14 juillet, 5 et 15 août | Sens de la fête · Économies d'énergie (œufs sur le capot) · Voyages |
  | 1er, 2, 3 sept. | Études · Mauvais souvenir (cantine) · Âme d'un leader (rentrée) |
  | 23 sept. | Aimes la nature (champignons, automne) |
  | 30, 31 oct., 1er, 2, 11 nov. | Cauchemars · Fantôme (Halloween) · Vie après la mort · Réincarnation · Faire la paix |

  Pâques, Mardi gras, fête des mères/pères (dates variables) n'ont pas de réplique dédiée.
- `RESERVE` (même fichier) : répliques mises de côté, sans date (remplacées ou ajoutées pour plus tard).
- **Eric ajoute ses répliques lui-même depuis Zéro Chichi Admin** (écran Répliques, voir `admin/CLAUDE.md`) :
  commit direct sur `main`, puis mise en ligne automatique. Une réplique programmée à une date remplace celle
  du jour, qui part dans `RESERVE`. Lecture/écriture du fichier : `src/repliquesFichier.js` (une réplique par
  ligne, en JSON : garder ce format si on édite à la main).
- Modifier une réplique à la main : changer le texte à sa date dans `src/repliques.js`. En ajouter de nouvelles
  (année 2) : remplacer les textes date par date en gardant 365 entrées. Les montrer à Eric avant.
- Référence complète des textes (numérotation d'écriture, pas l'ordre du calendrier) : doc Claude
  « QR – Questions sérieuses, réponses en cuisine » (https://claude.ai/artifact/GURmcTrVBbZmDmGpHS4FmB),
  dont la section « Calendrier dans l'appli » reprend les dates réservées ; l'ordre complet, date par date,
  fait foi dans `src/repliques.js`.
- Style : tutoiement, question courte et sérieuse, réponse drôle qui ramène toujours à la cuisine,
  pas de marque, pas de personne réelle.

## Illustrations

Style « carnet » : encre sépia et aquarelle, fond retiré, **aucun texte dans l'image**.
Image par défaut (ustensiles) : `public/assets/illus/_defaut.webp`.

Génération automatique (`.github/workflows/illustrations.yml` → `scripts/illustrer.mjs`, API Gemini,
secret `GEMINI_API_KEY`) : sur toute branche autre que `main` qui modifie `src/data.js`, les recettes
sans image reçoivent la leur, commitée sur la branche, avec un aperçu posté sur la Pull Request.

- Prompt : `scripts/illustrations/style.txt` ; mises en scène variées par catégorie : `scenes.json`.
- Refaire une image : commentaire `/refaire id1 id2` sur la PR (par le propriétaire), ou ajouter
  l'identifiant dans `scripts/illustrations/a-refaire.txt`.

## Mise en ligne et hors ligne

- `.github/workflows/pages.yml` (« Publier Zéro Chichi ») : à chaque envoi sur `main`, un seul build publié
  sur **Cloudflare Pages** (zero-chichi.com ; la branche de production du projet est lue dans Cloudflare) et sur
  GitHub Pages (ancienne adresse). Les recettes ajoutées ou corrigées depuis l'admin partent donc toutes seules.
- Secours, depuis le PC d'Eric (`C:\zero-chichi\zero-chichi-main`, copie sans Git) : `npm run deploy`
  (site) et `npm run deploy:admin` ou `deployer-admin.bat` (admin).
- Les liens de partage, les pages par recette (`pages-recettes.mjs`) et les statistiques utilisent zero-chichi.com.
- Quand un changement doit forcer la mise à jour du cache hors ligne, incrémente `CACHE` dans
  `public/sw.js` (`zero-chichi-v6` → `v7`…).
- Les vidéos `.mp4` sont exclues du précache.

## Zéro Chichi Admin (`admin/` + `worker-admin/`)

App séparée et installable pour qu'Eric ajoute ses recettes depuis son téléphone :
https://zc-admin.philbass.workers.dev/ — **tout le détail est dans `admin/CLAUDE.md`**, à lire avant
de toucher à `admin/`, `worker-admin/`, `vite.admin.config.js` ou `.github/workflows/admin.yml`.

À retenir ici : les recettes publiées depuis l'admin arrivent **directement sur `main`** (commit
« Nouvelle recette : … depuis Zéro Chichi Admin ») ; ce n'est pas une anomalie. Et les fichiers partagés
(`src/imageTools.js`, `src/nutrition.js`, `src/season.js`, `src/lib.js`, `scripts/illustrations/`) servent aussi à l'admin.

## Appli Android (Google Play)

- Dossier `android/` : appli « Trusted Web Activity » générée avec Bubblewrap (`android/twa-manifest.json`),
  identifiant **`com.zerochichi.app`**. Elle ouvre https://zero-chichi.com en plein écran : toute mise à jour
  du site arrive dans l'appli sans nouvelle version sur le Play Store. Une nouvelle version n'est utile que pour
  changer l'icône, le nom, les couleurs ou le comportement Android.
- Construction : `.github/workflows/android.yml`, lancé à la main (Actions › « Appli Android (Play Store) ») ;
  le numéro de version augmente tout seul (`github.run_number`). Sur une PR qui touche `android/`, il vérifie
  seulement que l'appli se construit, sans signature.
- Signature : clé d'importation `zero-chichi-upload.keystore` (alias `zerochichi`) dans les secrets
  `ANDROID_KEYSTORE_BASE64` et `ANDROID_KEYSTORE_PASSWORD`. Google garde la clé de signature finale (Play App Signing).
- `public/.well-known/assetlinks.json` relie le site à l'appli (sinon une barre d'adresse s'affiche en haut).
  Il doit contenir l'empreinte SHA-256 de la clé d'importation **et** celle de la clé de signature
  d'application de Google (Play Console › Test et publication › Configuration › Intégrité de l'application).
- `public/confidentialite.html` : politique de confidentialité exigée par Google Play, liée en bas de la page Catégories.
