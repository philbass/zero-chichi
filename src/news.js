// Journal des nouveautés. La plus récente en premier.
// Les nouvelles recettes sont retrouvées automatiquement grâce à leur date d'ajout (champ `added`).
export const NEWS = [
  {
    id: '2026-12-17-visite',
    date: '2026-12-17',
    title: 'La visite guidée, à ton rythme',
    groups: [
      {
        name: 'Amélioré',
        items: [
          { icon: 'play', title: 'Une étape à la fois', text: 'La vidéo « Découvrir l\'appli » s\'arrête maintenant à la fin de chaque étape. Touche l\'écran ou glisse vers la gauche pour passer à la suivante, vers la droite pour revenir.', action: 'video' },
        ],
      },
    ],
  },
  {
    id: '2026-12-10-cuisinier',
    date: '2026-12-10',
    title: 'La réponse du cuisinier',
    groups: [
      {
        name: 'Nouveau',
        items: [
          { icon: 'sparkle', title: 'Une réplique par jour', text: 'En haut de l\'accueil, une question sérieuse et une réponse… en cuisine. Touche « Voir la réponse » pour la découvrir, puis partage-la si elle t\'a fait sourire. Une nouvelle chaque jour.' },
        ],
      },
    ],
  },
  {
    id: '2026-12-avis',
    date: '2026-12-07',
    title: 'Note et commente les recettes',
    groups: [
      {
        name: 'Nouveau',
        items: [
          { icon: 'star', title: 'Donne ta note', text: 'En bas de chaque recette Zéro Chichi, touche une étoile pour noter la recette, même sans commentaire. La moyenne s\'affiche sous le titre dès 3 notes.' },
          { icon: 'chat', title: 'Laisse un commentaire', text: 'Une astuce, une variante, ton ressenti : tes commentaires aident les autres. Touche « Utile » sous ceux qui t\'ont servi, ou « Signaler » si l\'un d\'eux te gêne.' },
          { icon: 'sort', title: 'Les mieux notées d\'abord', text: 'Dans une catégorie, touche « Mieux notées » pour voir en premier les recettes préférées de tous. La note apparaît aussi sur les vignettes.' },
        ],
      },
    ],
  },
  {
    id: '2026-12-02-poubelle',
    date: '2026-12-02',
    title: 'Range tes recettes perso',
    groups: [
      {
        name: 'Nouveau',
        items: [
          { icon: 'trash', title: 'Glisse une recette à la poubelle', text: 'Dans tes recettes perso (saisies ou reçues), fais glisser une recette vers la gauche pour la supprimer. Tu t\'es trompé ? Touche « Annuler » dans les 5 secondes.' },
        ],
      },
    ],
  },
  {
    id: '2026-11-29-adresse',
    date: '2026-11-29',
    title: 'Une nouvelle adresse : zero-chichi.com',
    groups: [
      {
        name: 'Nouveau',
        items: [
          { icon: 'link', title: 'zero-chichi.com', text: 'Zéro Chichi a maintenant sa propre adresse, plus courte et plus facile à donner. Les liens de recette et le QR code de partage l\'utilisent déjà.' },
          { icon: 'send', title: 'Tu changes d\'adresse ? Emporte tes recettes perso', text: 'Si tu utilisais l\'ancienne adresse, sauvegarde tes recettes perso (en bas de la page Catégories), puis ouvre le fichier avec « Restaurer » sur zero-chichi.com.' },
        ],
      },
    ],
  },
  {
    id: '2026-11-20-liens',
    date: '2026-11-20',
    title: 'Des liens de recette courts',
    groups: [
      {
        name: 'Nouveau',
        items: [
          { icon: 'link', title: 'Tes recettes perso, en lien court', text: '« Envoyer la recette à un ami » donne maintenant un lien d\'une quarantaine de caractères, au lieu de plusieurs centaines.' },
          { icon: 'share', title: 'Un aperçu illustré', text: 'Le lien d\'une recette Zéro Chichi est plus lisible (…/r/crepes) et s\'affiche avec son illustration dans WhatsApp, SMS ou mail.' },
        ],
      },
    ],
  },
  {
    id: '2026-11-20-sauvegarde',
    date: '2026-11-20',
    title: 'Tes recettes perso en sécurité',
    groups: [
      {
        name: 'Nouveau',
        items: [
          { icon: 'send', title: 'Sauvegarder tes recettes perso', text: 'En bas de la page Catégories : un fichier avec tes recettes, tes photos et tes modifications. Tu peux le rouvrir sur un autre appareil avec « Restaurer ».' },
          { icon: 'image', title: 'Plus de place pour tes photos', text: 'Tes photos de plats sont rangées à part : tu peux en ajouter beaucoup plus. Si la place vient à manquer, l\'app te prévient au lieu de perdre ta recette.' },
          { icon: 'sparkle', title: 'Une illustration par IA pour tes recettes', text: 'En ajoutant une photo, choisis « Créer une illustration avec une IA » : copie le prompt de l\'app, colle-le dans ChatGPT ou Gemini, puis ajoute l\'image. Le fond est retiré tout seul.', action: 'new' },
          { icon: 'pencil', title: 'Rien ne se perd pendant la saisie', text: 'Si tu quittes une recette en cours d\'écriture, l\'app te demande d\'abord confirmation.' },
        ],
      },
    ],
    fixes: [
      'La recherche trouve « oeuf », « boeuf » ou « chou fleur », même sans « œ » ni tiret.',
      '« Coller une recette entière » te dit ce qu\'il n\'a pas reconnu, et passe les étapes au tutoiement.',
      'Boutons plus faciles à toucher, champs mieux visibles, et plus de zoom sur iPhone quand tu écris.',
      'Huit recettes ont des étapes plus courtes.',
    ],
  },
  {
    id: '2026-11-17-impression',
    date: '2026-11-17',
    title: 'Imprimer une recette',
    groups: [
      {
        name: 'Nouveau',
        items: [
          { icon: 'printer', title: 'Une recette sur papier', text: 'Sur une fiche recette, touche l\'imprimante en haut : une page claire avec les ingrédients à cocher, les étapes et un QR code pour retrouver la recette. Les quantités suivent les portions choisies. Tu peux aussi l\'enregistrer en PDF.', action: 'random' },
        ],
      },
    ],
  },
  {
    id: '2026-11-17-video',
    date: '2026-11-17',
    title: 'La visite guidée en vidéo',
    groups: [
      {
        name: 'Nouveau',
        items: [
          { icon: 'play', title: 'Découvrir l\'appli en 45 secondes', text: 'Recherche, portions, courses, mode cuisine, recettes perso : tout l\'essentiel en une courte vidéo. Elle est aussi sur l\'accueil.', action: 'video' },
        ],
      },
    ],
  },
  {
    id: '2026-11-17-filtres',
    date: '2026-11-17',
    title: 'Tes recettes à part, et l\'aide d\'une IA',
    groups: [
      {
        name: 'Nouveau',
        items: [
          { icon: 'list', title: 'Filtrer les catégories', text: 'En haut de la page Catégories : Toutes, Zéro Chichi ou Mes recettes.' },
          { icon: 'clipboard', title: 'Un prompt pour ton IA', text: 'Dans « Coller une recette entière », copie le prompt pour ChatGPT, Gemini ou une autre IA, puis colle sa réponse : les cases se remplissent.', action: 'new' },
        ],
      },
    ],
  },
  {
    id: '2026-11-16-saisie',
    date: '2026-11-16',
    title: 'Ajouter une recette, plus simple',
    groups: [
      {
        name: 'Tes recettes',
        items: [
          { icon: 'pencil', title: 'Un écran plus simple', text: 'Une photo, un titre, les ingrédients et la préparation. Le reste est deviné par l\'app.', action: 'new' },
          { icon: 'list', title: 'Une case par étape', text: 'Touche « + Ajouter une étape » ou la touche Entrée pour passer à la suivante.' },
          { icon: 'clipboard', title: 'Coller une recette entière', text: 'Colle le texte d\'une recette trouvée ailleurs : les cases se remplissent toutes seules.' },
        ],
      },
    ],
    fixes: ['Nouvelle catégorie « Pain ».', 'Le logo change de tenue avec les saisons : feuille morte, champignons, bonnet de Noël, neige, pâquerettes, parasol et ballon.'],
  },
  {
    id: '2026-11-15-lecture',
    date: '2026-11-15',
    title: 'Les recettes à voix haute',
    groups: [
      {
        name: 'Écouter',
        items: [
          { icon: 'speaker', title: 'Écouter la recette', text: 'Sur chaque fiche, un récit complet : présentation, ingrédients pour ton nombre de personnes, puis les étapes.', action: 'random' },
          { icon: 'speaker', title: 'Les étapes lues en cuisinant', text: 'Dans « Cuisiner », touche le haut-parleur : chaque étape est lue quand elle s\'affiche.' },
          { icon: 'clock', title: 'Minuteurs annoncés', text: 'La fin d\'un minuteur est dite à voix haute, en plus de la sonnerie.' },
          { icon: 'sliders', title: 'Ta voix, ta vitesse', text: 'Choisis la voix et la vitesse de lecture. Les réglages restent sur ton appareil.', action: 'voice' },
        ],
      },
    ],
  },
  {
    id: '2026-11-15',
    date: '2026-11-15',
    title: 'Les recettes de saison',
    groups: [
      {
        name: 'Saisons',
        items: [
          { icon: 'leaf', title: 'Rubrique « De saison »', text: "Sur l'accueil, des recettes qui vont bien en ce moment. Elle change toute seule avec les saisons.", action: 'home' },
          { icon: 'leaf', title: 'Badge « De saison »', text: 'Sur les vignettes, il repère les recettes dont les légumes et les fruits sont de saison.' },
          { icon: 'calendar', title: 'La saison sur chaque fiche', text: "« Automne · Hiver », « Été »… ou « Toute l'année », d'après les ingrédients et le type de plat." },
        ],
      },
    ],
  },
  {
    id: '2026-11-14',
    date: '2026-11-14',
    title: 'Partage, tablette et macros',
    groups: [
      {
        name: 'Partager',
        items: [
          { icon: 'send', title: 'Envoie tes recettes perso', text: "Un simple lien : ton ami ajoute ta recette à son app d'un geste.", top: true },
          { icon: 'share', title: "Partage l'app", text: "Bouton en haut de l'accueil, avec un QR code à faire scanner.", action: 'app', top: true },
          { icon: 'link', title: 'Lien direct vers une recette', text: "Le lien, et le QR code au bas de la fiche image, ouvrent la recette dans l'app." },
          { icon: 'install', title: 'Installation guidée', text: "Une bannière explique comment mettre l'app sur l'écran d'accueil." },
        ],
      },
      {
        name: 'En cuisine',
        items: [
          { icon: 'chart', title: 'Les macros de chaque recette', text: 'Calories, protéines, glucides et lipides estimés par personne.', action: 'random', top: true },
          { icon: 'clock', title: "Temps d'attente à part", text: "« 45 min + 6 h de marinade » : tu vois tout de suite le temps passé en cuisine." },
          { icon: 'tablet', title: 'Mode tablette', text: 'Plein écran, fiche sur deux colonnes, ingrédients toujours visibles en cuisinant.' },
        ],
      },
      {
        name: 'Plus de plaisir',
        items: [
          { icon: 'dice', title: 'Au hasard', text: "3 recettes tirées à chaque lancement. Le dé en propose trois autres.", action: 'home' },
          { icon: 'sparkle', title: 'Des animations', text: 'Cœur qui bat, ingrédients qui filent vers les courses, confettis quand c\'est prêt.' },
          { icon: 'image', title: 'Photos détourées', text: 'Quand tu ajoutes une recette perso, ta photo est détourée et le titre retiré.', action: 'new' },
          { icon: 'sort', title: 'Catégories rangées', text: 'Les recettes les plus récentes en premier.' },
        ],
      },
    ],
    fixes: [
      'Nouvelles illustrations : crêpes, cake jambon-olives, cake au citron, cake chorizo-chèvre.',
      'Sauce chien : cives (ou ciboules) à la place de la cébette.',
    ],
  },
];

