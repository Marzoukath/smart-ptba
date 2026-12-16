"""
Routes API pour la gestion des templates
"""
from fastapi import APIRouter, HTTPException
from typing import List, Optional

from backend.schemas import TemplateResponse
from backend.services.template_service import TemplateService

router = APIRouter()


@router.get("/", response_model=List[dict])
async def list_templates():
    """
    Liste tous les templates disponibles
    
    Retourne les 6 familles d'activités avec leurs métadonnées
    """
    service = TemplateService()
    return service.list_templates()


@router.get("/{famille}", response_model=TemplateResponse)
async def get_template(famille: str):
    """
    Récupérer un template par famille
    
    Retourne la structure complète:
    - Paramètres requis
    - Composants avec formules
    - Exemples PTBA
    """
    service = TemplateService()
    template = service.get_template(famille)
    if not template:
        raise HTTPException(
            status_code=404, 
            detail=f"Template non trouvé pour la famille: {famille}"
        )
    return template


@router.get("/{famille}/composants")
async def get_composants_template(famille: str):
    """Liste des composants d'un template"""
    service = TemplateService()
    template = service.get_template(famille)
    if not template:
        raise HTTPException(status_code=404, detail="Template non trouvé")
    return {
        "famille": famille,
        "composants": template.get("composants", [])
    }


@router.get("/{famille}/parametres")
async def get_parametres_template(famille: str):
    """Liste des paramètres requis d'un template"""
    service = TemplateService()
    template = service.get_template(famille)
    if not template:
        raise HTTPException(status_code=404, detail="Template non trouvé")
    return {
        "famille": famille,
        "parametres_requis": template.get("parametres_requis", [])
    }
