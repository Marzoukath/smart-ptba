from pydantic import BaseModel, ConfigDict
from typing import List, Optional
from uuid import UUID


class IndicateurBase(BaseModel):
    intitule: str
    unite_mesure: Optional[str] = None
    base_reference: Optional[str] = None
    valeur_cible: str
    cible_t1: Optional[str] = "0"
    cible_t2: Optional[str] = "0"
    cible_t3: Optional[str] = "0"
    cible_t4: Optional[str] = "0"
    responsable_execution: Optional[str] = None

class IndicateurCreate(IndicateurBase):
    pass 

class IndicateurResponse(IndicateurBase):
    id: UUID
    resultat_id: UUID
    model_config = ConfigDict(from_attributes=True)

class ResultatAttenduBase(BaseModel):
    code: str
    intitule: str

class ResultatAttenduCreate(ResultatAttenduBase):
    indicateurs: List[IndicateurCreate] = []

class ResultatAttenduResponse(ResultatAttenduBase):
    id: UUID
    axe_id: UUID
    indicateurs: List[IndicateurResponse] = []
    model_config = ConfigDict(from_attributes=True)


# ----------------------------------------------------
# 2. AXES PRIORITAIRES (Niveau intermédiaire)
# ----------------------------------------------------
class AxePrioritaireBase(BaseModel):
    code: str
    intitule: str

class AxePrioritaireCreate(AxePrioritaireBase):
    # Un axe contient une liste de résultats à créer
    resultats: List[ResultatAttenduCreate] = []

class AxePrioritaireResponse(AxePrioritaireBase):
    id: UUID
    objectif_id: UUID
    resultats: List[ResultatAttenduResponse] = []
    model_config = ConfigDict(from_attributes=True)


# ----------------------------------------------------
# 3. OBJECTIFS SPÉCIFIQUES (Niveau Supérieur)
# ----------------------------------------------------
class ObjectifSpecifiqueBase(BaseModel):
    code: str
    intitule: str
    departement_id: UUID
    note_cadrage_id: UUID


class ObjectifSpecifiqueCreate(ObjectifSpecifiqueBase):
    # Un objectif contient une liste d'axes à créer
    axes: List[AxePrioritaireCreate] = []

class ObjectifSpecifiqueResponse(ObjectifSpecifiqueBase):
    id: UUID
    axes: List[AxePrioritaireResponse] = []
    model_config = ConfigDict(from_attributes=True)    