export const NEWS_ICONS = {
  printer: ['M6 9V3h12v6', 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2', 'M6 14h12v7H6z'],
  play: ['M7 4.5v15l12-7.5z'],
  send: ['M22 2 11 13', 'M22 2 15 22l-4-9-9-4z'],
  share: ['M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8', 'M16 6l-4-4-4 4M12 2v13'],
  link: ['M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71', 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71'],
  install: ['M12 3v12', 'm7 10 5 5 5-5', 'M5 21h14'],
  chart: ['M4 20V10', 'M10 20V4', 'M16 20v-7', 'M22 20H2'],
  clock: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18', 'M12 7v5l3 2'],
  tablet: ['M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M11 18h2'],
  dice: ['M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z', 'M8.5 8.5h.01M15.5 15.5h.01M15.5 8.5h.01M8.5 15.5h.01'],
  sparkle: ['M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z', 'M19 17l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z'],
  image: ['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M8.5 7a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0-3', 'm21 15-5-5L5 21'],
  leaf: ['M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z', 'M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12'],
  calendar: ['M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M16 2v4M8 2v4M3 10h18'],
  speaker: ['M11 5 6 9H2v6h4l5 4z', 'M15.5 8.5a5 5 0 0 1 0 7', 'M19 5a10 10 0 0 1 0 14'],
  sliders: ['M4 21v-7', 'M4 10V3', 'M12 21v-9', 'M12 8V3', 'M20 21v-5', 'M20 12V3', 'M1 14h6', 'M9 8h6', 'M17 16h6'],
  pencil: 'M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z',
  list: ['M9 6h12M9 12h12M9 18h12', 'M4 6h.01M4 12h.01M4 18h.01'],
  trash: ['M3 6h18', 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2', 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6', 'M10 11v6', 'M14 11v6'],
  clipboard: ['M9 2h6v4H9z', 'M15 4h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h3'],
  sort: ['M3 6h13M3 12h9M3 18h5', 'M18 8v12m0 0-3-3m3 3 3-3'],
  star: 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z',
  chat: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
};

const KEY = 'zc:newsSeen'; // carte « Quoi de neuf ? » fermée
const VISITED = 'zc:newsVisited'; // page « Nouveautés » ouverte
// Premier lancement de l'app : rien n'est « nouveau » pour quelqu'un qui découvre tout.
const FIRST_VISIT = (() => { try { return !localStorage.getItem('zc:favs') && !localStorage.getItem(KEY); } catch { return false; } })();
if (FIRST_VISIT) { try { localStorage.setItem(KEY, NEWS[0].id); localStorage.setItem(VISITED, NEWS[0].id); } catch { /* stockage indisponible */ } }

export const latestNews = NEWS[0];
export const newsSeen = () => { try { return localStorage.getItem(KEY) === NEWS[0].id; } catch { return true; } };
export const markNewsSeen = () => { try { localStorage.setItem(KEY, NEWS[0].id); } catch { /* stockage indisponible */ } };
export const newsVisited = () => { try { return localStorage.getItem(VISITED) === NEWS[0].id; } catch { return true; } };
export const markNewsVisited = () => { try { localStorage.setItem(VISITED, NEWS[0].id); } catch { /* stockage indisponible */ } };
