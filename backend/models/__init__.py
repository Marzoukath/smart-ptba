# 1. Base
from models.base import Base, BaseModel

# 2. Auth (pas de dépendances externes sauf Departement)
from models.auth.permission import Permission
from models.auth.role import Role, role_permissions
from models.auth.user import User

# 3. Organisation
from models.organisation.department import Departement

# 4. Campagne
from models.campagne.note_cadrage import NoteDeCadrage

# 5. Référentiel (Rubrique et RepertoirePrix)
from models.referentiel.prix import Rubrique, RepertoirePrix

# 6. Planification (dépend de Departement et Rubrique)
from models.planification.ptba_models import (
    ObjectifSpecifique, 
    AxePrioritaire,
    ResultatAttendu, 
    Action, 
    Activite, 
    Tache
)

# 7. Budget (dépend de Tache et RepertoirePrix)
from models.budget.ligne_budgetaire import LigneBudgetaire

# 8. PPM (dépend de Tache)
from models.ppm.ppm import PPM, LignePPM

# 9. Audit (dépend de User)
from models.audit.piste_audit import PisteAudit
