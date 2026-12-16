"""
Routes API pour la gestion des activités
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from backend.database import get_db
from backend.models import Activite, StatutActivite
from backend.schemas import (
    ActiviteCreate, ActiviteUpdate, ActiviteResponse, 
    ActiviteListItem, SoumissionActivite, SoumissionResponse
)
from backend.services.activite_service import ActiviteService

router = APIRouter()


@router.post("/", response_model=ActiviteResponse, status_code=201)
async def create_activite(
    activite: ActiviteCreate,
    db: Session = Depends(get_db)
):
    """
    Créer une nouvelle activité
    
    - Génère automatiquement le code_activite si non fourni
    - Détecte la famille via classification
    - Propose composants et paramètres via templates
    """
    service = ActiviteService(db)
    return service.create_activite(activite)


@router.get("/", response_model=List[ActiviteListItem])
async def list_activites(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    famille: Optional[str] = None,
    statut: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Liste des activités avec filtres et pagination
    
    - **skip**: Nombre d'éléments à sauter
    - **limit**: Nombre max d'éléments à retourner
    - **famille**: Filtrer par famille
    - **statut**: Filtrer par statut
    - **search**: Recherche textuelle dans nom/description
    """
    service = ActiviteService(db)
    return service.list_activites(
        skip=skip, 
        limit=limit, 
        famille=famille, 
        statut=statut, 
        search=search
    )


@router.get("/{activite_id}", response_model=ActiviteResponse)
async def get_activite(
    activite_id: int,
    db: Session = Depends(get_db)
):
    """Récupérer une activité par ID"""
    service = ActiviteService(db)
    activite = service.get_activite(activite_id)
    if not activite:
        raise HTTPException(status_code=404, detail="Activité non trouvée")
    return activite


@router.put("/{activite_id}", response_model=ActiviteResponse)
async def update_activite(
    activite_id: int,
    activite_update: ActiviteUpdate,
    db: Session = Depends(get_db)
):
    """
    Mettre à jour une activité
    
    - Permet de modifier composants, paramètres, prix réels
    - Met à jour le statut
    """
    service = ActiviteService(db)
    activite = service.update_activite(activite_id, activite_update)
    if not activite:
        raise HTTPException(status_code=404, detail="Activité non trouvée")
    return activite


@router.delete("/{activite_id}", status_code=204)
async def delete_activite(
    activite_id: int,
    db: Session = Depends(get_db)
):
    """Supprimer une activité"""
    service = ActiviteService(db)
    success = service.delete_activite(activite_id)
    if not success:
        raise HTTPException(status_code=404, detail="Activité non trouvée")
    return None


@router.post("/{activite_id}/soumettre", response_model=SoumissionResponse)
async def soumettre_activite(
    activite_id: int,
    soumission: SoumissionActivite,
    db: Session = Depends(get_db)
):
    """
    Soumettre une activité avec les données réelles
    
    - Enregistre composants réels, paramètres réels, prix réels
    - Calcule l'écart d'estimation
    - Crée un historique pour amélioration continue
    - Change le statut à "soumis"
    """
    service = ActiviteService(db)
    return service.soumettre_activite(activite_id, soumission)


@router.get("/{activite_id}/historique")
async def get_historique(
    activite_id: int,
    db: Session = Depends(get_db)
):
    """Récupérer l'historique des estimations d'une activité"""
    service = ActiviteService(db)
    return service.get_historique(activite_id)


@router.post("/{activite_id}/dupliquer", response_model=ActiviteResponse)
async def dupliquer_activite(
    activite_id: int,
    db: Session = Depends(get_db)
):
    """Dupliquer une activité existante"""
    service = ActiviteService(db)
    activite = service.dupliquer_activite(activite_id)
    if not activite:
        raise HTTPException(status_code=404, detail="Activité non trouvée")
    return activite
