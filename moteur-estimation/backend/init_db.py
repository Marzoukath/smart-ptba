"""
Script d'initialisation de la base de données
"""
import sys
import os
from pathlib import Path
from sqlalchemy import text

# Ajouter le répertoire parent au path
sys.path.insert(0, str(Path(__file__).parent.parent))

from backend.database import engine, Base, SessionLocal
from backend.models import Activite, HistoriqueEstimation, ComposantApprentissage, RepertoirePrix
from backend.seeders import run_seeders


def create_tables():
    """Crée toutes les tables"""
    print("📊 Création des tables...")
    Base.metadata.create_all(bind=engine)
    print("✅ Tables créées")


def enable_pgvector():
    """Active l'extension pgvector si nécessaire"""
    print("🔌 Activation de l'extension pgvector...")
    db = SessionLocal()
    try:
        db.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        db.commit()
        print("✅ Extension pgvector activée")
    except Exception as e:
        print(f"⚠️  Erreur pgvector: {e}")
        print("   (Normal si l'extension est déjà activée)")
        db.rollback()
    finally:
        db.close()


def check_repertoire_prix():
    """Vérifie si la table repertoire_prix contient des données"""
    db = SessionLocal()
    try:
        count = db.query(RepertoirePrix).count()
        print(f"📋 Répertoire des Prix: {count} articles")
        
        if count == 0:
            print("⚠️  Aucun article RPR trouvé!")
            print("   Exécutez: python code/pdf_scrap.py")
            print("   Puis: python code/vector_create.py")
        else:
            # Vérifier vectorisation
            vectorises = db.execute(
                text("SELECT COUNT(*) FROM repertoire_prix WHERE embedding IS NOT NULL")
            ).scalar()
            print(f"   Articles vectorisés: {vectorises}/{count}")
            
            if vectorises < count:
                print("   ⚠️  Vectorisation incomplète. Exécutez: python code/vector_create.py")
    finally:
        db.close()


def init_database():
    """Initialise complètement la base de données"""
    print("\n" + "="*60)
    print("  INITIALISATION BASE DE DONNÉES - PTBA 2026")
    print("="*60 + "\n")
    
    # 1. Activer pgvector
    enable_pgvector()
    
    # 2. Créer les tables
    create_tables()
    
    # 3. Vérifier RPR
    check_repertoire_prix()
    
    # 4. Seeders
    print("\n🌱 Exécution des seeders...")
    run_seeders()
    
    print("\n" + "="*60)
    print("  ✅ INITIALISATION TERMINÉE")
    print("="*60)
    print("\n📝 Prochaines étapes:")
    print("   1. Vérifier que le RPR est chargé (python code/pdf_scrap.py)")
    print("   2. Vectoriser le RPR (python code/vector_create.py)")
    print("   3. Lancer l'API (python backend/main.py)")
    print("   4. Accéder à http://localhost:8000\n")


if __name__ == "__main__":
    init_database()
