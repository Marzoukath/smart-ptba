# 🚀 Estimation Budgétaire PTBA 2026 - Version 2.0

## 📋 Nouveautés Version 2.0

### ✨ Améliorations majeures

1. **API REST FastAPI complète**
   - Endpoints pour activités, estimation, RPR, templates
   - Documentation interactive Swagger (/docs)
   - Validation automatique avec Pydantic

2. **Extraction NLP des paramètres**
   - Utilise GROQ API (LLM) pour extraction intelligente
   - Exemple: "formation 30 jours pour 2 personnes" → extraction automatique
   - Fallback sur regex si API indisponible

3. **Classification améliorée**
   - Combine mots-clés + LLM pour meilleure précision
   - Score de confiance
   - Historique des activités similaires

4. **Base de données enrichie**
   - Table `activites` avec composants/paramètres proposés ET réels
   - Table `historique_estimations` pour tracking
   - Table `composants_apprentissage` pour amélioration continue
   - Calcul automatique de l'écart estimation vs réel

5. **Interface web minimaliste**
   - Design blanc épuré et moderne
   - Liste des activités avec filtres
   - Formulaire d'estimation avec extraction NLP
   - Recherche dans le RPR
   - Responsive mobile

6. **Amélioration continue**
   - Ajustement des estimations basé sur l'historique
   - Enregistrement des composants utilisés
   - Métriques de précision

## 🏗️ Architecture

```
.
├── backend/
│   ├── api/              # Routes FastAPI
│   │   ├── activites.py
│   │   ├── estimation.py
│   │   ├── rpr.py
│   │   └── templates.py
│   ├── services/         # Logique métier
│   │   ├── activite_service.py
│   │   ├── estimation_service.py
│   │   ├── rpr_service.py
│   │   ├── nlp_service.py
│   │   └── template_service.py
│   ├── models.py         # Modèles SQLAlchemy
│   ├── schemas.py        # Schémas Pydantic
│   ├── database.py       # Configuration DB
│   ├── config.py         # Configuration app
│   ├── main.py           # Point d'entrée FastAPI
│   ├── init_db.py        # Script initialisation DB
│   └── seeders.py        # Données exemple
├── frontend/
│   ├── static/
│   │   ├── css/style.css
│   │   └── js/app.js
│   └── index.html
├── code/                 # Code legacy (conservé)
│   ├── pdf_scrap.py
│   ├── vector_create.py
│   ├── recherche_semantique1.py
│   ├── classifier_activite.py
│   ├── moteur_budget.py
│   └── templates_calcul_ptba.json
└── requirements.txt
```

## 🚀 Installation

### Prérequis

- Python 3.9+
- PostgreSQL 14+ avec extension pgvector
- (Optionnel) Clé API GROQ pour NLP avancé

### 1. Installer les dépendances

```bash
pip install -r requirements.txt
```

### 2. Configuration

Créer/modifier le fichier `.env` :

```env
# Base de données
DB_HOST=localhost
DB_PORT=5432
DB_NAME=budget_ptba
DB_USER=postgres
DB_PASSWORD=votre_mot_de_passe

# API Keys (optionnel)
GROQ_API_KEY=votre_cle_groq

# Application
DEBUG=True
```

### 3. Initialiser la base de données

```bash
# Créer les tables et seeders
python backend/init_db.py
```

### 4. Charger le Répertoire des Prix (si pas déjà fait)

```bash
# Extraire le PDF
python code/pdf_scrap.py

# Vectoriser
python code/vector_create.py
```

### 5. Lancer l'application

```bash
# Démarrer le serveur
python backend/main.py

# Ou avec uvicorn
uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000
```

### 6. Accéder à l'application

- **Interface web**: http://localhost:8000
- **API docs**: http://localhost:8000/docs
- **Health check**: http://localhost:8000/health

## 📖 Utilisation

### Interface Web

1. **Liste des activités**
   - Voir toutes les activités
   - Filtrer par famille, statut
   - Rechercher par nom/description

2. **Nouvelle estimation**
   - Saisir nom et description
   - Cliquer "Extraire paramètres" pour extraction NLP
   - Vérifier/modifier les paramètres
   - Générer l'estimation
   - Voir les composants et prix estimés

3. **Recherche RPR**
   - Rechercher des articles dans le répertoire
   - Voir prix BI/BS et spécifications

### API REST

#### Créer une activité

