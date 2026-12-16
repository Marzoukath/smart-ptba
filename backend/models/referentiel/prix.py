from sqlalchemy import Column, String, Text, Numeric, Date
from sqlalchemy.orm import relationship
from models.base import BaseModel
from datetime import date

class Rubrique(BaseModel):
    __tablename__ = "rubriques"
    
    code = Column(String(20), unique=True, index=True, nullable=False)
    libelle = Column(String(150), nullable=False)
    # Une rubrique est liée à plusieurs tâches
    taches = relationship("Tache", back_populates="rubrique")

class RepertoirePrix(BaseModel):
    __tablename__ = "repertoire_prix"
    
    code = Column(String(20), unique=True, index=True, nullable=False)
    designation = Column(Text, nullable=False)
    unite_mesure = Column(String(50), nullable=False)
    prix_bi = Column(Numeric(12, 2), default=0, nullable=False)  # Prix Budget Initial
    prix_bs = Column(Numeric(12, 2), default=0, nullable=False)  # Prix Budget Supplémentaire
    categorie = Column(Text, nullable=True)
    date_mise_a_jour = Column(Date, default=date.today, nullable=False)
    famille = Column(Text, nullable=True)
    description = Column(Text, nullable=True)
    specifications = Column(Text, nullable=True)
    
    # Lien avec les lignes de budget réelles
    lignes_budgetaires = relationship("LigneBudgetaire", back_populates="article", cascade="all, delete-orphan")
