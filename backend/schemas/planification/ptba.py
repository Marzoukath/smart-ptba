from pydantic import BaseModel, ConfigDict
from typing import List, Optional
from uuid import UUID
from decimal import Decimal

class TacheBase(BaseModel):
    intitule: str
    ae_budget_national: Decimal = Decimal("0.00")
    ae_autres_sources: Decimal = Decimal("0.00")
    cp_budget_national: Decimal = Decimal("0.00")
    cp_autres_sources: Decimal = Decimal("0.00")
    rubrique_id: Optional[UUID] = None

class TacheCreate(TacheBase):
    pass

class TacheResponse(TacheBase):
    id: UUID
    activite_id: UUID
    model_config = ConfigDict(from_attributes=True)


class ActiviteBase(BaseModel):
    code: str
    intitule: str
    nature_depenses: Optional[str] = None
    poids: Optional[Decimal] = None
    mode_execution: Optional[str] = None
    periode_execution: Optional[str] = None
    structure_responsable: Optional[str] = None
    structures_associees: Optional[str] = None
    departement_id: UUID

class ActiviteCreate(ActiviteBase):
    taches: List[TacheCreate] = []

class ActiviteResponse(ActiviteBase):
    id: UUID
    action_id: UUID
    taches: List[TacheResponse] = []
    model_config = ConfigDict(from_attributes=True)

class ActionBase(BaseModel):
    code: str
    intitule: str
    resultat_id: UUID  # <-- C'est ici qu'on s'accroche au Cadre de Résultats !

class ActionCreate(ActionBase):
    activites: List[ActiviteCreate] = []

class ActionResponse(ActionBase):
    id: UUID
    activites: List[ActiviteResponse] = []
    model_config = ConfigDict(from_attributes=True)