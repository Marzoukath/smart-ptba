from sqlalchemy import Column, String, Numeric
from sqlalchemy.orm import relationship
from ..base import BaseModel

class Departement(BaseModel):
    __tablename__ = "departements"
    
    code = Column(String(20), unique=True, index=True, nullable=False) # ex: 'IT', 'RH'
    nom = Column(String(150), nullable=False)
    plafond_alloue = Column(Numeric(15, 2), default=0.00)
    
    # Relations (Miroir)
    utilisateurs = relationship("User", back_populates="departement")
    activites = relationship("Activite", back_populates="departement")

    # On ajoutera activites = relationship("Activite") plus tard pour éviter les erreurs d'import pour l'instant