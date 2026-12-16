from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List

from core.database import get_db
from models.campagne.note_cadrage import NoteDeCadrage # Ajuste le chemin selon ton projet
from models.auth.user import User
# Schémas
from schemas.planification.note_cadrage import NoteCadrageCreate, NoteCadrageResponse

# Service Mail
from core.mailer import send_notification_email

# On peut utiliser le même routeur d'administration ou en créer un dédié
router = APIRouter(tags=["Campagnes & Note de Cadrage"])

@router.get("/notes-cadrage", response_model=List[NoteCadrageResponse])
def get_notes_cadrage(
    skip: int = 0,
    limit: int = 10,
    db: Session = Depends(get_db)
):
    """Récupère la liste des notes de cadrage publiées, triées par exercice décroissant."""
    notes = db.query(NoteDeCadrage)\
        .filter(NoteDeCadrage.statut == "PUBLIE")\
        .order_by(NoteDeCadrage.exercice.desc())\
        .offset(skip)\
        .limit(limit)\
        .all()
    
    return notes

@router.post("/notes-cadrage", response_model=NoteCadrageResponse, status_code=status.HTTP_201_CREATED)
def create_note_cadrage(
    note_in: NoteCadrageCreate, 
    background_tasks: BackgroundTasks, 
    db: Session = Depends(get_db)
):
    
    existing_note = db.query(NoteDeCadrage).filter(NoteDeCadrage.exercice == note_in.exercice).first()
    if existing_note:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Une note de cadrage existe déjà pour l'exercice budgétaire {note_in.exercice}."
        )


    db_note = NoteDeCadrage(
        exercice=note_in.exercice,
        enveloppe_estimative=note_in.enveloppe_estimative,
        date_limite=note_in.date_limite,
        orientations=note_in.orientations,
        objectif_global=note_in.objectif_global,
        pdf_officiel_url=note_in.pdf_officiel_url,
        statut="PUBLIE" # Passage automatique en publié (ou BROUILLON selon ton choix)
    )
    
    try:
        db.add(db_note)
        db.commit()
        db.refresh(db_note)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Erreur lors de l'enregistrement : {str(e)}")


    # On ne prend que les utilisateurs actifs et qui ont un email
    users = db.query(User).filter(User.is_active == True).all()
    user_emails = [user.email for user in users if user.email]

    if user_emails:
        # On délègue l'envoi de mail aux Background Tasks de FastAPI
        background_tasks.add_task(
            send_notification_email, 
            recipients=user_emails, 
            exercice=db_note.exercice, 
            date_limite=db_note.date_limite.strftime("%d/%m/%Y")
        )

    return db_note


@router.get("/note-active", response_model=dict)
def get_note_cadrage_active(db: Session = Depends(get_db)):

    note = db.query(NoteDeCadrage).filter(NoteDeCadrage.statut != "CLOTUREE").order_by(NoteDeCadrage.exercice.desc()).first()
    
    if not note:
        raise HTTPException(
            status_code=404, 
            detail="Aucune campagne de planification ou note de cadrage active n'a été trouvée."
        )
        
    return {
        "id": str(note.id),
        "exercice": note.exercice,
        "objectif_global": note.objectif_global,
        "statut": note.statut
    }