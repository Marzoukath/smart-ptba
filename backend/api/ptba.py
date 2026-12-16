from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import traceback
from uuid import UUID

from core.database import get_db
# Assure-toi que le chemin d'import correspond à ton projet
from models.planification.ptba_models import Action, Activite, Tache, ResultatAttendu
from schemas.planification.ptba import ActionCreate, ActionResponse

router = APIRouter(prefix="/ptba", tags=["PTBA Opérationnel"])

@router.post("/actions", response_model=ActionResponse, status_code=status.HTTP_201_CREATED)
def create_action_cascade(
    action_in: ActionCreate,
    db: Session = Depends(get_db)
):
    try:
        # 1. Vérification stricte : L'action doit être liée à un Résultat Attendu valide
        resultat = db.query(ResultatAttendu).filter(ResultatAttendu.id == action_in.resultat_id).first()
        if not resultat:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, 
                detail="Le Résultat Attendu spécifié est introuvable."
            )

        # 2. Création de l'Action
        db_action = Action(
            code=action_in.code,
            intitule=action_in.intitule,
            resultat_id=action_in.resultat_id
        )
        db.add(db_action)
        db.flush() # Récupère l'ID de l'action

        # 3. Création des Activités
        for act_in in action_in.activites:
            db_activite = Activite(
                code=act_in.code,
                intitule=act_in.intitule,
                nature_depenses=act_in.nature_depenses,
                poids=act_in.poids,
                mode_execution=act_in.mode_execution,
                periode_execution=act_in.periode_execution,
                structure_responsable=act_in.structure_responsable,
                structures_associees=act_in.structures_associees,
                departement_id=act_in.departement_id,
                action_id=db_action.id
            )
            db.add(db_activite)
            db.flush() # Récupère l'ID de l'activité

            # 4. Création des Tâches (Le chiffrage financier)
            for tache_in in act_in.taches:
                db_tache = Tache(
                    intitule=tache_in.intitule,
                    ae_budget_national=tache_in.ae_budget_national,
                    ae_autres_sources=tache_in.ae_autres_sources,
                    cp_budget_national=tache_in.cp_budget_national,
                    cp_autres_sources=tache_in.cp_autres_sources,
                    rubrique_id=tache_in.rubrique_id,
                    activite_id=db_activite.id
                )
                db.add(db_tache)

        # Validation finale de la transaction
        db.commit()
        db.refresh(db_action)
        return db_action

    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback() 
        print("\n=== ERREUR D'INSERTION PTBA EN CASCADE ===")
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la sauvegarde : {str(e)}"
        )