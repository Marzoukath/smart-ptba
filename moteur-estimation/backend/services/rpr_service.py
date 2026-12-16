"""
Service de recherche dans le Répertoire des Prix de Référence
Amélioration du code/recherche_semantique1.py
"""
from sqlalchemy.orm import Session
from sqlalchemy import text, func
from sentence_transformers import SentenceTransformer
from typing import List, Optional
import os

from backend.models import RepertoirePrix
from backend.config import settings


class RPRService:
    """Service de recherche RPR avec cache du modèle"""
    
    _model_cache: Optional[SentenceTransformer] = None
    
    def __init__(self, db: Session):
        self.db = db
        if RPRService._model_cache is None:
            print(f"🔄 Chargement du modèle {settings.EMBEDDING_MODEL}...")
            RPRService._model_cache = SentenceTransformer(settings.EMBEDDING_MODEL)
            print("✅ Modèle chargé")
    
    @property
    def model(self) -> SentenceTransformer:
        return RPRService._model_cache
    
    def rechercher(
        self, 
        query: str, 
        top_k: int = 10, 
        mode: str = "semantique"
    ) -> List[dict]:
        """
        Recherche dans le RPR
        
        Args:
            query: Texte de recherche
            top_k: Nombre de résultats
            mode: "semantique" ou "lexical"
        """
        if mode == "semantique":
            return self._recherche_semantique(query, top_k)
        else:
            return self._recherche_lexicale(query, top_k)
    
    def _recherche_semantique(self, query: str, top_k: int) -> List[dict]:
        """Recherche vectorielle par similarité cosinus"""
        # Préfixe obligatoire pour E5
        query_text = f"query: {query}"
        query_embedding = self.model.encode(query_text).tolist()
        
        # Requête pgvector
        sql = text("""
            SELECT
                id, code, designation, famille, specifications,
                unite_mesure, prix_bi, prix_bs,
                1 - (embedding <=> :embedding::vector) AS similarite
            FROM repertoire_prix
            WHERE embedding IS NOT NULL
            ORDER BY embedding <=> :embedding::vector
            LIMIT :top_k
        """)
        
        result = self.db.execute(
            sql, 
            {"embedding": query_embedding, "top_k": top_k}
        )
        
        articles = []
        for row in result:
            articles.append({
                "id": row[0],
                "code": row[1],
                "designation": row[2],
                "famille": row[3],
                "specifications": row[4],
                "unite": row[5],
                "prix_bi": float(row[6]) if row[6] else None,
                "prix_bs": float(row[7]) if row[7] else None,
                "score_similarite": round(row[8], 3) if row[8] else None,
            })
        
        return articles
    
    def _recherche_lexicale(self, query: str, top_k: int) -> List[dict]:
        """Recherche par mots-clés exacts"""
        pattern = f"%{query}%"
        
        articles = self.db.query(RepertoirePrix).filter(
            (RepertoirePrix.designation.ilike(pattern)) |
            (RepertoirePrix.famille.ilike(pattern)) |
            (RepertoirePrix.specifications.ilike(pattern))
        ).limit(top_k).all()
        
        return [
            {
                "id": a.id,
                "code": a.code,
                "designation": a.designation,
                "famille": a.famille,
                "specifications": a.specifications,
                "unite": a.unite_mesure,
                "prix_bi": float(a.prix_bi) if a.prix_bi else None,
                "prix_bs": float(a.prix_bs) if a.prix_bs else None,
                "score_similarite": None,
            }
            for a in articles
        ]
    
    def get_by_code(self, code: str) -> Optional[dict]:
        """Récupérer un article par code"""
        article = self.db.query(RepertoirePrix).filter(
            RepertoirePrix.code == code
        ).first()
        
        if not article:
            return None
        
        return {
            "id": article.id,
            "code": article.code,
            "designation": article.designation,
            "famille": article.famille,
            "specifications": article.specifications,
            "unite": article.unite_mesure,
            "prix_bi": float(article.prix_bi) if article.prix_bi else None,
            "prix_bs": float(article.prix_bs) if article.prix_bs else None,
        }
    
    def get_familles(self) -> List[str]:
        """Liste des familles d'articles"""
        result = self.db.query(
            RepertoirePrix.famille
        ).distinct().filter(
            RepertoirePrix.famille.isnot(None)
        ).all()
        
        return [r[0] for r in result if r[0]]
    
    def get_stats(self) -> dict:
        """Statistiques du RPR"""
        total = self.db.query(func.count(RepertoirePrix.id)).scalar()
        avec_embedding = self.db.query(func.count(RepertoirePrix.id)).filter(
            RepertoirePrix.embedding.isnot(None)
        ).scalar()
        
        return {
            "total_articles": total,
            "articles_vectorises": avec_embedding,
            "taux_vectorisation": round(avec_embedding / total * 100, 2) if total > 0 else 0,
            "familles": len(self.get_familles())
        }
