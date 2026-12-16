from pydantic import BaseModel, ConfigDict
from typing import Optional
from uuid import UUID
from datetime import datetime


class DepartementBase(BaseModel):
    code: str
    nom: str
    plafond_alloue: float = 0.0


class DepartementCreate(DepartementBase):
    pass # Rien de plus que la base pour l'instant

# 3. Update : Ce que le Frontend envoie pour modifier (tous les champs sont optionnels)
class DepartementUpdate(BaseModel):
    code: Optional[str] = None
    nom: Optional[str] = None
    plafond_alloue: Optional[float] = None
    is_active: Optional[bool] = None

# 4. Response : Ce que l'API renvoie au Frontend (inclut l'ID et les dates)
class DepartementResponse(DepartementBase):
    id: UUID
    is_active: bool
    created_at: datetime
    updated_at: datetime

    # Permet à Pydantic de lire les objets SQLAlchemy directement
    model_config = ConfigDict(from_attributes=True)