from sqlalchemy.orm import Session
from repositories.base_repository import BaseRepository
from models.auth.user import User
from models.auth.role import Role
from schemas.auth.user import UserCreate, UserUpdate
from models.auth.permission import Permission
from schemas.auth.role import RoleCreate, RoleUpdate
from core.security import get_password_hash


class RoleRepository(BaseRepository[Role, RoleCreate, RoleUpdate]):
    def get_by_code(self, db: Session, code: str) -> Role | None:
        return db.query(self.model).filter(self.model.code == code, self.model.is_active == True).first()

    def create(self, db: Session, obj_in: RoleCreate) -> Role:
        obj_in_data = obj_in.model_dump()
        
        permission_ids = obj_in_data.pop("permission_ids", [])
        
        db_obj = self.model(**obj_in_data)
        
        if permission_ids:
            permissions = db.query(Permission).filter(Permission.id.in_(permission_ids)).all()
            db_obj.permissions = permissions
            
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj
    
    def update(self, db: Session, db_obj: Role, obj_in: RoleUpdate) -> Role:
        update_data = obj_in.model_dump(exclude_unset=True) 
        if "permission_ids" in update_data:
            permission_ids = update_data.pop("permission_ids")
            permissions = db.query(Permission).filter(Permission.id.in_(permission_ids)).all()
            db_obj.permissions = permissions # Met à jour la table de liaison
            
        # On met à jour les autres champs normaux (code, libelle)
        for field, value in update_data.items():
            setattr(db_obj, field, value)
            
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj
    
class UserRepository(BaseRepository[User, UserCreate, UserUpdate]):
    def get_by_email(self, db: Session, email: str) -> User | None:
        return db.query(self.model).filter(self.model.email == email, self.model.is_active == True).first()


    def create(self, db: Session, obj_in: UserCreate) -> User:
        hashed_password = get_password_hash(obj_in.mot_de_passe)
        
        # On crée l'objet SQLAlchemy en remplaçant le mot de passe en clair par le hash
        db_obj = User(
            email=obj_in.email,
            nom_complet=obj_in.nom_complet,
            mot_de_passe_hash=hashed_password,
            role_id=obj_in.role_id,
            departement_id=obj_in.departement_id
        )
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj
    
    def update(self, db: Session, db_obj: User, obj_in: UserUpdate) -> User:
        update_data = obj_in.model_dump(exclude_unset=True)
        
        # Si le frontend demande à changer le mot de passe
        if "mot_de_passe" in update_data:
            plain_password = update_data.pop("mot_de_passe")
            hashed_password = get_password_hash(plain_password)
            # On assigne le hash au bon champ de la base de données
            update_data["mot_de_passe_hash"] = hashed_password
            
        # On met à jour les autres champs (email, nom, role_id, etc.)
        for field, value in update_data.items():
            setattr(db_obj, field, value)
            
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj

# Instances prêtes à l'emploi
role_repo = RoleRepository(Role)
user_repo = UserRepository(User)