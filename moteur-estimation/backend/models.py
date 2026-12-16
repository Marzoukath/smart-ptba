"""
Modèles SQLAlchemy pour la base de données
"""
from sqlalchemy import Column, Integer, String, Text, DECIMAL, DateTime, ForeignKey, Enum as SQLEnum
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from datetime import datetime
import enum

from backend.database import Base


class StatutActivite(str, enum.Enum):
    """Statuts possibles d'une activité"""
    BROUILLON = "brouillon"
    EN_COURS = "en_cours"
    VALIDE = "valide"
    SOUMIS = "soumis"


class Activite(Base):
    """Table principale des activités PTBA"""
    __tablename__ = "activites"
    
    id = Column(Integer, primary_key=True, index=True)
    code_activite = Column(String(50), unique=True, index=True, nullable=True)
    nom = Column(String(500), nullable=False, index=True)
    description = Column(Text, nullable=False)
    famille = Column(String(100), nullable=False, index=True)
    
    # Données proposées par le système
    composants_proposes = Column(JSONB, nullable=True)
    parametres_proposes = Column(JSONB, nullable=True)
    
    # Données réelles saisies par l'utilisateur
    composants_reels = Column(JSONB, nullable=True)
    parametres_reels = Column(JSONB, nullable=True)
    
    # Prix
    prix_estime_bi = Column(DECIMAL(15, 2), nullable=True)
    prix_estime_bs = Column(DECIMAL(15, 2), nullable=True)
    prix_reel_total = Column(DECIMAL(15, 2), nullable=True)
    
    # Métadonnées
    provenance_prix = Column(JSONB, nullable=True)  # {composant: source}
    methode_calcul = Column(Text, nullable=True)
    commentaire = Column(Text, nullable=True)
    
    # Statut et tracking
    statut = Column(SQLEnum(StatutActivite), default=StatutActivite.BROUILLON, nullable=False)
    created_by = Column(String(100), nullable=True)
    updated_by = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    
    # Relations
    historique = relationship("HistoriqueEstimation", back_populates="activite", cascade="all, delete-orphan")


class HistoriqueEstimation(Base):
    """Historique des estimations pour tracking et amélioration"""
    __tablename__ = "historique_estimations"
    
    id = Column(Integer, primary_key=True, index=True)
    activite_id = Column(Integer, ForeignKey("activites.id", ondelete="CASCADE"), nullable=False)
    
    version = Column(Integer, default=1, nullable=False)
    snapshot_data = Column(JSONB, nullable=False)  # Snapshot complet de l'estimation
    
    # Métriques de qualité
    ecart_estimation = Column(DECIMAL(10, 4), nullable=True)  # (reel - estime) / estime
    precision_score = Column(DECIMAL(5, 4), nullable=True)    # Score de précision 0-1
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    # Relations
    activite = relationship("Activite", back_populates="historique")


class ComposantApprentissage(Base):
    """Table d'apprentissage pour amélioration continue des templates"""
    __tablename__ = "composants_apprentissage"
    
    id = Column(Integer, primary_key=True, index=True)
    famille = Column(String(100), nullable=False, index=True)
    nom_composant = Column(String(300), nullable=False, index=True)
    
    # Statistiques d'utilisation
    frequence_utilisation = Column(Integer, default=1, nullable=False)
    recherche_rpr_moyenne = Column(Text, nullable=True)
    
    # Prix moyens observés
    prix_moyen_bi = Column(DECIMAL(15, 2), nullable=True)
    prix_moyen_bs = Column(DECIMAL(15, 2), nullable=True)
    
    # Métadonnées
    derniere_utilisation = Column(DateTime, default=datetime.utcnow, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class RepertoirePrix(Base):
    """Table du Répertoire des Prix de Référence (existante)"""
    __tablename__ = "repertoire_prix"
    
    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(50), unique=True, nullable=False, index=True)
    famille = Column(String(200), nullable=True)
    designation = Column(Text, nullable=False)
    specifications = Column(Text, nullable=True)
    unite_mesure = Column(String(50), nullable=True)
    prix_bi = Column(DECIMAL(15, 2), nullable=True)
    prix_bs = Column(DECIMAL(15, 2), nullable=True)
    categorie = Column(String(200), nullable=True)
    description = Column(Text, nullable=True)
    date_mise_a_jour = Column(DateTime, default=datetime.utcnow, nullable=True)
    
    # Embedding vectoriel (pgvector)
    # embedding = Column(Vector(384), nullable=True)  # Géré par pgvector
