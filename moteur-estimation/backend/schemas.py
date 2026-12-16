"""
Schémas Pydantic pour validation des données
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Dict, List, Any
from datetime import datetime
from decimal import Decimal


# ── Schémas de base ──────────────────────────────────────────────────────────

class ActiviteBase(BaseModel):
    """Base pour les activités"""
    nom: str = Field(..., min_length=3, max_length=500)
    description: str = Field(..., min_length=10)
    famille: str


class ActiviteCreate(ActiviteBase):
    """Création d'une activité"""
    code_activite: Optional[str] = None
    parametres_proposes: Optional[Dict[str, Any]] = None


class ActiviteUpdate(BaseModel):
    """Mise à jour d'une activité"""
    nom: Optional[str] = None
    description: Optional[str] = None
    composants_reels: Optional[Dict[str, Any]] = None
    parametres_reels: Optional[Dict[str, Any]] = None
    prix_reel_total: Optional[Decimal] = None
    provenance_prix: Optional[Dict[str, str]] = None
    methode_calcul: Optional[str] = None
    commentaire: Optional[str] = None
    statut: Optional[str] = None


class ActiviteResponse(ActiviteBase):
    """Réponse activité complète"""
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    code_activite: Optional[str]
    composants_proposes: Optional[Dict[str, Any]]
    parametres_proposes: Optional[Dict[str, Any]]
    composants_reels: Optional[Dict[str, Any]]
    parametres_reels: Optional[Dict[str, Any]]
    prix_estime_bi: Optional[Decimal]
    prix_estime_bs: Optional[Decimal]
    prix_reel_total: Optional[Decimal]
    provenance_prix: Optional[Dict[str, str]]
    methode_calcul: Optional[str]
    commentaire: Optional[str]
    statut: str
    created_at: datetime
    updated_at: datetime


class ActiviteListItem(BaseModel):
    """Item pour liste d'activités"""
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    code_activite: Optional[str]
    nom: str
    famille: str
    statut: str
    prix_estime_bi: Optional[Decimal]
    prix_estime_bs: Optional[Decimal]
    prix_reel_total: Optional[Decimal]
    created_at: datetime


# ── Schémas d'estimation ─────────────────────────────────────────────────────

class EstimationRequest(BaseModel):
    """Requête d'estimation budgétaire"""
    description_activite: str = Field(..., min_length=10)
    parametres: Optional[Dict[str, Any]] = None
    top_k_rpr: int = Field(default=3, ge=1, le=10)


class ComposantEstime(BaseModel):
    """Composant estimé"""
    nom: str
    statut: str
    articles_rpr: List[Dict[str, Any]] = []
    prix_fixe: Optional[float] = None
    quantite: Optional[float] = None
    budget_bi: Optional[float] = None
    budget_bs: Optional[float] = None
    notes: str = ""


class EstimationResponse(BaseModel):
    """Réponse d'estimation"""
    famille: str
    template_nom: str
    description_activite: str
    parametres_utilises: Dict[str, Any]
    parametres_manquants: List[str]
    composants: List[Dict[str, Any]]
    totaux: Dict[str, Any]
    formule_budget: str


class ExtractionParametresRequest(BaseModel):
    """Requête d'extraction NLP des paramètres"""
    description: str = Field(..., min_length=10)
    famille: Optional[str] = None


class ExtractionParametresResponse(BaseModel):
    """Réponse extraction paramètres"""
    parametres_extraits: Dict[str, Any]
    confiance: float = Field(ge=0.0, le=1.0)
    famille_detectee: Optional[str] = None
    suggestions: List[str] = []


# ── Schémas RPR ──────────────────────────────────────────────────────────────

class RechercheRPRRequest(BaseModel):
    """Requête de recherche RPR"""
    query: str = Field(..., min_length=3)
    top_k: int = Field(default=10, ge=1, le=50)
    mode: str = Field(default="semantique", pattern="^(semantique|lexical)$")


class ArticleRPR(BaseModel):
    """Article du RPR"""
    id: int
    code: str
    designation: str
    famille: Optional[str]
    specifications: Optional[str]
    unite: Optional[str]
    prix_bi: Optional[Decimal]
    prix_bs: Optional[Decimal]
    score_similarite: Optional[float] = None


class RechercheRPRResponse(BaseModel):
    """Réponse recherche RPR"""
    query: str
    mode: str
    resultats: List[ArticleRPR]
    total: int


# ── Schémas Templates ────────────────────────────────────────────────────────

class TemplateResponse(BaseModel):
    """Réponse template"""
    famille: str
    description: str
    parametres_requis: List[str]
    composants: List[Dict[str, Any]]
    formule_budget_engagement: str
    exemples_ptba: List[str]


# ── Schémas de soumission ────────────────────────────────────────────────────

class SoumissionActivite(BaseModel):
    """Soumission finale d'une activité"""
    composants_reels: Dict[str, Any]
    parametres_reels: Dict[str, Any]
    prix_reel_total: Decimal
    provenance_prix: Dict[str, str]
    methode_calcul: str
    commentaire: Optional[str] = None


class SoumissionResponse(BaseModel):
    """Réponse de soumission"""
    success: bool
    activite_id: int
    message: str
    ecart_estimation: Optional[float] = None
    precision_score: Optional[float] = None
