"""
Service de gestion des templates
"""
import json
from pathlib import Path
from typing import Dict, List, Optional


class TemplateService:
    """Service pour charger et gérer les templates JSON"""
    
    def __init__(self):
        self.templates_path = Path("code/templates_calcul_ptba.json")
        self._templates_cache: Optional[Dict] = None
    
    def _load_templates(self) -> Dict:
        """Charge les templates depuis le fichier JSON"""
        if self._templates_cache is None:
            with open(self.templates_path, encoding="utf-8") as f:
                data = json.load(f)
                self._templates_cache = {
                    t["famille"]: t for t in data["templates"]
                }
        return self._templates_cache
    
    def list_templates(self) -> List[Dict]:
        """Liste tous les templates disponibles"""
        templates = self._load_templates()
        return [
            {
                "famille": famille,
                "description": template["description"],
                "nb_parametres": len(template.get("parametres_requis", [])),
                "nb_composants": len(template.get("composants", [])),
                "exemples": template.get("exemples_ptba", [])[:3]
            }
            for famille, template in templates.items()
        ]
    
    def get_template(self, famille: str) -> Optional[Dict]:
        """Récupère un template par famille"""
        templates = self._load_templates()
        return templates.get(famille)
    
    def get_familles(self) -> List[str]:
        """Liste des familles disponibles"""
        templates = self._load_templates()
        return list(templates.keys())
