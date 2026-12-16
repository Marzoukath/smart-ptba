"""
Routes API pour l'estimation budgétaire
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.schemas import (
    EstimationRequest, EstimationResponse,
    ExtractionParametresRequest, ExtractionParametresResponse
)
from backend.services.estimation_service import EstimationService

router = APIRouter()


@router.post("/suggerer", response_model=EstimationResponse)
async def suggerer_budget(
    request: EstimationRequest,
    db: Session = Depends(get_db)
):
    """
    Suggérer un budget pour une activité
    
    - Classifie automatiquement la famille d'activité
    - Charge le template correspondant
    - Recherche les articles RPR pertinents
    - Calcule les quantités via formules paramétrées
    - Retourne une estimation BI/BS avec fourchette
    
    **Amélioration**: Utilise l'historique des activités similaires pour affiner l'estimation
    """
    service = EstimationService(db)
    try:
        return service.suggerer_budget(
            description=request.description_activite,
            parametres=request.parametres,
            top_k_rpr=request.top_k_rpr
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur d'estimation: {str(e)}")


@router.post("/extraire-parametres", response_model=ExtractionParametresResponse)
async def extraire_parametres(
    request: ExtractionParametresRequest,
    db: Session = Depends(get_db)
):
    """
    Extraire automatiquement les paramètres d'une description
    
    **Amélioration NLP**: 
    - Utilise GROQ API (LLM) pour extraction intelligente
    - Détecte: nombre_participants, nombre_jours, durée, etc.
    - Exemple: "formation 30 jours pour 2 personnes" 
      → {nombre_jours: 30, nombre_participants: 2}
    """
    service = EstimationService(db)
    try:
        return service.extraire_parametres(
            description=request.description,
            famille=request.famille
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur d'extraction: {str(e)}")


@router.post("/classifier")
async def classifier_activite(
    description: str,
    db: Session = Depends(get_db)
):
    """
    Classifier une activité dans une famille
    
    **Amélioration**: Utilise à la fois:
    - Classification par mots-clés (rapide)
    - Classification LLM (précise)
    - Historique des activités similaires
    """
    service = EstimationService(db)
    try:
        result = service.classifier_activite_ameliore(description)
        return {
            "description": description,
            "famille": result["famille"],
            "confiance": result["confiance"],
            "methode": result["methode"],
            "scores": result.get("scores", {})
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur de classification: {str(e)}")
