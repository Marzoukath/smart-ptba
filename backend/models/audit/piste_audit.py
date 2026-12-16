from sqlalchemy import Column, String, Text, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from models.base import BaseModel

class PisteAudit(BaseModel):
    """
    Enregistre de manière immuable toutes les actions effectuées sur le système.
    """
    __tablename__ = "pistes_audit"
    
    utilisateur_id = Column(UUID(as_uuid=True), ForeignKey("utilisateurs.id"), nullable=True)
    action = Column(String(50), nullable=False) # ex: 'CREATE', 'UPDATE', 'DELETE', 'LOGIN'
    table_concernee = Column(String(100), nullable=False) # ex: 'taches', 'notes_cadrage'
    id_enregistrement = Column(String(100), nullable=True) # L'UUID de la ligne modifiée
    
    details_avant = Column(Text, nullable=True) # JSON de l'état avant modif
    details_apres = Column(Text, nullable=True) # JSON de l'état après modif
    adresse_ip = Column(String(45), nullable=True)
    navigateur = Column(String(255), nullable=True)
    
    utilisateur = relationship("User")