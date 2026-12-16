from sqlalchemy import Column, String, Integer, ForeignKey
from sqlalchemy.orm import relationship
from models.base import BaseModel

class PPM(BaseModel):
    __tablename__ = "plans_passation_marches"
    
    exercice = Column(Integer, nullable=False) # ex: 2026
    version = Column(String(20), default="V1") # ex: V1, V2, Finale
    statut = Column(String(50), default="EN_ELABORATION") # EN_ELABORATION, VALIDE, PUBLIE
    lignes_ppm = relationship("LignePPM", back_populates="ppm", cascade="all, delete-orphan")

class LignePPM(BaseModel):
    """
    Représente une ligne consolidée dans le document PPM.
    Elle fait le lien entre une Tâche opérationnelle et le document PPM officiel.
    """
    __tablename__ = "lignes_ppm"
    
    ppm_id = Column(ForeignKey("plans_passation_marches.id"), nullable=False)
    tache_id = Column(ForeignKey("taches.id"), nullable=False)
    
    # On peut ajouter ici des champs spécifiques au PPM s'ils diffèrent de la tâche
    commentaire_prmp = Column(String(255), nullable=True)
    
    ppm = relationship("PPM", back_populates="lignes_ppm")
    tache = relationship("Tache")