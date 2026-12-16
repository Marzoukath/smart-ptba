"""
Seeders pour peupler la base de données avec des activités exemple
"""
import sys
import os
from pathlib import Path
from sqlalchemy.orm import Session
from decimal import Decimal

# Ajouter le répertoire parent au path
sys.path.insert(0, str(Path(__file__).parent.parent))

from backend.models import Activite, StatutActivite
from backend.database import SessionLocal


ACTIVITES_EXEMPLE = [
    {
        "code_activite": "FORM-2026-001",
        "nom": "Summer School matériaux innovants écologiques",
        "description": "Organiser la 5ème édition de la Summer School sur les matériaux innovants écologiques pour 60 participants pendant 2 semaines",
        "famille": "Formation / Atelier",
        "parametres_proposes": {
            "nombre_participants": 60,
            "nombre_jours": 14,
            "nombre_experts_encadrants": 8,
            "experts_etrangers": True,
            "nombre_experts_locaux": 5,
            "nombre_experts_etrangers": 3
        }
    },
    {
        "code_activite": "FORM-2026-002",
        "nom": "Formation techniques rayonnement X",
        "description": "Formation sur les techniques de rayonnement X pour 60 participants sur 3 axes thématiques",
        "famille": "Formation / Atelier",
        "parametres_proposes": {
            "nombre_participants": 60,
            "nombre_jours": 5,
            "nombre_experts_encadrants": 6,
            "experts_etrangers": False,
            "nombre_experts_locaux": 6
        }
    },
    {
        "code_activite": "FORM-2026-003",
        "nom": "Formation continue Intelligence Artificielle",
        "description": "Programme de formation continue en IA pour 15 professionnels",
        "famille": "Formation / Atelier",
        "parametres_proposes": {
            "nombre_participants": 15,
            "nombre_jours": 10,
            "nombre_experts_encadrants": 3,
            "experts_etrangers": True,
            "nombre_experts_locaux": 2,
            "nombre_experts_etrangers": 1
        }
    },
    {
        "code_activite": "PRES-2026-001",
        "nom": "Élaboration stratégie Recherche & Innovation",
        "description": "Recruter un consultant pour élaborer le document d'orientation stratégique Recherche & Innovation",
        "famille": "Prestation intellectuelle",
        "parametres_proposes": {
            "niveau_consultant": "bac+5/6",
            "duree_mission_jours": 10,
            "type_consultant": "international"
        }
    },
    {
        "code_activite": "PRES-2026-002",
        "nom": "Consultant théorie du changement",
        "description": "Mission de consultant pour élaborer la théorie du changement du projet",
        "famille": "Prestation intellectuelle",
        "parametres_proposes": {
            "niveau_consultant": "bac+3/4",
            "duree_mission_jours": 30,
            "type_consultant": "national"
        }
    },
    {
        "code_activite": "PRES-2026-003",
        "nom": "Évaluation Te - Consultant externe",
        "description": "Recruter un consultant pour l'évaluation du projet Te sur 60 jours",
        "famille": "Prestation intellectuelle",
        "parametres_proposes": {
            "niveau_consultant": "bac+3/4",
            "duree_mission_jours": 60,
            "type_consultant": "national"
        }
    },
    {
        "code_activite": "PRES-2026-004",
        "nom": "Analyse de marché - Plan d'affaires",
        "description": "Consultant pour analyse de marché et élaboration du plan d'affaires",
        "famille": "Prestation intellectuelle",
        "parametres_proposes": {
            "niveau_consultant": "bac+5/6",
            "duree_mission_jours": 40,
            "type_consultant": "international"
        }
    },
    {
        "code_activite": "RECR-2026-001",
        "nom": "Recrutement enseignants permanents",
        "description": "Recruter 8 enseignants permanents pour les filières d'ingénieurs",
        "famille": "Recrutement / Stagiaires",
        "parametres_proposes": {
            "type_personnel": "enseignant_permanent",
            "nombre_personnes": 8,
            "duree_contrat_mois": 12,
            "niveau_diplome": "doctorat"
        }
    },
    {
        "code_activite": "RECR-2026-002",
        "nom": "Honoraires vacataires - 500 heures",
        "description": "Honoraires pour 12 enseignants vacataires, 500 heures de cours",
        "famille": "Recrutement / Stagiaires",
        "parametres_proposes": {
            "type_personnel": "vacataire",
            "nombre_personnes": 12,
            "nombre_heures_cours": 500
        }
    },
    {
        "code_activite": "RECR-2026-003",
        "nom": "Stagiaires Master - Surveillance polluants",
        "description": "Recruter 2 stagiaires Master pour surveillance des polluants, 6 mois",
        "famille": "Recrutement / Stagiaires",
        "parametres_proposes": {
            "type_personnel": "stagiaire",
            "nombre_personnes": 2,
            "duree_stage_mois": 6,
            "niveau_diplome": "master"
        }
    },
    {
        "code_activite": "ACQU-2026-001",
        "nom": "Accessoires spectromètre fluorescence X",
        "description": "Acquérir les accessoires du spectromètre de fluorescence X (logiciels et câblages)",
        "famille": "Acquisition équipements",
        "parametres_proposes": {
            "type_equipement": "scientifique",
            "quantite": 1,
            "necessite_installation": True,
            "necessite_formation_utilisateurs": True
        }
    },
    {
        "code_activite": "ACQU-2026-002",
        "nom": "Licences logicielles - Matlab, COMSOL, Fluent",
        "description": "Modules complémentaires Matlab (30 postes), COMSOL (25 postes), Fluent (25 postes)",
        "famille": "Acquisition équipements",
        "parametres_proposes": {
            "type_equipement": "logiciel",
            "quantite": 80,
            "necessite_installation": True,
            "necessite_formation_utilisateurs": True
        }
    },
    {
        "code_activite": "ACQU-2026-003",
        "nom": "Équipements laboratoire - Conductimètre, ATG, spectromètres",
        "description": "Acquisition conductimètre, ATG, spectromètres UV-Visible et IR pour laboratoire",
        "famille": "Acquisition équipements",
        "parametres_proposes": {
            "type_equipement": "scientifique",
            "quantite": 4,
            "necessite_installation": True,
            "necessite_formation_utilisateurs": True
        }
    },
    {
        "code_activite": "ACQU-2026-004",
        "nom": "Serveurs et accessoires informatiques",
        "description": "Acquisition de serveurs et accessoires pour infrastructure IT",
        "famille": "Acquisition équipements",
        "parametres_proposes": {
            "type_equipement": "informatique",
            "quantite": 5,
            "necessite_installation": True,
            "necessite_formation_utilisateurs": False
        }
    },
    {
        "code_activite": "FONC-2026-001",
        "nom": "Charges salariales personnel - 22 postes",
        "description": "Assurer les charges salariales de 22 postes (hors DG et enseignants permanents)",
        "famille": "Fonctionnement récurrent",
        "parametres_proposes": {
            "type_depense": "salaires",
            "periode_mois": 12,
            "nombre_beneficiaires_ou_unites": 22
        }
    },
    {
        "code_activite": "FONC-2026-002",
        "nom": "Charges sociales annuelles",
        "description": "Charges sociales pour l'ensemble du personnel",
        "famille": "Fonctionnement récurrent",
        "parametres_proposes": {
            "type_depense": "charges_sociales",
            "periode_mois": 12
        }
    },
    {
        "code_activite": "FONC-2026-003",
        "nom": "Assurance maladie personnel",
        "description": "Prime assurance maladie pour le personnel (80% employeur)",
        "famille": "Fonctionnement récurrent",
        "parametres_proposes": {
            "type_depense": "assurance",
            "periode_mois": 12,
            "nombre_beneficiaires_ou_unites": 30
        }
    },
    {
        "code_activite": "FONC-2026-004",
        "nom": "Frais exploitation bâtiment Te",
        "description": "Loyer, électricité, eau, gardiennage, entretien du bâtiment Te",
        "famille": "Fonctionnement récurrent",
        "parametres_proposes": {
            "type_depense": "exploitation_batiment",
            "periode_mois": 12
        }
    },
    {
        "code_activite": "MISS-2026-001",
        "nom": "Missions internationales et locales - 24 missions",
        "description": "Frais de déplacement pour 12 missions internationales et 12 missions locales",
        "famille": "Mission / Déplacement",
        "parametres_proposes": {
            "nombre_missions": 24,
            "destination": "mixte",
            "duree_mission_jours": 5,
            "nombre_personnes_par_mission": 2
        }
    },
    {
        "code_activite": "MISS-2026-002",
        "nom": "Perdiems missions 2026",
        "description": "Perdiems pour l'ensemble des missions prévues en 2026",
        "famille": "Mission / Déplacement",
        "parametres_proposes": {
            "nombre_missions": 24,
            "destination": "mixte",
            "duree_mission_jours": 5,
            "nombre_personnes_par_mission": 2
        }
    }
]


def seed_activites(db: Session):
    """Peuple la base avec des activités exemple"""
    print("🌱 Seeding activités...")
    
    # Vérifier si déjà peuplé
    count = db.query(Activite).count()
    if count > 0:
        print(f"⚠️  Base déjà peuplée ({count} activités). Skip seeding.")
        return
    
    for data in ACTIVITES_EXEMPLE:
        activite = Activite(
            code_activite=data["code_activite"],
            nom=data["nom"],
            description=data["description"],
            famille=data["famille"],
            parametres_proposes=data["parametres_proposes"],
            statut=StatutActivite.BROUILLON
        )
        db.add(activite)
    
    db.commit()
    print(f"✅ {len(ACTIVITES_EXEMPLE)} activités créées")


def run_seeders():
    """Exécute tous les seeders"""
    db = SessionLocal()
    try:
        seed_activites(db)
    finally:
        db.close()


if __name__ == "__main__":
    run_seeders()
