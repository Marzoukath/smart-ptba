from sqlalchemy import Column, String, Text, Numeric, Integer, Date
from sqlalchemy.orm import validates, relationship # <-- AJOUTE CET IMPORT
from models.base import BaseModel
import datetime # <-- AJOUTE CET IMPORT POUR LA DATE DU JOUR


class NoteDeCadrage(BaseModel):
    __tablename__ = "notes_cadrage"
    
    exercice = Column(Integer, unique=True, index=True, nullable=False) # ex: 2026
    enveloppe_estimative = Column(Numeric(15, 2), nullable=False)
    date_limite = Column(Date, nullable=False)
    orientations = Column(Text, nullable=True)
    
    objectif_global = Column(Text, nullable=True) 
    
    pdf_officiel_url = Column(String(255), nullable=True) 
    
    statut = Column(String(30), default="BROUILLON") 
    objectifs_specifiques = relationship("ObjectifSpecifique", back_populates="note_cadrage")



    @validates('date_limite')
    def validate_date_limite(self, key, value):
        if value:
            # Si la valeur reçue est une string (via API), on la convertit en objet date
            if isinstance(value, str):
                value = datetime.datetime.strptime(value, "%Y-%m-%d").date()
                
            # Règle de validation (Ici : doit être aujourd'hui ou dans le futur)
            if value < datetime.date.today():
                raise ValueError("La date limite ne peut pas être antérieure à la date d'aujourd'hui.")
                
        return value