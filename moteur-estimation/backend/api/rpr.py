"""
Routes API pour la recherche dans le Répertoire des Prix de Référence
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional

from backend.database import get_db
from backend.schemas import RechercheRPRRequest, RechercheRPRResponse, ArticleRPR
from backend.services.rpr_service import RPRService

router = APIRouter()


@router.post("/rechercher", response_model=RechercheRPRResponse)
async def rechercher_rpr(
    request: RechercheRPRRequest,
    db: Session = Depends(get_db)
):
    """
    Rechercher dans le Répertoire des Prix de Référence
    
    **Modes disponibles**:
    - **semantique**: Recherche vectorielle par similarité (défaut)
    - **lexical**: Recherche par mots-clés exacts
    
    Retourne les articles les plus pertinents avec scores de similarité
    """
    service = RPRService(db)
    try:
        resultats = service.rechercher(
            query=request.query,
            top_k=request.top_k,
            mode=request.mode
        )
        return RechercheRPRResponse(
            query=request.query,
            mode=request.mode,
            resultats=resultats,
            total=len(resultats)
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur de recherche: {str(e)}")


@router.get("/article/{code}", response_model=ArticleRPR)
async def get_article_by_code(
    code: str,
    db: Session = Depends(get_db)
):
    """Récupérer un article RPR par son code"""
    service = RPRService(db)
    article = service.get_by_code(code)
    if not article:
        raise HTTPException(status_code=404, detail="Article non trouvé")
    return article


@router.get("/familles")
async def get_familles_rpr(
    db: Session = Depends(get_db)
):
    """Liste des familles d'articles dans le RPR"""
    service = RPRService(db)
    return {"familles": service.get_familles()}


@router.get("/stats")
async def get_stats_rpr(
    db: Session = Depends(get_db)
):
    """Statistiques du Répertoire des Prix de Référence"""
    service = RPRService(db)
    return service.get_stats()
