"""
Service de gestion des activités
"""
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional
from datetime import datetime
from decimal import Decimal

from backend.models import Activite, HistoriqueEstimation, StatutActivite
from backend.schemas import (
    ActiviteCreate, ActiviteUpdate, ActiviteResponse,
    SoumissionActivite, SoumissionResponse
)
from backend.services.estimation_service import EstimationService
from backend.services.template_service import TemplateService


class ActiviteService:
    """Service CRUD pour les activités"""
    
    def __init__(self, db: Session):
        self.db = db
        self.estimation_service = EstimationService(db)
        self.template_service = TemplateService()
    
    def create_activite(self, activite_data: ActiviteCreate) -> Activite:
        """
        Créer une nouvelle activité
        
        - Génère code_activite automatique
        - Propose composants et paramètres via template
        """
        # Générer code_activite si non fourni
        if not activite_data.code_activite:
            code = self._generer_code_activite(activite_data.famille)
            activite_data.code_activite = code
        
        # Récupérer le template pour proposer composants/paramètres
        template = self.template_service.get_template(activite_data.famille)
        
        composants_proposes = None
        parametres_proposes = activite_data.parametres_proposes or {}
        
        if template:
            # Proposer les composants du template
            composants_proposes = {
                "composants": [
                    {
                        "nom": c["nom"],
                        "obligatoire": c.get("obligatoire", False),
                        "source": c.get("source", "RPR"),
                        "notes": c.get("notes", "")
                    }
                    for c in template.get("composants", [])
                ]
            }
            
            # Proposer les paramètres requis
            if not parametres_proposes:
                parametres_proposes = {
                    param: None 
                    for param in template.get("parametres_requis", [])
                }
        
        # Créer l'activité
        activite = Activite(
            code_activite=activite_data.code_activite,
            nom=activite_data.nom,
            description=activite_data.description,
            famille=activite_data.famille,
            composants_proposes=composants_proposes,
            parametres_proposes=parametres_proposes,
            statut=StatutActivite.BROUILLON
        )
        
        self.db.add(activite)
        self.db.commit()
        self.db.refresh(activite)
        
        return activite
    
    def list_activites(
        self,
        skip: int = 0,
        limit: int = 50,
        famille: Optional[str] = None,
        statut: Optional[str] = None,
        search: Optional[str] = None
    ) -> List[Activite]:
        """Liste des activités avec filtres"""
        query = self.db.query(Activite)
        
        # Filtres
        if famille:
            query = query.filter(Activite.famille == famille)
        
        if statut:
            query = query.filter(Activite.statut == statut)
        
        if search:
            search_pattern = f"%{search}%"
            query = query.filter(
                or_(
                    Activite.nom.ilike(search_pattern),
                    Activite.description.ilike(search_pattern),
                    Activite.code_activite.ilike(search_pattern)
                )
            )
        
        # Pagination et tri
        query = query.order_by(Activite.created_at.desc())
        query = query.offset(skip).limit(limit)
        
        return query.all()
    
    def get_activite(self, activite_id: int) -> Optional[Activite]:
        """Récupérer une activité par ID"""
        return self.db.query(Activite).filter(Activite.id == activite_id).first()
    
    def update_activite(
        self, 
        activite_id: int, 
        activite_update: ActiviteUpdate
    ) -> Optional[Activite]:
        """Mettre à jour une activité"""
        activite = self.get_activite(activite_id)
        if not activite:
            return None
        
        # Mettre à jour les champs fournis
        update_data = activite_update.model_dump(exclude_unset=True)
        
        for field, value in update_data.items():
            setattr(activite, field, value)
        
        activite.updated_at = datetime.utcnow()
        
        self.db.commit()
        self.db.refresh(activite)
        
        return activite
    
    def delete_activite(self, activite_id: int) -> bool:
        """Supprimer une activité"""
        activite = self.get_activite(activite_id)
        if not activite:
            return False
        
        self.db.delete(activite)
        self.db.commit()
        
        return True
    
    def soumettre_activite(
        self,
        activite_id: int,
        soumission: SoumissionActivite
    ) -> SoumissionResponse:
        """
        Soumettre une activité avec données réelles
        
        - Enregistre composants/paramètres/prix réels
        - Calcule écart d'estimation
        - Crée historique
        - Change statut à "soumis"
        """
        activite = self.get_activite(activite_id)
        if not activite:
            raise ValueError("Activité non trouvée")
        
        # Mettre à jour les données réelles
        activite.composants_reels = soumission.composants_reels
        activite.parametres_reels = soumission.parametres_reels
        activite.prix_reel_total = soumission.prix_reel_total
        activite.provenance_prix = soumission.provenance_prix
        activite.methode_calcul = soumission.methode_calcul
        activite.commentaire = soumission.commentaire
        activite.statut = StatutActivite.SOUMIS
        activite.updated_at = datetime.utcnow()
        
        # Calculer l'écart d'estimation
        ecart_estimation = None
        precision_score = None
        
        if activite.prix_estime_bi and activite.prix_reel_total:
            prix_estime = float(activite.prix_estime_bi)
            prix_reel = float(activite.prix_reel_total)
            
            if prix_estime > 0:
                ecart_estimation = (prix_reel - prix_estime) / prix_estime
                
                # Score de précision (1 = parfait, 0 = très mauvais)
                ecart_abs = abs(ecart_estimation)
                if ecart_abs <= 0.05:  # ±5%
                    precision_score = 1.0
                elif ecart_abs <= 0.10:  # ±10%
                    precision_score = 0.9
                elif ecart_abs <= 0.20:  # ±20%
                    precision_score = 0.7
                elif ecart_abs <= 0.30:  # ±30%
                    precision_score = 0.5
                else:
                    precision_score = 0.3
        
        # Créer un historique
        historique = HistoriqueEstimation(
            activite_id=activite.id,
            version=1,
            snapshot_data={
                "composants_proposes": activite.composants_proposes,
                "parametres_proposes": activite.parametres_proposes,
                "composants_reels": activite.composants_reels,
                "parametres_reels": activite.parametres_reels,
                "prix_estime_bi": float(activite.prix_estime_bi) if activite.prix_estime_bi else None,
                "prix_estime_bs": float(activite.prix_estime_bs) if activite.prix_estime_bs else None,
                "prix_reel_total": float(activite.prix_reel_total),
                "provenance_prix": activite.provenance_prix,
                "methode_calcul": activite.methode_calcul
            },
            ecart_estimation=Decimal(str(ecart_estimation)) if ecart_estimation else None,
            precision_score=Decimal(str(precision_score)) if precision_score else None
        )
        
        self.db.add(historique)
        self.db.commit()
        self.db.refresh(activite)
        
        return SoumissionResponse(
            success=True,
            activite_id=activite.id,
            message="Activité soumise avec succès",
            ecart_estimation=ecart_estimation,
            precision_score=precision_score
        )
    
    def get_historique(self, activite_id: int) -> List[dict]:
        """Récupérer l'historique des estimations"""
        historiques = self.db.query(HistoriqueEstimation).filter(
            HistoriqueEstimation.activite_id == activite_id
        ).order_by(HistoriqueEstimation.created_at.desc()).all()
        
        return [
            {
                "id": h.id,
                "version": h.version,
                "ecart_estimation": float(h.ecart_estimation) if h.ecart_estimation else None,
                "precision_score": float(h.precision_score) if h.precision_score else None,
                "created_at": h.created_at.isoformat(),
                "snapshot": h.snapshot_data
            }
            for h in historiques
        ]
    
    def dupliquer_activite(self, activite_id: int) -> Optional[Activite]:
        """Dupliquer une activité existante"""
        activite_source = self.get_activite(activite_id)
        if not activite_source:
            return None
        
        # Créer une copie
        nouvelle_activite = Activite(
            code_activite=self._generer_code_activite(activite_source.famille),
            nom=f"{activite_source.nom} (Copie)",
            description=activite_source.description,
            famille=activite_source.famille,
            composants_proposes=activite_source.composants_proposes,
            parametres_proposes=activite_source.parametres_proposes,
            statut=StatutActivite.BROUILLON
        )
        
        self.db.add(nouvelle_activite)
        self.db.commit()
        self.db.refresh(nouvelle_activite)
        
        return nouvelle_activite
    
    def _generer_code_activite(self, famille: str) -> str:
        """Génère un code activité unique"""
        # Préfixe basé sur la famille
        prefixes = {
            "Formation / Atelier": "FORM",
            "Prestation intellectuelle": "PRES",
            "Recrutement / Stagiaires": "RECR",
            "Acquisition équipements": "ACQU",
            "Fonctionnement récurrent": "FONC",
            "Mission / Déplacement": "MISS"
        }
        
        prefix = prefixes.get(famille, "ACT")
        
        # Compter les activités existantes de cette famille
        count = self.db.query(Activite).filter(
            Activite.famille == famille
        ).count()
        
        # Format: FORM-2026-001
        return f"{prefix}-2026-{count + 1:03d}"
