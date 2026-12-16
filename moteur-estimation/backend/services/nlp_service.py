"""
Service NLP pour extraction de paramètres et classification
Utilise GROQ API (LLM)
"""
import os
import re
from typing import Dict, Any, List
from groq import Groq

from backend.config import settings


class NLPService:
    """Service NLP avec GROQ API"""
    
    def __init__(self):
        self.client = None
        if settings.GROQ_API_KEY:
            try:
                self.client = Groq(api_key=settings.GROQ_API_KEY)
            except Exception as e:
                print(f"⚠️ GROQ API non disponible: {e}")
    
    def extraire_parametres(
        self, 
        description: str, 
        parametres_requis: List[str]
    ) -> Dict[str, Any]:
        """
        Extrait les paramètres d'une description via LLM
        
        Exemple:
        "Formation de 30 jours pour 2 personnes avec 3 experts"
        → {nombre_jours: 30, nombre_participants: 2, nombre_experts: 3}
        """
        if not self.client:
            # Fallback: extraction par regex simple
            return self._extraction_regex(description, parametres_requis)
        
        # Prompt pour extraction
        prompt = f"""Tu es un assistant d'extraction de paramètres budgétaires.

Description de l'activité: "{description}"

Paramètres à extraire: {', '.join(parametres_requis)}

Extrait les valeurs numériques et textuelles correspondant à ces paramètres.
Réponds UNIQUEMENT en JSON valide, format:
{{
  "parametres": {{"nom_parametre": valeur, ...}},
  "confiance": 0.0-1.0,
  "suggestions": ["suggestion1", ...]
}}

Si un paramètre n'est pas trouvé, ne l'inclus pas dans "parametres".
"""
        
        try:
            response = self.client.chat.completions.create(
                model=settings.LLM_MODEL,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.1,
                max_tokens=500
            )
            
            content = response.choices[0].message.content.strip()
            
            # Parser le JSON
            import json
            # Extraire le JSON si entouré de ```
            if "```json" in content:
                content = content.split("```json")[1].split("```")[0].strip()
            elif "```" in content:
                content = content.split("```")[1].split("```")[0].strip()
            
            result = json.loads(content)
            return result
            
        except Exception as e:
            print(f"⚠️ Erreur extraction LLM: {e}")
            return self._extraction_regex(description, parametres_requis)
    
    def _extraction_regex(
        self, 
        description: str, 
        parametres_requis: List[str]
    ) -> Dict[str, Any]:
        """Extraction par regex (fallback)"""
        parametres = {}
        
        # Patterns communs
        patterns = {
            "nombre_participants": r'(\d+)\s*(?:participants?|personnes?|apprenants?)',
            "nombre_jours": r'(\d+)\s*(?:jours?|journées?)',
            "nombre_experts": r'(\d+)\s*(?:experts?|encadrants?|consultants?)',
            "nombre_experts_encadrants": r'(\d+)\s*(?:experts?|encadrants?)',
            "duree_mission_jours": r'(?:mission|durée).*?(\d+)\s*jours?',
            "nombre_missions": r'(\d+)\s*missions?',
        }
        
        desc_lower = description.lower()
        
        for param in parametres_requis:
            if param in patterns:
                match = re.search(patterns[param], desc_lower)
                if match:
                    parametres[param] = int(match.group(1))
        
        return {
            "parametres": parametres,
            "confiance": 0.6 if parametres else 0.0,
            "suggestions": []
        }
    
    def classifier_avec_llm(self, description: str) -> str:
        """
        Classifie une activité via LLM
        
        Retourne la famille détectée
        """
        if not self.client:
            raise Exception("GROQ API non disponible")
        
        familles = [
            "Formation / Atelier",
            "Prestation intellectuelle",
            "Recrutement / Stagiaires",
            "Acquisition équipements",
            "Fonctionnement récurrent",
            "Mission / Déplacement"
        ]
        
        prompt = f"""Tu es un expert en classification d'activités budgétaires.

Description: "{description}"

Familles possibles:
1. Formation / Atelier - Sessions de formation, ateliers, summer schools
2. Prestation intellectuelle - Consultants, études, stratégies
3. Recrutement / Stagiaires - Recrutement personnel, vacataires, stagiaires
4. Acquisition équipements - Achat matériel, logiciels, véhicules
5. Fonctionnement récurrent - Loyers, charges, maintenance, salaires
6. Mission / Déplacement - Voyages, perdiems, billets d'avion

Réponds UNIQUEMENT avec le nom exact de la famille (ex: "Formation / Atelier").
"""
        
        try:
            response = self.client.chat.completions.create(
                model=settings.LLM_MODEL,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.1,
                max_tokens=50
            )
            
            famille = response.choices[0].message.content.strip()
            
            # Valider que c'est une famille connue
            if famille in familles:
                return famille
            
            # Chercher une correspondance partielle
            for f in familles:
                if f.lower() in famille.lower():
                    return f
            
            # Fallback
            return "Fonctionnement récurrent"
            
        except Exception as e:
            raise Exception(f"Classification LLM échouée: {e}")
