# HoverFlow

Gestionnaire de tâches quotidiennes : tâches récurrentes, « chantier » des tâches à planifier, to-do du jour générée automatiquement, glisser-déposer, récap et suggestions de charge. Pensé pour le PC, utilisable sur mobile (PWA installable) avec un compte synchronisé.

## Fonctionnalités

- **To-do du jour automatique** : les tâches récurrentes du jour, les tâches du chantier planifiées ce jour-là, et les tâches non faites des jours précédents (report automatique).
- **Début de journée réglable** (Paramètres → Rythme) : de 18h (la journée se clôt le soir, pour les lève-tôt) à 8h du jour suivant (pour les couche-tard) (minuit par défaut). Avant cette heure, tu restes sur la veille : sa to-do reste ouverte et rien n'est reporté.
- **Tâches sans catégorie en haut** : une nouvelle tâche sans catégorie s'affiche au-dessus des catégories, pour ne pas passer inaperçue ; tu peux ensuite la glisser ailleurs.
- **Recherche** (`/` ou `Ctrl+K`) par titre, catégorie ou note ; menu repliable (`[`) et chantier masquable (`]`) ; détails sous les tâches activables dans les paramètres.
- **Récurrences** : tous les N jours, certains jours de la semaine toutes les N semaines, le X du mois, le Nᵉ (ou dernier) jour de semaine du mois, ou un **schéma personnalisé** (cycle de N jours, par ex. « 2 jours, 1 de repos »). Date de début et de fin, pause.
- **Chantier** : tâches sans date, avec une date préférentielle optionnelle. Elles arrivent seules dans la to-do à cette date ; on peut aussi les glisser dans la journée plus tôt.
- **Catégories** : en-tête coloré (couleur attribuée automatiquement, modifiable), tâches indentées dessous ; les tâches sans catégorie sont au même niveau que les catégories. Saisie rapide : `Acheter du pain #Maison`.
- **Glisser-déposer** : réordonner les tâches et les catégories, changer une tâche de catégorie, déplacer une tâche entre le chantier et la journée (souris, tactile avec appui long, clavier).
- **Fait = croix rouge** : la tâche reste en place avec une croix rouge devant.
- **Récap** : pourcentage du jour, récap de la veille à l'ouverture, page de statistiques sur 30 jours.
- **Suggestions de charge** : après 30 jours d'observation, l'app compare la to-do du jour à ce que tu termines habituellement et propose d'ajouter des tâches du chantier ou d'en reporter. Désactivable dans les paramètres.

### Formule de charge (`src/lib/load.ts`)

- capacité = 0,6 × moyenne pondérée des tâches faites par jour actif sur 30 jours + 0,4 × la même moyenne pour le même jour de la semaine (si au moins 3 échantillons). Les jours récents pèsent plus (demi-vie de 14 jours).
- tolérance = max(1, ½ écart-type, 15 % de la capacité).
- journée **légère** sous capacité − tolérance, **chargée** au-dessus de capacité + tolérance.
- Il faut 30 jours depuis le début d'utilisation et au moins 10 jours actifs dans la fenêtre.

## Stack

| Besoin             | Choix                                                                                |
| ------------------ | ------------------------------------------------------------------------------------ |
| Framework          | Next.js 16 (App Router, Turbopack), React 19, TypeScript                             |
| UI                 | Tailwind CSS 4, primitives Radix UI, icônes Lucide, thème clair/sombre (next-themes) |
| Glisser-déposer    | dnd-kit (arbre à deux niveaux, multi-listes)                                         |
| État               | Zustand, mises à jour optimistes                                                     |
| Comptes et données | Supabase (Auth + Postgres avec RLS + Realtime pour la synchro entre appareils)       |
| Mobile             | PWA (manifeste, icônes, service worker)                                              |
| Tests              | Vitest (règles de récurrence, construction du jour, formule de charge)               |

## Démarrer

```bash
npm install
npm run dev
```

Sans configuration, l'app tourne en **mode local** : pas de compte, données dans le navigateur. Pratique pour essayer.

## Activer les comptes (Supabase)

1. Crée un projet sur [supabase.com](https://supabase.com) (l'offre gratuite suffit).
2. Dans **SQL Editor**, exécute dans l'ordre les fichiers de `supabase/migrations/` (`…_init.sql`, `…_grants.sql`, puis `…_day_start_and_uncategorized_on_top.sql`).
3. Dans **Authentication → URL Configuration**, ajoute `http://localhost:3000/auth/callback` (et l'URL de production) aux Redirect URLs, et définis la Site URL.
4. Copie `.env.example` en `.env.local` et renseigne l'URL du projet et la clé publishable (ou anon).
5. Relance `npm run dev` : la page `/login` permet de créer un compte (mot de passe ou lien magique).

## Déploiement

Vercel (ou tout hébergeur Next.js) : importe le dépôt, ajoute les deux variables d'environnement, puis ajoute l'URL de production aux Redirect URLs Supabase. Sur mobile, ouvre l'URL et choisis « Ajouter à l'écran d'accueil ».

## Scripts

| Commande                             | Rôle                           |
| ------------------------------------ | ------------------------------ |
| `npm run dev`                        | serveur de développement       |
| `npm run build` / `npm start`        | build et serveur de production |
| `npm test`                           | tests unitaires                |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript            |
| `npm run format`                     | Prettier                       |

Pour lancer une migration sans passer par le SQL Editor : ajoute `SUPABASE_ACCESS_TOKEN` (jeton personnel Supabase) dans `.env.local`, puis `node --env-file=.env.local scripts/run-sql.mjs supabase/migrations/<fichier>.sql`.

## Organisation du code

```
src/
  app/                 routes (/, /chantier, /recurrentes, /statistiques, /parametres, /login)
  components/
    board/             vue du jour + chantier dans un même contexte de glisser-déposer
    dnd/tree-dnd.tsx   liste triable à deux niveaux, partagée entre listes
    tasks/             ligne de tâche, en-tête de catégorie, éditeur, récurrences
    day/               vue du jour, suggestions, récap
  lib/                 logique métier pure et testée (dates, récurrence, jour, charge, ordre)
  lib/data/            adaptateurs de persistance (Supabase / local)
  store/               état de l'app (Zustand) et sélecteurs
supabase/migrations/   schéma SQL, RLS, realtime
```

Les tâches et catégories sont ordonnées par positions fractionnaires (un seul enregistrement mis à jour par déplacement), et les statistiques quotidiennes sont enregistrées à chaque modification pour apprendre ton rythme.
