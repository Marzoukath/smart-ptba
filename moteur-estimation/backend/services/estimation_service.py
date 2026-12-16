"""
Service d'estimation budgétaire amélioré
Amélioration du code/moteur_budget.py avec NLP
"""
from sqlalchemy.orm import Session
from typing import Dict, Any, Optional, List
import sys
import os
from pathlib import Path

# Ajouter le répertoire parent au path
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

# Import des modules existants depuis le dossier code
import code.classifier_activite as classifier_module
import code.moteur_budget as moteur_module

from backend.services.rpr_service import RPRService
from backend.services.template_service import TemplateService
from backend.services.nlp_service import NLPService
from backend.models import Activite, ComposantApprentissage


class EstimationService:
    """Service d'estimation avec amélioration NLP et apprentissage"""
    
    def __init__(self, db: Session):
        self.db = db
        self.rpr_service = RPRService(db)
        self.template_service = TemplateService()
        self.nlp_service = NLPService()
    
    def suggerer_budget(
        self,
        description: str,
        parametres: Optional[Dict[str, Any]] = None,
        top_k_rpr: int = 3
    ) -> Dict[str, Any]:
        """
        Suggère un budget avec amélioration par historique
        
        Amélioration: Utilise l'historique des activités similaires
        pour affiner les estimations
        """
        # 1. Classification améliorée
        classification = self.classifier_activite_ameliore(description)
        famille = classification["famille"]
        
        # 2. Extraction automatique des paramètres si non fournis
        if not parametres or len(parametres) == 0:
            extraction = self.extraire_parametres(description, famille)
            parametres = extraction["parametres_extraits"]
        
        # 3. Utiliser le moteur legacy (pour compatibilité)
        from code.recherche_semantique1 import RechercheurRPR
        rechercheur = RechercheurRPR()
        
        try:
            result = moteur_module.suggerer_budget(
                description_activite=description,
                parametres=parametres,
                rechercheur=rechercheur,
                top_k_rpr=top_k_rpr
            )
        finally:
            rechercheur.close()
        
        # 4. Amélioration avec historique
        result = self._ameliorer_avec_historique(result, famille)
        
        # 5. Enregistrer les composants pour apprentissage
        self._enregistrer_composants_apprentissage(result)
        
        return result
    
    def extraire_parametres(
        self,
        description: str,
        famille: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Extrait automatiquement les paramètres d'une description
        
        Amélioration NLP: Utilise GROQ API pour extraction intelligente
        """
        if not famille:
            classification = self.classifier_activite_ameliore(description)
            famille = classification["famille"]
        
        # Récupérer les paramètres requis du template
        template = self.template_service.get_template(famille)
        if not template:
            return {
                "parametres_extraits": {},
                "confiance": 0.0,
                "famille_detectee": famille,
                "suggestions": []
            }
        
        parametres_requis = template.get("parametres_requis", [])
        
        # Extraction NLP via GROQ
        parametres_extraits = self.nlp_service.extraire_parametres(
            description, 
            parametres_requis
        )
        
        return {
            "parametres_extraits": parametres_extraits["parametres"],
            "confiance": parametres_extraits["confiance"],
            "famille_detectee": famille,
            "suggestions": parametres_extraits.get("suggestions", [])
        }
    
    def classifier_activite_ameliore(self, description: str) -> Dict[str, Any]:
        """
        Classification améliorée avec NLP et historique
        
        Combine:
        - Classification par mots-clés (rapide)
        - Classification LLM (précise)
        - Historique des activités similaires
        """
        # 1. Classification par mots-clés (baseline)
        result_keywords = classifier_module.classifier_activite_detail(description)
        famille_keywords = result_keywords["famille"]
        scores_keywords = result_keywords["scores"]
        
        # 2. Classification LLM (si disponible)
        try:
            famille_llm = self.nlp_service.classifier_avec_llm(description)
            
            # Si les deux méthodes concordent → haute confiance
            if famille_llm == famille_keywords:
                return {
                    "famille": famille_keywords,
                    "confiance": 0.95,
                    "methode": "consensus",
                    "scores": scores_keywords
                }
            else:
                # Divergence → utiliser LLM (plus précis)
                return {
                    "famille": famille_llm,
                    "confiance": 0.75,
                    "methode": "llm",
                    "alternative": famille_keywords,
                    "scores": scores_keywords
                }
        except Exception as e:
            # Fallback sur mots-clés
            print(f"⚠️ Classification LLM échouée: {e}")
            return {
                "famille": famille_keywords,
                "confiance": 0.70,
                "methode": "keywords",
                "scores": scores_keywords
            }
    
    def _ameliorer_avec_historique(
        self, 
        result: Dict[str, Any], 
        famille: str
    ) -> Dict[str, Any]:
        """
        Améliore l'estimation avec l'historique des activités similaires
        """
        # Récupérer les activités similaires soumises
        activites_similaires = self.db.query(Activite).filter(
            Activite.famille == famille,
            Activite.statut == "soumis",
            Activite.prix_reel_total.isnot(None)
        ).limit(10).all()
        
        if not activites_similaires:
            return result
        
        # Calculer l'écart moyen entre estimé et réel
        ecarts = []
        for act in activites_similaires:
            if act.prix_estime_bi and act.prix_reel_total:
                ecart = (float(act.prix_reel_total) - float(act.prix_estime_bi)) / float(act.prix_estime_bi)
                ecarts.append(ecart)
        
        if ecarts:
            ecart_moyen = sum(ecarts) / len(ecarts)
            
            # Ajuster l'estimation
            bi_ajuste = result["totaux"]["budget_bi_fcfa"] * (1 + ecart_moyen)
            bs_ajuste = result["totaux"]["budget_bs_fcfa"] * (1 + ecart_moyen)
            
            result["totaux"]["budget_bi_ajuste"] = round(bi_ajuste)
            result["totaux"]["budget_bs_ajuste"] = round(bs_ajuste)
            result["totaux"]["ecart_historique"] = round(ecart_moyen * 100, 2)
            result["totaux"]["nb_activites_similaires"] = len(activites_similaires)
            result["totaux"]["note_amelioration"] = (
                f"📊 Estimation ajustée basée sur {len(activites_similaires)} activités similaires "
                f"(écart moyen historique: {ecart_moyen*100:+.1f}%)"
            )
        
        return result
    
    def _enregistrer_composants_apprentissage(self, result: Dict[str, Any]):
        """Enregistre les composants utilisés pour amélioration continue"""
        famille = result.get("famille")
        if not famille:
            return
        
        for composant in result.get("composants", []):
            nom = composant.get("nom")
            if not nom:
                continue
            
            # Vérifier si le composant existe déjà
            comp_app = self.db.query(ComposantApprentissage).filter(
                ComposantApprentissage.famille == famille,
                ComposantApprentissage.nom_composant == nom
            ).first()
            
            if comp_app:
                # Mettre à jour
                comp_app.frequence_utilisation += 1
                from datetime import datetime
                comp_app.derniere_utilisation = datetime.utcnow()
            else:
                # Créer nouveau
                comp_app = ComposantApprentissage(
                    famille=famille,
                    nom_composant=nom,
                    frequence_utilisation=1
                )
                self.db.add(comp_app)
        
        try:
            self.db.commit()
        except Exception as e:
            print(f"⚠️ Erreur enregistrement apprentissage: {e}")
            self.db.rollback()
