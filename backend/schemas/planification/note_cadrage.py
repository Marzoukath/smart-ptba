from pydantic import BaseModel, ConfigDict
from decimal import Decimal
from datetime import date, datetime
from typing import Optional
from uuid import UUID

class NoteCadrageBase(BaseModel):
    exercice: int
    enveloppe_estimative: Decimal
    date_limite: date
    orientations: Optional[str] = None
    objectif_global: Optional[str] = None
    pdf_officiel_url: Optional[str] = None

class NoteCadrageCreate(NoteCadrageBase):
    pass

class NoteCadrageResponse(NoteCadrageBase):
    id: UUID
    statut: str
    created_at: datetime


    model_config = ConfigDict(from_attributes=True)