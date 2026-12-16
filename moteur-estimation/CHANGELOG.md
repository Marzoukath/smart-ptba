# 📝 Changelog - Estimation Budgétaire PTBA 2026

Toutes les modifications notables de ce projet sont documentées dans ce fichier.

## [2.0.0] - 2026-04-23

### 🎉 Nouvelle version majeure

Cette version représente une refonte complète du système avec de nombreuses améliorations.

### ✨ Ajouts

#### Backend & API
- **API REST FastAPI complète** avec documentation Swagger automatique
- **Endpoints structurés** :
  - `/api/activites` - CRUD complet des activités
  - `/api/estimation` - Génération d'estimations avec NLP
  - `/api/rpr` - Recherche dans le Répertoire des Prix
  - `/api/templates` - Gestion des templates
- **Service NLP** avec GROQ API pour extraction intelligente des paramètres
- **Classification améliorée** combinant mots-clés et LLM
- **Amélioration par historique** - ajustement automatique basé sur activités similaires
- **Système d'apprentissage continu** via table `composants_apprentissage`

#### Base de données
- **Table `activites`** avec colonnes pour données proposées ET réelles
- **Table `historique_estimations`** pour tracking et métriques
- **Table `composants_apprentissage`** pour amélioration continue
- **Calcul automatique** de l'écart d'estimation et score de précision
- **Seeders** avec 20 activités exemple du PTBA 2026

#### Frontend
- **Interface web minimaliste** avec design blanc épuré
- **Page liste des activités** avec filtres et recherche
- **Formulaire d'estimation** avec extraction NLP automatique
- **Page recherche RPR** avec résultats détaillés
- **Modal de détail** pour chaque activité
- **Design responsive** pour mobile et tablette

#### Documentation
- `README_V2.md` - Documentation complète
- `QUICKSTART.md` - Guide de démarrage rapide
- `DEPLOYMENT.md` - Guide de déploiement production
- `ROADMAP.md` - Feuille de route du projet
- `CHANGELOG.md` - Ce fichier

#### Scripts & Outils
- `backend/init_db.py` - Initialisation automatique de la base
- `backend/seeders.py` - Données exemple
- `test_api.py` - Tests automatisés de l'API
- `start.bat` / `start.sh` - Scripts de démarrage
- `.env.example` - Configuration exemple

### 🔄 Modifications

#### Code existant (conservé et amélioré)
- `code/pdf_scrap.py` - Extraction PDF (inchangé)
- `code/vector_create.py` - Vectorisation (inchangé)
- `code/recherche_semantique1.py` - Recherche sémantique (utilisé par services)
- `code/classifier_activite.py` - Classification (utilisé par services)
- `code/moteur_budget.py` - Moteur budget (utilisé par services)
- `code/templates_calcul_ptba.json` - Templates (inchangé)

#### Architecture
- **Séparation claire** : Backend (FastAPI) + Frontend (HTML/CSS/JS)
- **Services métier** : Logique isolée dans `backend/services/`
- **Modèles SQLAlchemy** : ORM pour gestion DB
- **Schémas Pydantic** : Validation automatique des données

### 🚀 Améliorations

#### Performance
- **Cache du modèle E5** - chargé une seule fois au démarrage
- **Requêtes optimisées** avec SQLAlchemy
- **Pagination** sur liste des activités

#### UX/UI
- **Design minimaliste** blanc et épuré
- **Feedback visuel** sur toutes les actions
- **Messages d'erreur** clairs et explicites
- **Chargement progressif** des données

#### Qualité du code
- **Type hints** Python partout
- **Docstrings** sur toutes les fonctions
- **Gestion d'erreurs** robuste
- **Logging** structuré

#### Sécurité
- **Validation Pydantic** sur toutes les entrées
- **Paramètres SQL** échappés automatiquement
- **CORS** configuré
- **Secrets** dans fichier .env

### 🐛 Corrections

- Correction de l'extraction PDF pour tableaux à 11/13/15 colonnes
- Amélioration de la normalisation des prix
- Gestion des embeddings NULL
- Meilleure gestion des erreurs de connexion DB

### 📊 Métriques

- **+3000 lignes** de code backend
- **+500 lignes** de code frontend
- **+1500 lignes** de documentation
- **20 activités** exemple
- **6 familles** d'activités supportées
- **4 endpoints** API principaux

### 🔧 Technique

#### Dépendances ajoutées
- `fastapi` - Framework web
- `uvicorn` - Serveur ASGI
- `sqlalchemy` - ORM
- `pydantic` - Validation
- `groq` - API LLM
- `alembic` - Migrations DB (prévu)

#### Configuration
- Support `.env` pour configuration
- Settings centralisés dans `backend/config.py`
- Variables d'environnement documentées

### 📝 Notes de migration

#### Depuis version 1.0

1. **Base de données** : Nouvelles tables créées automatiquement
2. **Code legacy** : Conservé et utilisé par les services
3. **Compatibilité** : Aucune modification des fichiers existants requis
4. **Migration** : Exécuter `python backend/init_db.py`

#### Données existantes

- Les données du RPR existantes sont préservées
- Les embeddings existants sont réutilisés
- Aucune perte de données

### 🎯 Prochaines étapes

Voir `ROADMAP.md` pour les fonctionnalités prévues en version 2.1 :
- Authentification JWT
- Tableau de bord statistiques
- Export PDF/Excel
- Tests unitaires
- CI/CD

---

## [1.0.0] - 2025-XX-XX

### Version initiale

- Extraction PDF du Répertoire des Prix
- Vectorisation avec SentenceTransformers E5
- Recherche sémantique avec pgvector
- Classification par mots-clés
- Moteur d'estimation budgétaire
- Templates JSON par famille
- CLI interactif

---

## Format

Ce changelog suit le format [Keep a Changelog](https://keepachangelog.com/fr/1.0.0/),
et ce projet adhère au [Semantic Versioning](https://semver.org/lang/fr/).

### Types de changements

- **Ajouts** : Nouvelles fonctionnalités
- **Modifications** : Changements de fonctionnalités existantes
- **Obsolète** : Fonctionnalités bientôt supprimées
- **Suppressions** : Fonctionnalités supprimées
- **Corrections** : Corrections de bugs
- **Sécurité** : Corrections de vulnérabilités
