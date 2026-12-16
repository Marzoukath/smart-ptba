from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional
from uuid import UUID
from datetime import date
import os
import tempfile

from core.database import get_db
from models.referentiel.prix import RepertoirePrix
from pydantic import BaseModel

router = APIRouter(tags=["Répertoire des Prix"])


# Schémas Pydantic
class RepertoirePrixResponse(BaseModel):
    id: UUID
    code: str
    designation: str
    unite_mesure: str
    prix_bi: float
    prix_bs: float
    categorie: Optional[str]
    date_mise_a_jour: date
    famille: Optional[str]
    description: Optional[str]
    specifications: Optional[str]
    
    class Config:
        from_attributes = True


class UploadResponse(BaseModel):
    message: str
    articles_count: int


@router.get("/repertoire-prix", response_model=List[RepertoirePrixResponse])
def get_repertoire_prix(
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    categorie: Optional[str] = None,
    famille: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Récupère la liste des articles du répertoire des prix avec filtrage."""
    query = db.query(RepertoirePrix)
    
    # Filtrage par recherche
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            or_(
                RepertoirePrix.code.ilike(search_term),
                RepertoirePrix.designation.ilike(search_term),
                RepertoirePrix.famille.ilike(search_term),
                RepertoirePrix.specifications.ilike(search_term)
            )
        )
    
    # Filtrage par catégorie
    if categorie:
        query = query.filter(RepertoirePrix.categorie == categorie)
    
    # Filtrage par famille
    if famille:
        query = query.filter(RepertoirePrix.famille == famille)
    
    # Tri par code
    query = query.order_by(RepertoirePrix.code)
    
    return query.offset(skip).limit(limit).all()


@router.get("/repertoire-prix/categories", response_model=List[str])
def get_categories(db: Session = Depends(get_db)):
    """Récupère la liste des catégories disponibles."""
    categories = db.query(RepertoirePrix.categorie)\
        .filter(RepertoirePrix.categorie.isnot(None))\
        .filter(RepertoirePrix.categorie != '')\
        .distinct()\
        .all()
    
    return [cat[0] for cat in categories if cat[0]]


@router.get("/repertoire-prix/familles", response_model=List[str])
def get_familles(db: Session = Depends(get_db)):
    """Récupère la liste des familles disponibles."""
    familles = db.query(RepertoirePrix.famille)\
        .filter(RepertoirePrix.famille.isnot(None))\
        .filter(RepertoirePrix.famille != '')\
        .distinct()\
        .all()
    
    return [fam[0] for fam in familles if fam[0]]


@router.get("/repertoire-prix/count")
def get_count(
    search: Optional[str] = None,
    categorie: Optional[str] = None,
    famille: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Compte le nombre total d'articles (avec filtres optionnels)."""
    query = db.query(RepertoirePrix)
    
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            or_(
                RepertoirePrix.code.ilike(search_term),
                RepertoirePrix.designation.ilike(search_term),
                RepertoirePrix.famille.ilike(search_term),
                RepertoirePrix.specifications.ilike(search_term)
            )
        )
    
    if categorie:
        query = query.filter(RepertoirePrix.categorie == categorie)
    
    if famille:
        query = query.filter(RepertoirePrix.famille == famille)
    
    return {"count": query.count()}


@router.post("/repertoire-prix/upload", response_model=UploadResponse)
async def upload_pdf(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """Upload et extraction d'un PDF de répertoire des prix."""
    
    # Vérifier que c'est un PDF
    if not file.filename.endswith('.pdf'):
        raise HTTPException(
            status_code=400,
            detail="Le fichier doit être un PDF"
        )
    
    # Sauvegarder temporairement le fichier
    with tempfile.NamedTemporaryFile(delete=False, suffix='.pdf') as tmp_file:
        content = await file.read()
        tmp_file.write(content)
        tmp_path = tmp_file.name
    
    try:
        # Importer le module d'extraction
        from services.pdf_extractor import extract_all_articles
        
        # Extraire les articles
        articles = extract_all_articles(tmp_path)
        
        if not articles:
            raise HTTPException(
                status_code=400,
                detail="Aucun article trouvé dans le PDF"
            )
        
        # Insérer/mettre à jour les articles dans la base de données
        for art in articles:
            # Vérifier si l'article existe déjà
            existing = db.query(RepertoirePrix).filter(
                RepertoirePrix.code == art['code']
            ).first()
            
            if existing:
                # Mise à jour
                existing.designation = art['designation']
                existing.unite_mesure = art['unite_mesure']
                existing.prix_bi = art['prix_bi']
                existing.prix_bs = art['prix_bs']
                existing.categorie = art['categorie'] or None
                existing.famille = art['famille'] or None
                existing.description = art['description'] or None
                existing.specifications = art['specifications'] or None
                existing.date_mise_a_jour = date.today()
            else:
                # Insertion
                new_article = RepertoirePrix(
                    code=art['code'],
                    designation=art['designation'],
                    unite_mesure=art['unite_mesure'],
                    prix_bi=art['prix_bi'],
                    prix_bs=art['prix_bs'],
                    categorie=art['categorie'] or None,
                    famille=art['famille'] or None,
                    description=art['description'] or None,
                    specifications=art['specifications'] or None,
                    date_mise_a_jour=date.today()
                )
                db.add(new_article)
        
        db.commit()
        
        return UploadResponse(
            message=f"PDF traité avec succès",
            articles_count=len(articles)
        )
    
    except ImportError:
        raise HTTPException(
            status_code=500,
            detail="Le module pdfplumber n'est pas installé sur le serveur"
        )
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Erreur lors du traitement du PDF : {str(e)}"
        )
    finally:
        # Supprimer le fichier temporaire
        if os.path.exists(tmp_path):
            os.unlink(tmp_path)


@router.delete("/repertoire-prix/{id}", status_code=204)
def delete_article(id: UUID, db: Session = Depends(get_db)):
    """Supprime un article du répertoire."""
    article = db.query(RepertoirePrix).filter(RepertoirePrix.id == id).first()
    
    if not article:
        raise HTTPException(status_code=404, detail="Article non trouvé")
    
    # Vérifier qu'aucune ligne budgétaire n'utilise cet article
    if article.lignes_budgetaires:
        raise HTTPException(
            status_code=409,
            detail=f"Impossible de supprimer cet article : {len(article.lignes_budgetaires)} ligne(s) budgétaire(s) l'utilisent"
        )
    
    db.delete(article)
    db.commit()
