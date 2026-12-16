from sqlalchemy import Column, String, Table, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from ..base import BaseModel, Base

# Table d'association "Many-to-Many" entre rôles et permissions
role_permissions = Table(
    "role_permissions",
    Base.metadata,
    Column("role_id", UUID(as_uuid=True), ForeignKey("roles.id"), primary_key=True),
    Column("permission_id", UUID(as_uuid=True), ForeignKey("permissions.id"), primary_key=True)
)

class Role(BaseModel):
    __tablename__ = "roles"
    
    code = Column(String(50), unique=True, index=True, nullable=False) # ex: 'DG', 'RSE'
    libelle = Column(String(100), nullable=False) # ex: 'Directeur Général'
    
    # Relations
    permissions = relationship("Permission", secondary=role_permissions, back_populates="roles")
    utilisateurs = relationship("User", back_populates="role")