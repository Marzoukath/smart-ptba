from sqlalchemy import Column, String, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from ..base import BaseModel

class User(BaseModel):
    __tablename__ = "utilisateurs"
    
    email = Column(String(255), unique=True, index=True, nullable=False)
    mot_de_passe_hash = Column(String(255), nullable=False)
    nom_complet = Column(String(150), nullable=False)
    
    # Clés étrangères
    role_id = Column(UUID(as_uuid=True), ForeignKey("roles.id"), nullable=False)
    # Le département est "nullable=True" car le DG ou l'Admin n'ont pas forcément de département
    departement_id = Column(UUID(as_uuid=True), ForeignKey("departements.id"), nullable=True) 
    
    # Relations (Miroir)
    role = relationship("Role", back_populates="utilisateurs")
    departement = relationship("Departement", back_populates="utilisateurs")