# SMART PTBA

Plateforme SaaS configurable d'élaboration du **Plan de Travail et Budget Annuel (PTBA)** et du **Plan de Passation des Marchés (PPM)** : note de cadrage, cadre de résultats, saisie du plan d'actions budgétisé, estimation assistée par IA, circuit de validation, consolidation, arbitrage, approbation et exports.

> Statut : en développement (~35–40 % de la cible fonctionnelle).

## Structure

| Dossier | Contenu |
|---|---|
| `backend/` | API FastAPI + PostgreSQL (SQLAlchemy, Alembic) |
| `frontend/` | Application web Next.js / React / Tailwind |
| `moteur-estimation/` | Prototype IA d'estimation budgétaire (à intégrer au backend) |
| `docs/` | Documentation technique |

## Démarrage rapide

Voir **[docs/GUIDE_DEVELOPPEUR.md](docs/GUIDE_DEVELOPPEUR.md)**, section 5.

```bash
# Backend
cd backend && python -m venv venv && venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env    # renseigner les valeurs
alembic upgrade head
uvicorn main:app --reload --port 8000

# Frontend
cd frontend && npm install
copy .env.example .env.local
npm run dev
```

## Règles

- Aucun secret ni fichier `.env` dans le dépôt : seuls les `.env.example` sont versionnés.
- Aucun document ni donnée de client dans le dépôt.
- Travail sur branches + pull requests (voir le guide, section 15).
