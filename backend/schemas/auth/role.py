from pydantic import BaseModel, ConfigDict
from typing import List, Optional
from uuid import UUID
from datetime import datetime
from .permission import PermissionResponse # On importe le schéma défini juste au-dessus

class RoleBase(BaseModel):
    code: str
    libelle: str

class RoleCreate(RoleBase):
    # Optionnel : On peut envoyer une liste d'IDs de permissions à la création
    permission_ids: Optional[List[UUID]] = []

class RoleUpdate(BaseModel):
    code: Optional[str] = None
    libelle: Optional[str] = None
    permission_ids: Optional[List[UUID]] = None
    is_active: Optional[bool] = None

class RoleResponse(RoleBase):
    id: UUID
    is_active: bool
    created_at: datetime
    # Le frontend recevra automatiquement toutes les permissions détaillées de ce rôle !
    permissions: List[PermissionResponse] = []

    model_config = ConfigDict(from_attributes=True)