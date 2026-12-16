from sqlalchemy import Column, String, Text, Numeric, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from models.base import BaseModel


# 1. STRATÉGIE (Cadre de Résultats - RSE)


class ObjectifSpecifique(BaseModel):
    __tablename__ = "objectifs_specifiques"

    
    code = Column(String(10), nullable=False) # ex: '1'
    intitule = Column(Text, nullable=False)

    departement_id = Column(UUID(as_uuid=True), ForeignKey("departements.id"), nullable=False)
    note_cadrage_id = Column(UUID(as_uuid=True), ForeignKey("notes_cadrage.id"), nullable=False)
    note_cadrage = relationship("NoteDeCadrage", back_populates="objectifs_specifiques")
    departement = relationship("Departement")
    
    # Nouvelle relation vers l'Axe Prioritaire
    axes = relationship("AxePrioritaire", back_populates="objectif", cascade="all, delete-orphan")


class AxePrioritaire(BaseModel):
    """Niveau intermédiaire découvert dans le tableau Excel (ex: 1.A, 1.B)"""
    __tablename__ = "axes_prioritaires"
    
    code = Column(String(10), nullable=False) # ex: '1.A'
    intitule = Column(Text, nullable=False)
    
    objectif_id = Column(UUID(as_uuid=True), ForeignKey("objectifs_specifiques.id"), nullable=False)
    objectif = relationship("ObjectifSpecifique", back_populates="axes")
    resultats = relationship("ResultatAttendu", back_populates="axe", cascade="all, delete-orphan")

class ResultatAttendu(BaseModel):
    __tablename__ = "resultats_attendus"
    
    code = Column(String(10), nullable=False)
    intitule = Column(Text, nullable=False)
    axe_id = Column(UUID(as_uuid=True), ForeignKey("axes_prioritaires.id"), nullable=False)
    
    axe = relationship("AxePrioritaire", back_populates="resultats")
    indicateurs = relationship("Indicateur", back_populates="resultat", cascade="all, delete-orphan")
    actions = relationship("Action", back_populates="resultat", cascade="all, delete-orphan")


class Indicateur(BaseModel):
    __tablename__ = "indicateurs"

    intitule = Column(Text, nullable=False) # Ex: "Nombre total d'étudiants inscrits"
    unite_mesure = Column(String(50), nullable=True)
    base_reference = Column(String(100), nullable=True)
    valeur_cible = Column(String(100), nullable=False)
    cible_t1 = Column(String(50), default="0")
    cible_t2 = Column(String(50), default="0")
    cible_t3 = Column(String(50), default="0")
    cible_t4 = Column(String(50), default="0")
    responsable_execution = Column(String(100), nullable=True)
    
    resultat_id = Column(UUID(as_uuid=True), ForeignKey("resultats_attendus.id"), nullable=False)
    resultat = relationship("ResultatAttendu", back_populates="indicateurs")
    

class Action(BaseModel):
    __tablename__ = "actions"
    
    code = Column(String(30), nullable=False) # ex: '1.1.1'
    intitule = Column(Text, nullable=False)
    
    resultat_id = Column(UUID(as_uuid=True), ForeignKey("resultats_attendus.id"), nullable=False)
    resultat = relationship("ResultatAttendu", back_populates="actions")
    activites = relationship("Activite", back_populates="action", cascade="all, delete-orphan")

class Activite(BaseModel):
    __tablename__ = "activites"
    
    code = Column(String(40), nullable=False) # ex: '1.1.2.1'
    intitule = Column(Text, nullable=False)
    
    # Colonnes exactes du PTBA pour l'exécution
    nature_depenses = Column(String(100), nullable=True) # ex: 'DP'
    poids = Column(Numeric(5, 2), nullable=True) # Pourcentage
    mode_execution = Column(String(100), nullable=True) # ex: 'Consultation', 'Régie'
    periode_execution = Column(String(100), nullable=True) # ex: 'Janv - Juin'
    structure_responsable = Column(String(150), nullable=True) # ex: 'SCITI (DPF)'
    structures_associees = Column(String(255), nullable=True) # ex: 'PAXTER'
    
    # Clés étrangères
    action_id = Column(UUID(as_uuid=True), ForeignKey("actions.id"), nullable=False)
    departement_id = Column(UUID(as_uuid=True), ForeignKey("departements.id"), nullable=False)
    
    action = relationship("Action", back_populates="activites")
    departement = relationship("Departement") 
    taches = relationship("Tache", back_populates="activite", cascade="all, delete-orphan")


# 3. CHIFFRAGE FINANCIER (L'unité atomique)

class Tache(BaseModel):
    """
    La tâche n'apparaît pas forcément dans la vue globale du PTBA, 
    mais c'est elle qui porte la ventilation financière (AE et CP).
    Les totaux de l'Activité seront la somme de ces colonnes.
    """
    __tablename__ = "taches"
    
    intitule = Column(String(255), nullable=False)
    
    # Autorisation d'engagement (AE)
    ae_budget_national = Column(Numeric(15, 2), default=0.00)
    ae_autres_sources = Column(Numeric(15, 2), default=0.00)
    
    # Crédit de Paiement (CP)
    cp_budget_national = Column(Numeric(15, 2), default=0.00)
    cp_autres_sources = Column(Numeric(15, 2), default=0.00)
    
    activite_id = Column(UUID(as_uuid=True), ForeignKey("activites.id"), nullable=False)
    rubrique_id = Column(UUID(as_uuid=True), ForeignKey("rubriques.id"), nullable=True)
    rubrique = relationship("Rubrique", back_populates="taches")
    activite = relationship("Activite", back_populates="taches")
    lignes_budgetaires = relationship("LigneBudgetaire", back_populates="tache", cascade="all, delete-orphan")

