from pydantic import BaseModel, ConfigDict
from uuid import UUID

class PermissionBase(BaseModel):
    code: str
    ressource: str
    description: str | None = None

class PermissionResponse(PermissionBase):
    id: UUID
    
    model_config = ConfigDict(from_attributes=True)