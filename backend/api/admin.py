from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID

from core.database import get_db
from schemas.organisation.department import DepartementCreate, DepartementUpdate, DepartementResponse
from repositories.department_repository import departement_repo
from schemas.auth.role import RoleCreate, RoleUpdate, RoleResponse
from schemas.auth.user import UserCreate, UserUpdate, UserResponse
from repositories.auth_repository import role_repo, user_repo

# On crée un "sous-routeur" dédié à l'administration
# router = APIRouter(prefix="/departements", tags=["Administration - Départements"])
router = APIRouter(tags=["Administration"])

@router.post("/departements", response_model=DepartementResponse, status_code=status.HTTP_201_CREATED)
def create_departement(departement: DepartementCreate, db: Session = Depends(get_db)):
    # On vérifie si un département avec ce code existe déjà
    db_dept = departement_repo.get_by_code(db, code=departement.code)
    if db_dept:
        raise HTTPException(status_code=400, detail="Un département avec ce code existe déjà.")
    
    # Si tout est ok, on demande au repository de le créer
    return departement_repo.create(db, obj_in=departement)

@router.get("/departements", response_model=List[DepartementResponse])
def read_departements(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return departement_repo.get_all(db, skip=skip, limit=limit)

@router.get("/departements/{id}", response_model=DepartementResponse)
def read_departement(id: UUID, db: Session = Depends(get_db)):
    db_dept = departement_repo.get(db, id=id)
    if db_dept is None:
        raise HTTPException(status_code=404, detail="Département non trouvé")
    return db_dept

@router.put("/departements/{id}", response_model=DepartementResponse)
def update_departement(id: UUID, departement: DepartementUpdate, db: Session = Depends(get_db)):
    db_dept = departement_repo.get(db, id=id)
    if db_dept is None:
        raise HTTPException(status_code=404, detail="Département non trouvé")
    
    # Si on essaie de désactiver le département, vérifier qu'il n'a pas d'utilisateurs actifs
    if departement.is_active is False:
        users_count = db.query(user_repo.model).filter(
            user_repo.model.departement_id == id,
            user_repo.model.is_active == True
        ).count()
        
        if users_count > 0:
            raise HTTPException(
                status_code=409, 
                detail=f"Impossible de désactiver ce département : {users_count} utilisateur(s) actif(s) y sont assigné(s)"
            )
    
    return departement_repo.update(db, db_obj=db_dept, obj_in=departement)

@router.delete("/departements/{id}", status_code=204)
def delete_departement(id: UUID, db: Session = Depends(get_db)):
    db_dept = departement_repo.get(db, id=id)
    if db_dept is None:
        raise HTTPException(status_code=404, detail="Département non trouvé")
    
    # Vérifier qu'aucun utilisateur n'est assigné à ce département
    users_count = db.query(user_repo.model).filter(
        user_repo.model.departement_id == id
    ).count()
    
    if users_count > 0:
        raise HTTPException(
            status_code=409, 
            detail=f"Impossible de supprimer ce département : {users_count} utilisateur(s) y sont assigné(s)"
        )
    
    departement_repo.delete(db, id=id)

# ==========================================
# ROUTES : RÔLES
# ==========================================

@router.post("/roles", response_model=RoleResponse, status_code=status.HTTP_201_CREATED)
def create_role(role: RoleCreate, db: Session = Depends(get_db)):
    db_role = role_repo.get_by_code(db, code=role.code)
    if db_role:
        raise HTTPException(status_code=400, detail="Un rôle avec ce code existe déjà.")
    return role_repo.create(db, obj_in=role)

@router.get("/roles", response_model=List[RoleResponse])
def read_roles(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return role_repo.get_all(db, skip=skip, limit=limit)

@router.put("/roles/{id}", response_model=RoleResponse)
def update_role(id: UUID, role: RoleUpdate, db: Session = Depends(get_db)):
    db_role = role_repo.get(db, id=id)
    if db_role is None:
        raise HTTPException(status_code=404, detail="Rôle non trouvé")
    
    # Si on essaie de désactiver le rôle, vérifier qu'il n'a pas d'utilisateurs actifs
    if role.is_active is False:
        users_count = db.query(user_repo.model).filter(
            user_repo.model.role_id == id,
            user_repo.model.is_active == True
        ).count()
        
        if users_count > 0:
            raise HTTPException(
                status_code=409, 
                detail=f"Impossible de désactiver ce rôle : {users_count} utilisateur(s) actif(s) y sont assigné(s)"
            )
    
    return role_repo.update(db, db_obj=db_role, obj_in=role)

@router.delete("/roles/{id}", status_code=204)
def delete_role(id: UUID, db: Session = Depends(get_db)):
    db_role = role_repo.get(db, id=id)
    if db_role is None:
        raise HTTPException(status_code=404, detail="Rôle non trouvé")
    
    # Vérifier qu'aucun utilisateur n'a ce rôle
    users_count = db.query(user_repo.model).filter(
        user_repo.model.role_id == id
    ).count()
    
    if users_count > 0:
        raise HTTPException(
            status_code=409, 
            detail=f"Impossible de supprimer ce rôle : {users_count} utilisateur(s) y sont assigné(s)"
        )
    
    role_repo.delete(db, id=id)

# ==========================================
# ROUTES : UTILISATEURS

@router.post("/utilisateurs", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(user: UserCreate, db: Session = Depends(get_db)):
    db_user = user_repo.get_by_email(db, email=user.email)
    if db_user:
        raise HTTPException(status_code=400, detail="Cet email est déjà utilisé.")
    return user_repo.create(db, obj_in=user)

@router.get("/utilisateurs", response_model=List[UserResponse])
def read_users(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return user_repo.get_all(db, skip=skip, limit=limit)
@router.put("/utilisateurs/{id}", response_model=UserResponse)
def update_user(id: UUID, user: UserUpdate, db: Session = Depends(get_db)):
    db_user = user_repo.get(db, id=id)
    if db_user is None:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    return user_repo.update(db, db_obj=db_user, obj_in=user)

@router.delete("/utilisateurs/{id}", status_code=204)

def delete_user(id: UUID, db: Session = Depends(get_db)):
    db_user = user_repo.get(db, id=id)
    if db_user is None:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    user_repo.delete(db, id=id)


