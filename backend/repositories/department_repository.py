from sqlalchemy.orm import Session
from repositories.base_repository import BaseRepository
from models.organisation.department import Departement
from schemas.organisation.department import DepartementCreate, DepartementUpdate

class DepartementRepository(BaseRepository[Departement, DepartementCreate, DepartementUpdate]):
    
    # On ajoute une fonction spécifique qui n'existe pas dans le BaseRepository
    def get_by_code(self, db: Session, code: str) -> Departement | None:
        return db.query(self.model).filter(
            self.model.code == code, 
            self.model.is_active == True
        ).first()

# On instancie l'objet pour l'utiliser directement dans nos routes API
departement_repo = DepartementRepository(Departement)