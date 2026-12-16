from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional
from uuid import UUID
from datetime import datetime

# Imports pour imbriquer les réponses
from .role import RoleResponse
from ..organisation.department import DepartementResponse

class UserBase(BaseModel):
    email: EmailStr # Pydantic vérifiera que c'est un format email valide !
    nom_complet: str
    role_id: UUID
    departement_id: Optional[UUID] = None

class UserCreate(UserBase):
    # Obligatoire à la création, mais absent du UserBase pour ne pas fuiter
    mot_de_passe: str 

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    nom_complet: Optional[str] = None
    role_id: Optional[UUID] = None
    departement_id: Optional[UUID] = None
    mot_de_passe: Optional[str] = None
    is_active: Optional[bool] = None

class UserResponse(UserBase):
    id: UUID
    is_active: bool
    created_at: datetime
    
    # Au lieu de renvoyer juste "role_id", on renvoie tout l'objet Rôle et Département
    # C'est magique pour React : il aura direct user.role.libelle sans faire d'autre requête !
    role: RoleResponse
    departement: Optional[DepartementResponse] = None

    model_config = ConfigDict(from_attributes=True)