import uuid
import datetime
from sqlalchemy import Column, Integer, String, Text, Boolean, ForeignKey, Date, DateTime, Numeric
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from pgvector.sqlalchemy import Vector
from database import Base

class Departement(Base):
    __tablename__ = "departements"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    code = Column(String, unique=True, index=True)
    nom = Column(String)
    
    utilisateurs = relationship("Utilisateur", back_populates="departement")
    plafonds = relationship("PlafondDepartemental", back_populates="departement")
    cadres_resultats = relationship("CadreDeResultat", back_populates="departement")

class Utilisateur(Base):
    __tablename__ = "utilisateurs"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    departement_id = Column(UUID(as_uuid=True), ForeignKey("departements.id"))
    nom = Column(String)
    email = Column(String, unique=True, index=True)
    mot_de_passe_hash = Column(String)
    role = Column(String)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    departement = relationship("Departement", back_populates="utilisateurs")
    activites_initiees = relationship("Activite", back_populates="auteur")
    pistes_audit = relationship("PisteAudit", back_populates="acteur")

class NoteDeCadrage(Base):
    __tablename__ = "notes_cadrage"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    annee = Column(Integer, unique=True)
    objectif_global = Column(Text)
    budget_global = Column(Numeric(15, 2))
    date_publication = Column(Date)

    plafonds = relationship("PlafondDepartemental", back_populates="note_cadrage")

class PlafondDepartemental(Base):
    __tablename__ = "plafonds_departementaux"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    note_cadrage_id = Column(UUID(as_uuid=True), ForeignKey("notes_cadrage.id"))
    departement_id = Column(UUID(as_uuid=True), ForeignKey("departements.id"))
    montant_plafond = Column(Numeric(15, 2))

    note_cadrage = relationship("NoteDeCadrage", back_populates="plafonds")
    departement = relationship("Departement", back_populates="plafonds")

class CadreDeResultat(Base):
    __tablename__ = "cadres_resultats"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    departement_id = Column(UUID(as_uuid=True), ForeignKey("departements.id"))
    annee = Column(Integer)
    statut = Column(String, default="BROUILLON")
    date_soumission = Column(Date, nullable=True)
    commentaire_rejet = Column(Text, nullable=True)

    departement = relationship("Departement", back_populates="cadres_resultats")
    objectifs = relationship("ObjectifSpecifique", back_populates="cadre_resultat", cascade="all, delete-orphan")

class ObjectifSpecifique(Base):
    __tablename__ = "objectifs_specifiques"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    cadre_resultat_id = Column(UUID(as_uuid=True), ForeignKey("cadres_resultats.id"))
    intitule = Column(String)
    description = Column(Text)
    ordre = Column(Integer)

    cadre_resultat = relationship("CadreDeResultat", back_populates="objectifs")
    resultats = relationship("ResultatAttendu", back_populates="objectif_specifique", cascade="all, delete-orphan")

class ResultatAttendu(Base):
    __tablename__ = "resultats_attendus"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    objectif_specifique_id = Column(UUID(as_uuid=True), ForeignKey("objectifs_specifiques.id"))
    intitule = Column(String)
    indicateur = Column(String)

    objectif_specifique = relationship("ObjectifSpecifique", back_populates="resultats")
    actions = relationship("Action", back_populates="resultat_attendu", cascade="all, delete-orphan")

class Action(Base):
    __tablename__ = "actions"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    resultat_attendu_id = Column(UUID(as_uuid=True), ForeignKey("resultats_attendus.id"))
    code = Column(String)
    intitule = Column(String)

    resultat_attendu = relationship("ResultatAttendu", back_populates="actions")
    activites = relationship("Activite", back_populates="action", cascade="all, delete-orphan")

class Activite(Base):
    __tablename__ = "activites"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    action_id = Column(UUID(as_uuid=True), ForeignKey("actions.id"))
    auteur_id = Column(UUID(as_uuid=True), ForeignKey("utilisateurs.id"))
    intitule = Column(String)
    description = Column(Text)
    est_une_acquisition = Column(Boolean, default=False)
    periode_realisation = Column(String)
    statut = Column(String, default="BROUILLON")
    
    action = relationship("Action", back_populates="activites")
    auteur = relationship("Utilisateur", back_populates="activites_initiees")
    lignes_budgetaires = relationship("LigneBudgetaire", back_populates="activite", cascade="all, delete-orphan")

class RepertoirePrix(Base):
    __tablename__ = "repertoire_prix"
    id = Column(Integer, primary_key=True, index=True)
    code = Column(String, unique=True, index=True)
    designation = Column(Text)
    unite_mesure = Column(String)
    prix_bi = Column(Numeric(12, 2))
    prix_bs = Column(Numeric(12, 2))
    categorie = Column(Text)
    famille = Column(Text)
    description = Column(Text)
    specifications = Column(Text)
    date_mise_a_jour = Column(Date)
    embedding = Column(Vector(384))

class LigneBudgetaire(Base):
    __tablename__ = "lignes_budgetaires"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    activite_id = Column(UUID(as_uuid=True), ForeignKey("activites.id"))
    article_id = Column(Integer, ForeignKey("repertoire_prix.id"))
    quantite = Column(Numeric(10, 2))
    prix_unitaire_applique = Column(Numeric(12, 2))
    montant_total = Column(Numeric(15, 2))
    source_financement = Column(String)
    reference_sygoref = Column(String)
    
    activite = relationship("Activite", back_populates="lignes_budgetaires")
    article = relationship("RepertoirePrix")

class PisteAudit(Base):
    __tablename__ = "pistes_audit"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    acteur_id = Column(UUID(as_uuid=True), ForeignKey("utilisateurs.id"))
    date_action = Column(DateTime, default=datetime.datetime.utcnow)
    action = Column(String)
    details = Column(Text)

    acteur = relationship("Utilisateur", back_populates="pistes_audit")