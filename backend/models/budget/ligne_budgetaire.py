from sqlalchemy import Column, Numeric, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from models.base import BaseModel

class LigneBudgetaire(BaseModel):
  
    #Détail financier d'une tâche. Lien entre une tâche et un article de la mercuriale.
  
    __tablename__ = "lignes_budgetaires"
    
    quantite = Column(Numeric(12, 2), default=1.00)
    
    # On stocke le prix appliqué au moment de la saisie 
    # pour éviter que le budget ne change si la mercuriale est mise à jour plus tard.
    prix_unitaire_applique = Column(Numeric(15, 2), nullable=False)
    
    # Clés étrangères
    tache_id = Column(UUID(as_uuid=True), ForeignKey("taches.id"), nullable=False)
    article_id = Column(UUID(as_uuid=True), ForeignKey("repertoire_prix.id"), nullable=False)
    
    tache = relationship("Tache", back_populates="lignes_budgetaires")
    article = relationship("RepertoirePrix", back_populates="lignes_budgetaires")