# Estimation_Budget - Moteur d'Estimation Budgétaire PTBA 2026

## Aperçu
Outil d'aide à l'estimation budgétaire pour les activités du Plan de Travail Budgétaire Annuel (PTBA 2026).  
Utilise un pipeline RAG (Retrieval-Augmented Generation) avec :
- Extraction du Répertoire des Prix de Référence (RPR) du Bénin depuis PDF.
- Recherche sémantique vectorielle sur PostgreSQL/pgvector.
- Classification automatique des activités.
- Templates paramétrés par famille d'activité pour calculs automatisés.

Supporte les familles : Formation/Atelier, Prestation intellectuelle, Recrutement/Stagiaires, Acquisition équipements, Fonctionnement récurrent, Mission/Déplacement.

## Workflow Principal
```
1. pdf_scrap.py       → Extrait articles RPR (erepertoire.pdf) → PostgreSQL
2. vector_create.py   → Crée embeddings (SentenceTransformer E5)
3. classifier_activite → Détecte famille (ex: "Formation / Atelier")
4. moteur_budget.py   → Charge template JSON → Recherche RPR sémantique
                      → Calcule BI/BS avec formules paramétrées
```

## Installation et Prérequis
```
PostgreSQL avec extension pgvector
.env avec DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
pip install pdfplumber psycopg2 sentence-transformers python-dotenv
```

## Utilisation
### Pipeline Complet
```bash
# 1. Charger le RPR
python code/pdf_scrap.py

# 2. Vectoriser
python code/vector_create.py

# 3. Estimer un budget
python code/moteur_budget.py
```
Saisissez une description d'activité (ex: "Formation 2 jours 30 participants"), répondez aux paramètres.

### API Programmatique
```python
from moteur_budget import suggerer_budget
from recherche_semantique1 import RechercheurRPR

rpr = RechercheurRPR()
result = suggerer_budget(
    "Organiser atelier formation IA",
    {"nombre_participants": 25, "nombre_jours": 3}
)
print(result["totaux"]["fourchette"])  # "12 500 000 – 15 200 000 FCFA"
```

## Structure des Fichiers
- `code/erepertoire.pdf`     : Répertoire des Prix de Référence (source).
- `code/pdf_scrap.py`        : Extraction PDF → DB.
- `code/vector_create.py`    : Embeddings pgvector.
- `code/recherche_semantique1.py` : Recherche cosine similarity.
- `code/classifier_activite.py` : Classification par mots-clés.
- `code/moteur_budget.py`    : Moteur principal (classification + templates + RPR).
- `code/templates_calcul_ptba.json` : Templates par famille (composants, formules, taux fixes).

## BDD - Table `repertoire_prix`
```
id, code, famille, designation, specifications, unite_mesure,
prix_bi, prix_bs, embedding (vector<384>)
```

## Limites et Améliorations
- Recherche sémantique : Top-3 articles RPR (configurable).
- Composants "devis_requis" : Budgets hors RPR (à ajuster manuellement).
- Templates : Basés sur PTBA 2026 ; extensible via JSON.
- Performances : Modèle E5-small (384 dim) pour équilibre vitesse/précision.