```bash
curl -X POST http://localhost:8000/api/activites/ \
  -H "Content-Type: application/json" \
  -d '{
    "nom": "Formation IA",
    "description": "Formation de 10 jours pour 15 personnes",
    "famille": "Formation / Atelier"
  }'
```

#### Générer une estimation

```bash
curl -X POST http://localhost:8000/api/estimation/suggerer \
  -H "Content-Type: application/json" \
  -d '{
    "description_activite": "Formation de 10 jours pour 15 personnes",
    "parametres": {
      "nombre_participants": 15,
      "nombre_jours": 10
    }
  }'
```

#### Extraire paramètres (NLP)

```bash
curl -X POST http://localhost:8000/api/estimation/extraire-parametres \
  -H "Content-Type: application/json" \
  -d '{
    "description": "Formation de 30 jours pour 2 personnes avec 3 experts"
  }'
```

#### Rechercher dans le RPR

```bash
curl -X POST http://localhost:8000/api/rpr/rechercher \
  -H "Content-Type: application/json" \
  -d '{
    "query": "ordinateur portable",
    "top_k": 10,
    "mode": "semantique"
  }'
```

#### Soumettre une activité avec données réelles

```bash
curl -X POST http://localhost:8000/api/activites/1/soumettre \
  -H "Content-Type: application/json" \
  -d '{
    "composants_reels": {...},
    "parametres_reels": {...},
    "prix_reel_total": 15000000,
    "provenance_prix": {"composant1": "repertoire", "composant2": "proforma"},
    "methode_calcul": "Calcul basé sur devis fournisseurs"
  }'
```

## 🔄 Workflow complet

1. **Créer une activité** → Système propose composants/paramètres
2. **Extraction NLP** → Paramètres détectés automatiquement
3. **Validation** → Utilisateur vérifie/modifie
4. **Estimation** → Système calcule budget BI/BS
5. **Ajustement** → Utilisateur ajoute/retire composants
6. **Recherche RPR** → Pour composants personnalisés
7. **Soumission** → Enregistrement prix réels
8. **Amélioration** → Système apprend pour futures estimations

## 📊 Base de données

### Tables principales

- **activites**: Activités avec données proposées et réelles
- **historique_estimations**: Historique pour tracking
- **composants_apprentissage**: Amélioration continue
- **repertoire_prix**: RPR avec embeddings vectoriels

### Métriques calculées

- **ecart_estimation**: (prix_reel - prix_estime) / prix_estime
- **precision_score**: Score 0-1 de qualité d'estimation
- **frequence_utilisation**: Nombre d'utilisations d'un composant

## 🎯 Fonctionnalités avancées

### Amélioration par historique

Le système ajuste automatiquement les estimations en fonction de l'historique des activités similaires soumises.

### Apprentissage continu

Chaque soumission enrichit la base de connaissances pour améliorer les futures estimations.

### Classification hybride

Combine classification par mots-clés (rapide) et LLM (précise) pour meilleure fiabilité.

## 🔧 Développement

### Ajouter un nouveau template

Modifier `code/templates_calcul_ptba.json` et ajouter une nouvelle famille.

### Ajouter un endpoint API

1. Créer la route dans `backend/api/`
2. Ajouter la logique dans `backend/services/`
3. Définir les schémas dans `backend/schemas.py`

### Tests

```bash
# TODO: Ajouter tests unitaires
pytest tests/
```

## 📝 Notes importantes

- **Compatibilité**: Le code legacy (`code/`) est conservé et utilisé par les services
- **NLP**: Nécessite clé GROQ API pour extraction avancée (fallback sur regex)
- **Performance**: Le modèle E5 est chargé une seule fois au démarrage
- **Sécurité**: Pas d'authentification pour le moment (à ajouter en production)

## 🐛 Dépannage

### Erreur connexion DB

Vérifier que PostgreSQL est démarré et que les credentials dans `.env` sont corrects.

### Extension pgvector manquante

```sql
CREATE EXTENSION vector;
```

### Modèle E5 ne se charge pas

Vérifier la connexion internet et l'espace disque (modèle ~100MB).

### API GROQ ne fonctionne pas

Le système utilise automatiquement le fallback regex. Vérifier la clé API dans `.env`.

## 📄 Licence

Projet interne - PTBA 2026

## 👥 Contributeurs

- Version 1.0: Système de base avec recherche sémantique
- Version 2.0: API REST, NLP, interface web, amélioration continue
