# SMART PTBA — Guide développeur

> **Objet :** document de référence pour l'équipe de développement (2 développeurs).
> Il décrit l'état réel du code, sa modélisation actuelle, ce qui reste à faire, et la cible **SaaS configurable** vers laquelle le projet est réorienté.
>
> **Date de l'état des lieux :** décembre 2026\
> **Avancement global estimé :** ~35–40 % de la cible fonctionnelle (hors dimension SaaS, qui reste entièrement à construire).

---

## Sommaire

1. [Contexte et changement de cap](#1-contexte-et-changement-de-cap)
2. [Le métier en bref : le cycle PTBA](#2-le-métier-en-bref--le-cycle-ptba)
3. [Organisation du dépôt](#3-organisation-du-dépôt)
4. [Stack technique](#4-stack-technique)
5. [Installation et lancement en local](#5-installation-et-lancement-en-local)
6. [Backend : architecture actuelle](#6-backend--architecture-actuelle)
7. [Modèle de données actuel](#7-modèle-de-données-actuel)
8. [API : endpoints existants](#8-api--endpoints-existants)
9. [Frontend : architecture actuelle](#9-frontend--architecture-actuelle)
10. [Moteur d'estimation budgétaire (IA)](#10-moteur-destimation-budgétaire-ia)
11. [Bilan : fait / partiel / à faire](#11-bilan--fait--partiel--à-faire)
12. [Dette technique et anomalies connues](#12-dette-technique-et-anomalies-connues)
13. [Cible SaaS configurable](#13-cible-saas-configurable)
14. [Feuille de route pour 2 développeurs](#14-feuille-de-route-pour-2-développeurs)
15. [Conventions de travail](#15-conventions-de-travail)
16. [Glossaire](#16-glossaire)

---

## 1. Contexte et changement de cap

SMART PTBA a été initié pour un établissement public (premier client pilote) afin de dématérialiser l'élaboration de son **Plan de Travail et Budget Annuel (PTBA)** et du **Plan de Passation des Marchés (PPM)** qui en découle.

**Nouveau positionnement :** le produit n'est plus un développement spécifique pour un client unique. Il devient une **plateforme SaaS configurable**, vendable à toute organisation (établissement public, agence, projet financé, ONG, entreprise) qui planifie et budgétise annuellement ses activités.

Conséquences pour le code :

| Avant (spécifique) | Après (SaaS) |
|---|---|
| Une seule organisation, données globales | **Multi-tenant** : chaque organisation isolée |
| Rôles figés (DG, RSE, RAF, PRMP…) | Rôles, permissions et **circuit de validation paramétrables** |
| Colonnes du PTBA codées en dur | Champs standards + **champs personnalisés** par organisation |
| Sources de financement figées (national / autres) | **Sources de financement** déclarées par l'organisation |
| Répertoire des prix unique (PDF national) | **Référentiel de prix par organisation** (import PDF/Excel/CSV) |
| Libellés, devise, logo, e-mails en dur | **Paramétrage** : libellés, devise, exercice, logo, modèles d'export |

Le travail déjà réalisé reste la base : la modélisation métier (cadre de résultats → PTA → tâches budgétisées) est générique et réutilisable. Il faut surtout **ajouter la couche organisation + configuration** et **terminer les modules manquants**.

---

## 2. Le métier en bref : le cycle PTBA

```
 ┌──────────────────┐   ┌────────────────────┐   ┌───────────────────────┐
 │ 1. Note de        │──▶│ 2. Cadre de         │──▶│ 3. Saisie du PTA       │
 │    cadrage        │   │    résultats        │   │  Action → Activité →   │
 │ (Direction)       │   │ (par département)   │   │  Tâche (+ budget)      │
 └──────────────────┘   └────────────────────┘   └──────────┬────────────┘
                                                            │  estimation IA
                                                            ▼  (référentiel prix)
 ┌──────────────────┐   ┌────────────────────┐   ┌───────────────────────┐
 │ 6. Approbation    │◀──│ 5. Arbitrage        │◀──│ 4. Validation          │
 │    & verrouillage │   │    (Direction)      │   │  (chef dépt → finances)│
 │ (Conseil)         │   │ + consolidation     │   │                        │
 └────────┬─────────┘   └────────────────────┘   └───────────────────────┘
          ▼
 ┌──────────────────┐
 │ 7. Extraction PPM │  → export au format de la plateforme marchés publics
 │ (resp. marchés)   │
 └──────────────────┘
```

Transverses : notifications (e-mail + in-app), versions du PTBA, piste d'audit, exports PDF/Excel, tableau de bord, reformulation IA des intitulés.

**Hiérarchie des données (cœur du modèle) :**

```
Note de cadrage (exercice N, enveloppe, date limite)
└── Objectif spécifique (par département)                  ex. 1
    └── Axe prioritaire                                    ex. 1.A
        └── Résultat attendu                               ex. 1.A.1
            ├── Indicateur (cible annuelle + T1..T4)
            └── Action                                     ex. 1.1.1
                └── Activité (nature, période, responsable) ex. 1.1.1.1
                    └── Tâche (montants AE/CP par source)
                        └── Ligne budgétaire (article du référentiel × quantité)
```

- **AE** = autorisations d'engagement, **CP** = crédits de paiement.
- Les montants d'une tâche peuvent être saisis directement ou calculés depuis ses lignes budgétaires.

---

## 3. Organisation du dépôt

Le dépôt GitHub propre regroupe en un **monorepo** les deux bases de code existantes :

```
smart-ptba/
├── README.md                    Présentation + démarrage rapide
├── .gitignore
├── docs/
│   └── GUIDE_DEVELOPPEUR.md     Ce document
├── backend/                     API principale (FastAPI)          ← ex-dépôt ptba-system/backend
├── frontend/                    Application web (Next.js)         ← ex-dépôt ptba-system/frontend
└── moteur-estimation/           Prototype IA d'estimation budgétaire ← ex-dépôt Estimation_Budget
```

### 3.1 `backend/`

```
backend/
├── main.py                 Application FastAPI, CORS, montage du routeur sous /api
├── requirements.txt        Dépendances Python (versions figées)
├── alembic.ini             Config Alembic (URL réelle lue dans .env par alembic/env.py)
├── .env.example            Modèle de configuration (à copier en .env)
├── api/                    Couche HTTP (routes)
│   ├── router.py           Agrège les routeurs
│   ├── admin.py            Départements, rôles, utilisateurs       (/api/admin/…)
│   ├── campagne.py         Notes de cadrage + notification e-mail
│   ├── cadre_resultat.py   Cadre de résultats en cascade + export Excel
│   ├── repertoire.py       Répertoire des prix (liste, filtres, import PDF)
│   └── ptba.py             Création d'Action → Activités → Tâches
├── core/
│   ├── database.py         Engine SQLAlchemy + dépendance get_db()
│   ├── security.py         Hash / vérification bcrypt (pas encore d'authentification)
│   └── mailer.py           Envoi SMTP (notification de lancement de campagne)
├── models/                 Modèles SQLAlchemy, un sous-dossier par domaine
│   ├── base.py             BaseModel : id UUID, created_at, updated_at, is_active
│   ├── auth/               permission.py, role.py, user.py
│   ├── organisation/       department.py
│   ├── campagne/           note_cadrage.py
│   ├── planification/      ptba_models.py (Objectif → … → Tâche)
│   ├── budget/             ligne_budgetaire.py
│   ├── referentiel/        prix.py (Rubrique, RepertoirePrix)
│   ├── ppm/                ppm.py (PPM, LignePPM) — non exploité
│   └── audit/              piste_audit.py — non alimenté
├── schemas/                Schémas Pydantic (entrées/sorties API)
│   ├── auth/  organisation/  planification/
├── repositories/           Accès données génériques (BaseRepository) + auth + départements
├── services/
│   └── pdf_extractor.py    Extraction des articles d'un répertoire de prix PDF (pdfplumber)
├── alembic/versions/       8 migrations (head : b6a2a2317297)
├── models.py, database.py  ⚠ ANCIENS fichiers (première modélisation), à supprimer — voir §12
```

### 3.2 `frontend/`

```
frontend/
├── app/
│   ├── layout.tsx, page.tsx, globals.css
│   └── (dashboard)/        Groupe de routes avec la coque applicative
│       ├── layout.tsx
│       ├── admin/          Gestion départements / rôles / utilisateurs (+ components/ formulaires)
│       ├── note-cadrage/
│       ├── cadre-resultats/
│       ├── repertoire-prix/
│       ├── elaboration-ptba/   Saisie du PTA (947 lignes, données fictives)
│       ├── dashboard/  statistiques/  documents/   (données fictives)
├── components/
│   ├── app-shell.tsx       Barre latérale + en-tête ; menu par rôle (rôle passé en prop, codé en dur)
│   └── ui/                 Composants shadcn/ui (Radix)
├── lib/
│   ├── api.ts              Client HTTP (apiClient.get/post/put/delete), base NEXT_PUBLIC_API_URL
│   ├── validations.ts      Schémas zod des formulaires
│   └── utils.ts
├── services/               departmentService, roleService, userService
├── types/                  department, role, user
├── hooks/  styles/  public/
└── .env.example            NEXT_PUBLIC_API_URL
```

### 3.3 `moteur-estimation/`

Prototype autonome (sa propre API FastAPI et sa propre base) qui estime le budget d'une activité à partir de son intitulé. **Il n'est pas encore branché sur la plateforme.** Détails au §10.

```
moteur-estimation/
├── code/                       Scripts du moteur (pipeline d'origine)
│   ├── pdf_scrap.py            PDF du répertoire des prix → table repertoire_prix
│   ├── vector_create.py        Calcul des embeddings (E5) → colonne pgvector
│   ├── recherche_semantique1.py Recherche par similarité cosinus (RechercheurRPR)
│   ├── classifier_activite.py  Classement de l'activité dans 1 des 6 familles
│   ├── moteur_budget.py        suggerer_budget() : template + prix → fourchette
│   └── templates_calcul_ptba.json  Templates de calcul par famille
├── backend/                    API de démonstration (api/, services/, models.py, schemas.py…)
├── frontend/                   Page HTML/JS de démonstration
├── requirements.txt, start.bat, start.sh, test_api.py
└── *.md                        Notes de conception (README_V2, ROADMAP, NEXT_STEPS…)
```

---

## 4. Stack technique

| Couche | Technologies |
|---|---|
| API | Python 3.11+, FastAPI 0.136, Pydantic v2, Uvicorn |
| ORM / migrations | SQLAlchemy 2.0, Alembic 1.18 |
| Base de données | PostgreSQL 15+ avec extension **pgvector** |
| Sécurité | bcrypt (hash) — JWT à ajouter |
| Fichiers | pdfplumber (import PDF), openpyxl (export Excel) |
| E-mail | SMTP (smtplib), envoi en tâche de fond (BackgroundTasks) |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind 4 |
| UI | shadcn/ui (Radix), lucide-react, sonner (toasts), recharts |
| Formulaires | react-hook-form + zod |
| IA (moteur) | sentence-transformers `intfloat/multilingual-e5-small` (384 dim), pgvector, LLM via API Groq (+ repli regex) |

---

## 5. Installation et lancement en local

### 5.1 Prérequis

Python 3.11+, Node.js 20 LTS, PostgreSQL 15+ (avec pgvector), Git.

### 5.2 Base de données

```sql
CREATE DATABASE ptba_db;
\c ptba_db
CREATE EXTENSION IF NOT EXISTS vector;
```

### 5.3 Backend

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env      # puis renseigner DATABASE_URL et le SMTP
alembic upgrade head
uvicorn main:app --reload --port 8000
```

Documentation interactive : http://localhost:8000/docs

### 5.4 Frontend

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

Application : http://localhost:3000

> ⚠ Le dépôt contient à la fois `package-lock.json` et `pnpm-lock.yaml`. Décider d'un seul gestionnaire (recommandé : **npm**) et supprimer l'autre fichier de verrouillage.

### 5.5 Moteur d'estimation (optionnel, autonome)

```powershell
cd moteur-estimation
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env      # base dédiée + clé LLM
```

Le répertoire des prix PDF n'est **pas versionné** (document client). Le placer localement dans `code/` puis lancer `pdf_scrap.py` et `vector_create.py`.

---

## 6. Backend : architecture actuelle

**Couches :** `api/` (routes) → `repositories/` (accès données, partiellement utilisé) → `models/` (SQLAlchemy). Les schémas Pydantic sont dans `schemas/`.

**Points notables :**

- Toutes les tables héritent de `BaseModel` : `id` UUID, `created_at`, `updated_at`, `is_active` (suppression logique).
- La session DB est injectée par `Depends(get_db)` (`core/database.py`).
- `BaseRepository` (générique : get, get_all, create, update, delete) n'est utilisé que pour l'administration ; les autres routes font les requêtes directement. **À homogénéiser** (route → service → repository).
- `models/__init__.py` importe tous les modèles dans l'ordre des dépendances (nécessaire pour Alembic).
- `alembic/env.py` lit `DATABASE_URL` depuis `.env`.
- Le lancement d'une note de cadrage envoie un e-mail (copie cachée) à tous les utilisateurs actifs via `BackgroundTasks`.

**Aucune authentification n'existe** : toutes les routes sont publiques, CORS est ouvert (`*`).

---

## 7. Modèle de données actuel

### 7.1 Vue d'ensemble

```
roles ──< role_permissions >── permissions
  │
  └──< utilisateurs >── departements ──< objectifs_specifiques >── notes_cadrage
                              │                 │
                              │                 └──< axes_prioritaires
                              │                          └──< resultats_attendus ──< indicateurs
                              │                                     └──< actions
                              └──────────────────────────────────────────< activites
                                                                            └──< taches >── rubriques
                                                                                 │
                         repertoire_prix ──< lignes_budgetaires >───────────────┘
                                                                                 │
                         plans_passation_marches ──< lignes_ppm >───────────────┘
                         pistes_audit >── utilisateurs
```

(`A ──< B` : un A possède plusieurs B.)

### 7.2 Détail des tables

Colonnes communes à toutes les tables : `id` (UUID, PK), `created_at`, `updated_at`, `is_active`.

**Organisation & accès**

| Table | Colonnes | Remarques |
|---|---|---|
| `departements` | `code` (unique), `nom`, `plafond_alloue` | Le plafond n'est pas rattaché à un exercice |
| `roles` | `code` (unique, ex. DG), `libelle` | N–N avec permissions |
| `permissions` | `code` (unique, ex. DOWNLOAD_PPM), `ressource`, `description` | Aucune permission n'est vérifiée côté API |
| `role_permissions` | `role_id`, `permission_id` | Table d'association |
| `utilisateurs` | `email` (unique), `mot_de_passe_hash`, `nom_complet`, `role_id`, `departement_id` (nullable) | Un seul rôle par utilisateur |

**Campagne**

| Table | Colonnes | Remarques |
|---|---|---|
| `notes_cadrage` | `exercice` (unique), `enveloppe_estimative`, `date_limite`, `orientations`, `objectif_global`, `pdf_officiel_url`, `statut` (BROUILLON/PUBLIE) | Une seule note par exercice ; validation : date limite ≥ aujourd'hui |

**Planification**

| Table | Colonnes | FK |
|---|---|---|
| `objectifs_specifiques` | `code`, `intitule` | `departement_id`, `note_cadrage_id` |
| `axes_prioritaires` | `code`, `intitule` | `objectif_id` |
| `resultats_attendus` | `code`, `intitule` | `axe_id` |
| `indicateurs` | `intitule`, `unite_mesure`, `base_reference`, `valeur_cible`, `cible_t1`…`cible_t4` (texte), `responsable_execution` | `resultat_id` |
| `actions` | `code`, `intitule` | `resultat_id` |
| `activites` | `code`, `intitule`, `nature_depenses`, `poids`, `mode_execution`, `periode_execution`, `structure_responsable`, `structures_associees` | `action_id`, `departement_id` |
| `taches` | `intitule`, `ae_budget_national`, `ae_autres_sources`, `cp_budget_national`, `cp_autres_sources` | `activite_id`, `rubrique_id` (nullable) |

**Budget & référentiel**

| Table | Colonnes | Remarques |
|---|---|---|
| `rubriques` | `code` (unique), `libelle` | Nomenclature budgétaire ; pas d'API |
| `repertoire_prix` | `code` (unique), `designation`, `unite_mesure`, `prix_bi`, `prix_bs`, `categorie`, `famille`, `description`, `specifications`, `date_mise_a_jour` | La colonne `embedding` a été **supprimée** par une migration → la recherche sémantique ne fonctionne plus dans la plateforme |
| `lignes_budgetaires` | `quantite`, `prix_unitaire_applique` (prix figé à la saisie) | `tache_id`, `article_id` ; pas d'API |

**PPM & audit** (modélisés, non exploités)

| Table | Colonnes |
|---|---|
| `plans_passation_marches` | `exercice`, `version`, `statut` |
| `lignes_ppm` | `ppm_id`, `tache_id`, `commentaire_prmp` |
| `pistes_audit` | `utilisateur_id`, `action`, `table_concernee`, `id_enregistrement`, `details_avant`, `details_apres` (JSON texte), `adresse_ip`, `navigateur` |

### 7.3 Ce que le modèle ne couvre pas encore

- Notion d'**organisation** (tenant) — aucune table, aucune colonne.
- **Statut / workflow** sur les activités et le PTBA (brouillon, soumis, validé, rejeté…), commentaires de validation.
- **Versions** du PTBA et verrouillage après approbation.
- **Notifications** in-app.
- **Plafond par exercice** et par département.
- **Sources de financement** génériques (actuellement 4 colonnes figées sur la tâche).
- **Champs personnalisés**.
- Lien explicite **tâche ↔ estimation IA** (fourchette proposée, montant retenu, justification).

---

## 8. API : endpoints existants

Préfixe global : `/api`.

| Domaine | Méthode & chemin | Rôle |
|---|---|---|
| Admin | `GET/POST /admin/departements`, `GET/PUT/DELETE /admin/departements/{id}` | CRUD départements |
| Admin | `GET/POST /admin/roles`, `PUT/DELETE /admin/roles/{id}` | CRUD rôles (+ `permission_ids`) |
| Admin | `GET/POST /admin/utilisateurs`, `PUT/DELETE /admin/utilisateurs/{id}` | CRUD utilisateurs (mot de passe hashé) |
| Campagne | `GET /notes-cadrage`, `POST /notes-cadrage` | Liste / publication d'une note (+ e-mails) |
| Campagne | `GET /note-active` | Note de l'exercice en cours |
| Cadre de résultats | `GET/POST /cadre-resultats/objectifs` | Lecture / création en cascade (objectif → axes → résultats → indicateurs) |
| Cadre de résultats | `PUT/DELETE /cadre-resultats/objectifs/{id}` | Mise à jour / suppression en cascade |
| Cadre de résultats | `GET /cadre-resultats/export/excel` | Export Excel |
| Répertoire | `GET /repertoire-prix` (recherche, filtres, pagination) | Liste des articles |
| Répertoire | `GET /repertoire-prix/categories`, `/familles`, `/count` | Valeurs de filtres, comptage |
| Répertoire | `POST /repertoire-prix/upload` | Import d'un PDF de répertoire |
| Répertoire | `DELETE /repertoire-prix/{id}` | Suppression |
| PTBA | `POST /ptba/actions` | Création d'une action avec activités et tâches imbriquées |

Absents : authentification, lecture/modification/suppression du PTA, rubriques, lignes budgétaires, workflow, consolidation, PPM, audit, notifications, statistiques.

---

## 9. Frontend : architecture actuelle

| Page | Route | État |
|---|---|---|
| Administration | `/admin` | ✅ Connectée à l'API (CRUD + formulaires zod) |
| Note de cadrage | `/note-cadrage` | ✅ Connectée |
| Cadre de résultats | `/cadre-resultats` | ✅ Connectée (note active, objectifs, départements) |
| Répertoire des prix | `/repertoire-prix` | ✅ Connectée (liste, filtres, import PDF) |
| Élaboration PTBA | `/elaboration-ptba` | 🟠 Interface riche mais **données fictives** (`initialTreeData`, `mercurialePrices`), aucun appel API |
| Tableau de bord | `/dashboard` | 🔴 Données fictives |
| Statistiques | `/statistiques` | 🔴 Données fictives |
| Documents | `/documents` | 🔴 Données fictives |
| Connexion | — | 🔴 Inexistante |

**Points notables :**

- `components/app-shell.tsx` affiche un menu selon un rôle (`admin | dg | rse | dt`) passé en **prop codée en dur** : il n'y a ni session, ni utilisateur connecté.
- Les appels passent par `lib/api.ts` (`apiClient`), et par des services typés uniquement pour l'administration. Les autres pages appellent `apiClient` directement : **créer un service par domaine**.
- Le nom du package (`my-project`) et la dépendance `@vercel/analytics` proviennent du générateur d'UI d'origine.

---

## 10. Moteur d'estimation budgétaire (IA)

### 10.1 Principe

À partir de l'intitulé d'une activité (ex. *« Atelier de validation de 3 jours à Cotonou pour 40 participants »*) :

1. **Classification** dans une famille : Formation/Atelier, Prestation intellectuelle, Recrutement/Stagiaires, Acquisition d'équipements, Fonctionnement récurrent, Mission/Déplacement (mots-clés, LLM en option).
2. **Extraction des paramètres** (nombre de jours, de participants, lieu…) par LLM, avec repli regex.
3. **Template de calcul** de la famille (`templates_calcul_ptba.json`) : liste de composants (salle, pauses, per diem, transport…) avec une formule de quantité chacun.
4. **Recherche du prix** de chaque composant dans le répertoire des prix, par **similarité sémantique** (embeddings E5 + pgvector, distance cosinus).
5. **Résultat** : détail par composant et fourchette (prix BI / BS).

### 10.2 API du prototype

`/estimation/suggerer`, `/estimation/extraire-parametres`, `/estimation/classifier`, `/rpr/rechercher`, `/rpr/article/{code}`, `/rpr/familles`, `/rpr/stats`, `/templates/…`, `/activites/…` (CRUD + soumission + historique + duplication).

### 10.3 Problèmes connus du prototype

- `rpr_service.py` : syntaxe `:embedding::vector` dans `text()` → le paramètre n'est pas reconnu (utiliser `CAST(:embedding AS vector)`).
- `get_stats` référence la colonne `embedding` commentée.
- Aucune création de la colonne `embedding` sur une base neuve.
- La classification par LLM est ignorée : `moteur_budget` reclasse lui-même.
- Le modèle LLM configuré (`llama-3.1-70b-versatile`) a été retiré par le fournisseur.
- Route `/templates/{famille}` : échoue car les noms de familles contiennent `/` → utiliser des identifiants (slug).
- Template « Formation » : paramètre `nombre_experts_encadrants` exigé mais formules basées sur `nombre_experts_locaux/etrangers`.
- Évaluation des formules par `eval()` → à remplacer par un évaluateur sûr (ex. `simpleeval`).
- Le modèle d'embeddings est rechargé à chaque estimation → le charger une fois au démarrage.
- Le paquet s'appelle `code`, ce qui masque le module standard Python `code` → le renommer (ex. `estimation/`).

### 10.4 Cible

Le moteur devient un **module du backend principal** (`backend/services/estimation/`), et non plus un service séparé. Il travaille sur le référentiel de prix **de l'organisation** et ses templates sont **éditables par organisation**.

---

## 11. Bilan : fait / partiel / à faire

Légende : ✅ fait · 🟠 partiel · 🔴 à faire

| # | Module | Backend | Frontend | Commentaire |
|---|---|---|---|---|
| 1 | Administration (départements, rôles, utilisateurs) | ✅ | ✅ | Sans organisation ni contrôle d'accès |
| 2 | Note de cadrage | ✅ | ✅ | Unicité par exercice à rendre « par organisation » |
| 3 | Cadre de résultats + export Excel | ✅ | ✅ | |
| 4 | Répertoire des prix (import PDF, recherche texte) | ✅ | ✅ | Format PDF propre au premier client |
| 5 | Authentification / session | 🔴 | 🔴 | Hash bcrypt seulement |
| 6 | Contrôle des permissions | 🔴 | 🔴 | Modèle présent, non appliqué |
| 7 | Saisie du PTA (actions/activités/tâches) | 🟠 | 🟠 | Création seule côté API ; UI non branchée |
| 8 | Lignes budgétaires (détail par article) | 🔴 | 🔴 | Modèle présent |
| 9 | Estimation IA intégrée | 🔴 | 🔴 | Prototype séparé (§10) |
| 10 | Reformulation IA des intitulés | 🔴 | 🔴 | |
| 11 | Circuit de validation | 🔴 | 🔴 | |
| 12 | Consolidation (doublons, dépassements de plafonds) | 🔴 | 🔴 | |
| 13 | Arbitrage Direction | 🔴 | 🔴 | |
| 14 | Approbation et verrouillage, versions | 🔴 | 🔴 | |
| 15 | Extraction et export PPM | 🔴 | 🔴 | Modèle présent |
| 16 | Exports PTBA (Excel / PDF) | 🔴 | 🔴 | |
| 17 | Notifications in-app | 🔴 | 🔴 | E-mail de lancement seulement |
| 18 | Piste d'audit | 🔴 | — | Modèle présent, non alimenté |
| 19 | Tableau de bord, statistiques, documents | 🔴 | 🟠 | Maquettes |
| 20 | **Multi-tenant + paramétrage SaaS** | 🔴 | 🔴 | §13 |
| 21 | Tests automatisés | 🔴 | 🔴 | Aucun |
| 22 | Conteneurisation, CI, déploiement | 🔴 | 🔴 | |

---

## 12. Dette technique et anomalies connues

**Sécurité (prioritaire)**

- D'anciens dépôts contenaient des secrets (mot de passe SMTP, URL de base, clé d'API LLM). Ils ont été **révoqués** et le nouveau dépôt repart d'un historique propre. Ne **jamais** committer de `.env` : seuls les `.env.example` sont versionnés.
- Aucune authentification ; CORS `*`.

**Backend**

- `backend/models.py` et `backend/database.py` : ancienne modélisation (avec `Vector(384)`), non utilisée par l'application. `alembic/env.py` importe encore `engine` depuis `database.py` → le faire pointer sur `core/database.py`, puis supprimer les deux fichiers.
- Deux migrations portent le même libellé (`ajout_foreign_key_rubrique_dans_tache`) ; la chaîne est cohérente (une seule tête : `b6a2a2317297`) mais à vérifier sur base neuve. La migration `update_repertoire_prix_structure` supprime la colonne `embedding` : une nouvelle migration devra la recréer.
- `NoteDeCadrage.date_limite` : le validateur refuse toute date passée, ce qui bloque la mise à jour ou la reprise d'une note existante → contrôler uniquement à la création, dans le service.
- Unicités globales (`code` des départements, rôles, rubriques, articles ; `exercice` des notes) → deviendront des unicités **par organisation**.
- `cible_t1..t4` et `valeur_cible` en texte : à typer (numérique + unité).
- Logique métier dans les routes, `BaseRepository` peu utilisé.
- Mailer : port lu en texte, gabarit HTML avec le nom du premier client en dur, `print` au lieu d'un logger.
- `pdf_extractor.py` : calé sur la mise en page d'un PDF national précis → devient un « importeur » parmi d'autres (Excel/CSV générique).
- Pas de format d'erreur ni de pagination standardisés.

**Frontend**

- Rôle codé en dur dans la coque, pas de garde de route.
- Page PTBA de 947 lignes avec données fictives : à découper en composants (arbre, panneau d'édition, panneau d'estimation).
- Deux fichiers de verrouillage (npm et pnpm).

---

## 13. Cible SaaS configurable

### 13.1 Principes

1. **Un code unique, une base unique**, isolation des données par organisation.
2. **Configuration plutôt que développement spécifique** : ce qui varie d'un client à l'autre est une donnée, pas du code.
3. **Modèle par défaut prêt à l'emploi** : un nouveau client démarre avec un paramétrage standard (gabarit « Établissement public »), qu'il ajuste.

### 13.2 Multi-tenant

- Nouvelle table `organisations` : `nom`, `sigle`, `slug`, `pays`, `devise` (ex. XOF), `logo_url`, `couleur_principale`, `mois_debut_exercice`, `statut`, `plan` (abonnement).
- Colonne **`organisation_id`** (non nulle, indexée) sur toutes les tables métier.
- Unicités recomposées : `(organisation_id, code)`, `(organisation_id, exercice)`, etc.
- Application du filtre :
  - au niveau applicatif : dépendance FastAPI `get_current_org()` issue du jeton, et repository de base qui filtre systématiquement ;
  - au niveau base (recommandé) : **Row-Level Security PostgreSQL** avec `SET app.current_org = …` par requête, comme filet de sécurité.
- Un rôle plateforme **super-administrateur** (hors organisation) pour créer les organisations.

### 13.3 Authentification et autorisations

- Connexion e-mail + mot de passe, **JWT** (accès court + rafraîchissement), mot de passe oublié par e-mail.
- Le jeton contient `user_id`, `organisation_id`, permissions.
- Contrôle d'accès **par permission** (pas par nom de rôle) : décorateur/dépendance `require("PTBA_VALIDER")`.
- Portée des données : un utilisateur rattaché à un département ne voit que son département, sauf permission `PTBA_VOIR_TOUT`.
- Catalogue de permissions fixe (défini dans le code), rôles **libres** par organisation (le client crée « DG », « RAF », « Coordonnateur »… et coche les permissions).

### 13.4 Paramétrage par organisation

| Élément | Mécanisme proposé |
|---|---|
| Libellés des niveaux (Objectif, Axe, Résultat, Action, Activité, Tâche) | Table `parametres_hierarchie` : libellé, format de code (ex. `{parent}.{n}`), niveau actif ou masqué |
| Champs personnalisés | Table `champs_personnalises` (entité cible, code, libellé, type : texte/nombre/date/liste/booléen, options, obligatoire, ordre, visible à l'export) + colonne **`attributs JSONB`** sur les entités concernées, validée côté API selon la définition |
| Sources de financement | Table `sources_financement` (code, libellé) ; montants d'une tâche dans `montants_tache` (`tache_id`, `source_id`, `type` AE/CP, `montant`) — remplace les 4 colonnes figées |
| Nomenclature budgétaire | Table `rubriques` par organisation (import Excel) |
| Référentiel de prix | `repertoire_prix` par organisation ; importeurs PDF (spécifique), **Excel/CSV générique** avec mappage de colonnes |
| Circuit de validation | Tables `workflow_etapes` (ordre, libellé, permission requise, portée département/global) et `workflow_transitions` ; historique dans `validations` (entité, étape, décision, commentaire, auteur, date) |
| Plafonds | `plafonds` (`exercice`, `departement_id`, `montant`) |
| Templates d'estimation | `templates_estimation` par organisation (JSON des composants et formules), initialisés depuis les 6 templates par défaut |
| Exports | Modèles d'export (colonnes, ordre, en-têtes) pour PTBA et PPM ; format « plateforme marchés publics » fourni comme modèle par défaut |
| Identité | Logo, couleurs, nom affiché, signature des e-mails |
| Notifications | Événements activés et destinataires par événement |

### 13.5 Statuts et versions

- **Activité / PTA départemental** : `BROUILLON → SOUMIS → (VALIDE_ETAPE_n …) → VALIDE | REJETE (retour BROUILLON avec commentaire)`.
- **PTBA consolidé** : `EN_CONSOLIDATION → EN_ARBITRAGE → ARBITRE → APPROUVE (verrouillé)`.
- **Versions** : à chaque jalon (soumission, arbitrage, approbation), un instantané JSON complet est enregistré (`versions_ptba` : numéro, statut, auteur, date, `contenu JSONB`) pour comparaison et archivage. Après approbation, toute modification passe par une nouvelle version (budget rectificatif).

### 13.6 Modèle de données cible (ajouts)

```
organisations ──< (toutes les tables métier via organisation_id)
organisations ──< parametres_hierarchie
organisations ──< champs_personnalises
organisations ──< sources_financement ──< montants_tache >── taches
organisations ──< workflow_etapes ──< workflow_transitions
(activites | ptba) ──< validations >── utilisateurs
notes_cadrage ──< plafonds >── departements
notes_cadrage ──< versions_ptba
taches ──< estimations (fourchette_min, fourchette_max, montant_retenu, detail JSONB, modele_version)
utilisateurs ──< notifications (type, titre, lien, lu)
organisations ──< templates_estimation
organisations ──< modeles_export
```

### 13.7 Choix d'architecture à valider en équipe (première semaine)

| Sujet | Option recommandée | Alternative |
|---|---|---|
| Isolation | Base partagée + `organisation_id` + RLS | Un schéma PostgreSQL par client (plus lourd à migrer) |
| Champs personnalisés | JSONB + définitions | EAV (tables valeur/champ), plus lourd à requêter |
| Moteur IA | Module interne du backend | Microservice séparé (si charge importante) |
| LLM | Fournisseur configurable (variable d'environnement), désactivable | Modèle local |
| Tâches longues (imports, exports, embeddings) | File de tâches simple (ARQ ou Celery + Redis) | BackgroundTasks (suffisant au début) |
| Fichiers | Stockage objet compatible S3 | Disque local |

---

## 14. Feuille de route pour 2 développeurs

Hypothèse : 2 développeurs à temps plein, sprints de 2 semaines, **environ 14 semaines**. Répartition indicative : **Dev A = backend / plateforme / IA**, **Dev B = frontend / parcours métier / exports**. Chaque sprint se termine par une démonstration.

| Sprint | Objectif | Dev A (backend) | Dev B (frontend) | Livrable |
|---|---|---|---|---|
| **0** (S1) | Socle propre | Nettoyage (§12), Docker Compose (Postgres+pgvector, API, web), pytest + base de test, CI GitHub Actions (lint + tests) | Choix npm, nettoyage package, ESLint/Prettier, découpage de la page PTBA en composants, couche `services/` par domaine | Projet qui démarre en une commande, CI verte |
| **1** (S2-3) | Organisations + authentification | Table `organisations`, `organisation_id` partout (migration), RLS, JWT, `get_current_user/org`, `require(permission)`, catalogue de permissions, super-admin | Page de connexion, contexte de session, garde de routes, menu construit depuis les permissions, page « Mon organisation » | Deux organisations isolées, accès selon permissions |
| **2** (S4-5) | Paramétrage | Hiérarchie paramétrable, champs personnalisés (JSONB + validation), sources de financement + `montants_tache`, rubriques, plafonds par exercice, import Excel/CSV générique du référentiel | Écrans de paramétrage (libellés, champs, sources, rubriques, plafonds, identité), rendu dynamique des champs personnalisés | Une organisation se configure sans code |
| **3** (S6-7) | Saisie complète du PTA | CRUD complet actions/activités/tâches/lignes budgétaires, calcul des totaux, contrôle des plafonds, codification automatique | Page Élaboration PTBA branchée : arbre, édition, lignes budgétaires depuis le référentiel, totaux en direct, import Excel | Un département saisit son PTA réel |
| **4** (S8-9) | Estimation & reformulation IA | Intégration du moteur (§10.4), correction des anomalies (§10.3), recréation de `embedding`, calcul asynchrone, templates par organisation, reformulation LLM, table `estimations` | Panneau « Suggestion de budget » (fourchette, détail, appliquer), bouton « Reformuler », éditeur de templates | Estimation proposée et traçable sur chaque activité |
| **5** (S10-11) | Validation, consolidation, arbitrage | Moteur de workflow configurable, historique des validations, détection des doublons (similarité d'embeddings) et des dépassements, arbitrage, approbation et verrouillage, versions, notifications, piste d'audit (middleware) | Écrans de validation (file d'attente, commentaires), consolidation (alertes), arbitrage (ajustements), historique des versions, centre de notifications | Cycle complet de la note de cadrage à l'approbation |
| **6** (S12-13) | PPM, exports, pilotage | Extraction PPM depuis les tâches approuvées (filtre par nature/mode de passation), modèles d'export, exports Excel/PDF PTBA et PPM, endpoints statistiques | Écran PPM (responsable des marchés), documents & archives, tableau de bord et statistiques réels | PPM exporté au format attendu |
| **7** (S14) | Mise en service | Assistant de création d'organisation avec paramétrage par défaut, données de démonstration, sauvegardes, déploiement (VPS + reverse proxy + HTTPS) | Recette de bout en bout, corrections, aide en ligne / guide utilisateur | Version 1.0 déployable chez un client |

**Critères de « terminé » pour chaque fonctionnalité :** migration Alembic, tests API (cas nominal + droits + isolation entre organisations), écran branché, permission associée, entrée dans la piste d'audit si modification de données, documentation de l'endpoint (OpenAPI).

---

## 15. Conventions de travail

**Git**

- Branche `main` protégée ; travail sur branches `feat/…`, `fix/…`, `chore/…` ; fusion par pull request relue par l'autre développeur.
- Messages de commit : `type(portée): description` (ex. `feat(ptba): CRUD des activités`).
- Jamais de secret, de `.env`, de base de données ou de document client dans le dépôt.

**Backend**

- Route → service → repository. Pas de logique métier dans les routes.
- Toute requête métier passe par un repository qui applique le filtre `organisation_id`.
- Une migration Alembic par changement de schéma, avec un nom explicite ; jamais de modification d'une migration déjà fusionnée.
- Montants : `Numeric(15,2)` en base, `Decimal` en Python, jamais `float`.

**Frontend**

- Un service par domaine dans `services/`, des types dans `types/`, validation zod pour chaque formulaire.
- Aucun texte propre à un client dans le code : libellés issus du paramétrage.
- Les composants de page restent sous ~300 lignes.

**Données de test**

- Un script de données de démonstration (organisation fictive) remplace les données réelles du client pilote.

---

## 16. Glossaire

| Terme | Définition |
|---|---|
| PTBA | Plan de Travail et Budget Annuel : ensemble des activités planifiées et budgétisées sur un exercice |
| PTA | Plan de Travail Annuel : partie opérationnelle (actions, activités, tâches) |
| PPM | Plan de Passation des Marchés : liste des marchés à passer pour exécuter le PTBA |
| Note de cadrage | Document de lancement de la campagne : orientations, enveloppe, date limite |
| Cadre de résultats | Objectifs, axes, résultats attendus et indicateurs de performance |
| AE / CP | Autorisations d'engagement / crédits de paiement |
| BI / BS | Budget initial / budget supplémentaire (deux niveaux de prix du référentiel) |
| Référentiel / répertoire des prix | Catalogue des prix unitaires de référence (aussi appelé mercuriale) |
| Arbitrage | Ajustement des budgets par la direction pour respecter l'enveloppe |
| Organisation (tenant) | Client de la plateforme, dont les données sont isolées |
