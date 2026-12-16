from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import traceback
from uuid import UUID
import io
from fastapi.responses import StreamingResponse

from core.database import get_db
# Ajout de l'import du modèle Indicateur
from models.planification.ptba_models import ObjectifSpecifique, AxePrioritaire, ResultatAttendu, Indicateur
from schemas.planification.cadre_resultat import ObjectifSpecifiqueCreate, ObjectifSpecifiqueResponse

# Imports pour l'export Excel
try:
    import openpyxl
    from openpyxl.styles import PatternFill, Font, Alignment, Border, Side
    EXCEL_AVAILABLE = True
except ImportError:
    EXCEL_AVAILABLE = False

# On s'assure qu'il n'y a pas de "v1" dans le préfixe
router = APIRouter(prefix="/cadre-resultats", tags=["Cadre de Résultats"])



@router.get("/objectifs", response_model=List[ObjectifSpecifiqueResponse])
def get_tous_les_objectifs(note_cadrage_id: UUID, db: Session = Depends(get_db)):
    # On filtre pour ne charger que les objectifs spécifiques liés à cette note précise
    objectifs = db.query(ObjectifSpecifique).filter(ObjectifSpecifique.note_cadrage_id == note_cadrage_id).all()
    return objectifs


# =======================================================
# CRÉATION EN CASCADE : Le "Deep Insert" à 4 Niveaux
# =======================================================
@router.post("/objectifs", response_model=ObjectifSpecifiqueResponse, status_code=status.HTTP_201_CREATED)
def create_objectif_cascade(
    obj_in: ObjectifSpecifiqueCreate,
    db: Session = Depends(get_db)
):
    try:
        # Vérifier que le code n'est pas vide
        if not obj_in.code or not obj_in.code.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Le code de l'objectif est requis"
            )
        
        # Vérifier que note_cadrage_id est fourni
        if not obj_in.note_cadrage_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="L'ID de la note de cadrage est requis"
            )
        
        # Vérifier si le code existe déjà POUR CETTE CAMPAGNE UNIQUEMENT
        existing = db.query(ObjectifSpecifique).filter(
            ObjectifSpecifique.code == obj_in.code,
            ObjectifSpecifique.note_cadrage_id == obj_in.note_cadrage_id
        ).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Un objectif avec le code '{obj_in.code}' existe déjà pour cette campagne"
            )
        
        # 1. Créer l'Objectif Spécifique
        db_objectif = ObjectifSpecifique(
            code=obj_in.code,
            intitule=obj_in.intitule,
            departement_id=obj_in.departement_id,
            note_cadrage_id=obj_in.note_cadrage_id  # AJOUT : Lien avec la campagne
        )
        db.add(db_objectif)
        db.flush() # CRITIQUE : Génère l'ID de l'objectif sans valider la transaction

        # 2. Boucler sur les Axes Prioritaires
        for axe_in in obj_in.axes:
            db_axe = AxePrioritaire(
                code=axe_in.code,
                intitule=axe_in.intitule,
                objectif_id=db_objectif.id
            )
            db.add(db_axe)
            db.flush()

            # 3. Boucler sur les Résultats Attendus
            for res_in in axe_in.resultats:
                db_resultat = ResultatAttendu(
                    code=res_in.code,
                    intitule=res_in.intitule,
                    axe_id=db_axe.id
                )
                db.add(db_resultat)
                db.flush() # CRITIQUE : Génère l'ID du résultat pour lier les indicateurs

                # 4. Boucler sur les Indicateurs (NOUVEAU NIVEAU)
                for ind_in in res_in.indicateurs:
                    db_indicateur = Indicateur(
                        intitule=ind_in.intitule,
                        unite_mesure=ind_in.unite_mesure,
                        base_reference=ind_in.base_reference,
                        valeur_cible=ind_in.valeur_cible,
                        cible_t1=ind_in.cible_t1,
                        cible_t2=ind_in.cible_t2,
                        cible_t3=ind_in.cible_t3,
                        cible_t4=ind_in.cible_t4,
                        responsable_execution=ind_in.responsable_execution,
                        resultat_id=db_resultat.id # Lien direct vers le résultat
                    )
                    db.add(db_indicateur)

        # Si la boucle entière se passe sans erreur, on valide TOUT d'un coup
        db.commit()
        db.refresh(db_objectif)
        return db_objectif

    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback() 
        print("\n=== ERREUR D'INSERTION EN CASCADE ===")
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la sauvegarde : {str(e)}"
        )


# =======================================================
# MODIFICATION EN CASCADE
# =======================================================
@router.put("/objectifs/{objectif_id}", response_model=ObjectifSpecifiqueResponse)
def update_objectif_cascade(
    objectif_id: UUID,
    obj_in: ObjectifSpecifiqueCreate,
    db: Session = Depends(get_db)
):
    try:
        # Récupérer l'objectif existant
        db_objectif = db.query(ObjectifSpecifique).filter(ObjectifSpecifique.id == objectif_id).first()
        if not db_objectif:
            raise HTTPException(status_code=404, detail="Objectif non trouvé")
        
        # Vérifier que le code n'est pas vide
        if not obj_in.code or not obj_in.code.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Le code de l'objectif est requis"
            )
        
        # Vérifier que note_cadrage_id est fourni
        if not obj_in.note_cadrage_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="L'ID de la note de cadrage est requis"
            )
        
        # Vérifier si le nouveau code existe déjà (sauf si c'est le même objectif) POUR CETTE CAMPAGNE
        if obj_in.code != db_objectif.code:
            existing = db.query(ObjectifSpecifique).filter(
                ObjectifSpecifique.code == obj_in.code,
                ObjectifSpecifique.note_cadrage_id == obj_in.note_cadrage_id,
                ObjectifSpecifique.id != objectif_id
            ).first()
            if existing:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Un objectif avec le code '{obj_in.code}' existe déjà pour cette campagne"
                )
        
        # Mettre à jour les champs du niveau 1 (Objectif)
        db_objectif.code = obj_in.code
        db_objectif.intitule = obj_in.intitule
        db_objectif.departement_id = obj_in.departement_id
        db_objectif.note_cadrage_id = obj_in.note_cadrage_id  # AJOUT : Mise à jour du lien campagne
        
        # Approche simple : on supprime tous les anciens axes (cascade vers résultats et indicateurs)
        for axe in db_objectif.axes:
            db.delete(axe)
        db.flush()
        
        # On recrée l'arborescence avec les nouvelles données
        for axe_in in obj_in.axes:
            db_axe = AxePrioritaire(
                code=axe_in.code,
                intitule=axe_in.intitule,
                objectif_id=db_objectif.id
            )
            db.add(db_axe)
            db.flush()
            
            for res_in in axe_in.resultats:
                db_resultat = ResultatAttendu(
                    code=res_in.code,
                    intitule=res_in.intitule,
                    axe_id=db_axe.id
                )
                db.add(db_resultat)
                db.flush()
                
                # Récréation des indicateurs
                for ind_in in res_in.indicateurs:
                    db_indicateur = Indicateur(
                        intitule=ind_in.intitule,
                        unite_mesure=ind_in.unite_mesure,
                        base_reference=ind_in.base_reference,
                        valeur_cible=ind_in.valeur_cible,
                        cible_t1=ind_in.cible_t1,
                        cible_t2=ind_in.cible_t2,
                        cible_t3=ind_in.cible_t3,
                        cible_t4=ind_in.cible_t4,
                        responsable_execution=ind_in.responsable_execution,
                        resultat_id=db_resultat.id
                    )
                    db.add(db_indicateur)
        
        db.commit()
        db.refresh(db_objectif)
        return db_objectif
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        print("\n=== ERREUR DE MODIFICATION EN CASCADE ===")
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la modification : {str(e)}"
        )


@router.delete("/objectifs/{objectif_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_objectif_cascade(
    objectif_id: UUID,
    db: Session = Depends(get_db)
):
    try:
        # Récupérer l'objectif
        db_objectif = db.query(ObjectifSpecifique).filter(ObjectifSpecifique.id == objectif_id).first()
        if not db_objectif:
            raise HTTPException(status_code=404, detail="Objectif non trouvé")
        
        # Vérifier les dépendances (ex: si des actions du PTBA sont déjà liées aux résultats)
        for axe in db_objectif.axes:
            for resultat in axe.resultats:
                # Assuming 'actions' relationship still exists on ResultatAttendu based on earlier models
                if hasattr(resultat, 'actions') and resultat.actions and len(resultat.actions) > 0:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail=f"Impossible de supprimer : le résultat '{resultat.code}' est lié à des actions existantes."
                    )
        
        # Supprimer l'objectif (la cascade supprimera axes, résultats et indicateurs)
        db.delete(db_objectif)
        db.commit()
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        print("\n=== ERREUR DE SUPPRESSION EN CASCADE ===")
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la suppression : {str(e)}"
        )


@router.get("/export/excel")
def export_cadre_excel(note_cadrage_id: UUID, db: Session = Depends(get_db)):
    """
    Exporte le cadre de résultats d'une campagne spécifique en Excel
    """
    if not EXCEL_AVAILABLE:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="L'export Excel n'est pas disponible. Installez openpyxl: pip install openpyxl"
        )
    
    # Filtrer par note_cadrage_id pour n'exporter que la campagne demandée
    objectifs = db.query(ObjectifSpecifique).filter(
        ObjectifSpecifique.note_cadrage_id == note_cadrage_id
    ).all()
    
    if not objectifs:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Aucun objectif trouvé pour cette campagne"
        )

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Cadre de Résultats"

    header_fill = PatternFill(start_color="CCA800", end_color="CCA800", fill_type="solid") # Couleur Moutarde
    header_font = Font(color="FFFFFF", bold=True)
    align_center_top = Alignment(horizontal="center", vertical="top", wrap_text=True)
    align_left_top = Alignment(horizontal="left", vertical="top", wrap_text=True)
    
    thin_border = Border(
        left=Side(style='thin'), right=Side(style='thin'),
        top=Side(style='thin'), bottom=Side(style='thin')
    )

    headers = [
        "OBJECTIFS", "DEPARTEMENTS", "AXES PRIORITAIRES", "PRINCIPAUX RESULTATS ATTENDUS",
        "INDICATEURS DE PERFORMANCE", "UNITE DE MESURE", "BASE DE REFERENCE", "VALEUR CIBLE",
        "T1", "T2", "T3", "T4", "RESPONSABLE"
    ]
    
    ws.append(headers)

    for col_num, cell in enumerate(ws[1], 1):
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = thin_border
        
    ws.column_dimensions['A'].width = 35
    ws.column_dimensions['B'].width = 15
    ws.column_dimensions['C'].width = 35
    ws.column_dimensions['D'].width = 35
    ws.column_dimensions['E'].width = 40
    for col in ['F', 'G', 'H', 'I', 'J', 'K', 'L', 'M']:
        ws.column_dimensions[col].width = 12

    current_row = 2

    for obj in objectifs:
        start_row_obj = current_row
        
        # Récupérer le nom du département (sécurité si non trouvé)
        dept_nom = obj.departement.code if obj.departement else "N/A"
        
        for axe in obj.axes:
            start_row_axe = current_row
            
            for res in axe.resultats:
                start_row_res = current_row
                
                for ind in res.indicateurs:
                    # Écriture de la ligne (niveau indicateur)
                    ws.cell(row=current_row, column=1, value=f"{obj.code}. {obj.intitule}")
                    ws.cell(row=current_row, column=2, value=dept_nom)
                    ws.cell(row=current_row, column=3, value=f"{axe.code}. {axe.intitule}")
                    ws.cell(row=current_row, column=4, value=f"{res.code}. {res.intitule}")
                    
                    ws.cell(row=current_row, column=5, value=ind.intitule)
                    ws.cell(row=current_row, column=6, value=ind.unite_mesure)
                    ws.cell(row=current_row, column=7, value=ind.base_reference)
                    ws.cell(row=current_row, column=8, value=ind.valeur_cible)
                    ws.cell(row=current_row, column=9, value=ind.cible_t1)
                    ws.cell(row=current_row, column=10, value=ind.cible_t2)
                    ws.cell(row=current_row, column=11, value=ind.cible_t3)
                    ws.cell(row=current_row, column=12, value=ind.cible_t4)
                    ws.cell(row=current_row, column=13, value=ind.responsable_execution)
                    
                    current_row += 1
                
                # FUSION NIVEAU RESULTAT
                if current_row - 1 > start_row_res:
                    ws.merge_cells(start_row=start_row_res, start_column=4, end_row=current_row-1, end_column=4)
                    
            # FUSION NIVEAU AXE
            if current_row - 1 > start_row_axe:
                ws.merge_cells(start_row=start_row_axe, start_column=3, end_row=current_row-1, end_column=3)
                
        # FUSION NIVEAU OBJECTIF & DEPARTEMENT
        if current_row - 1 > start_row_obj:
            ws.merge_cells(start_row=start_row_obj, start_column=1, end_row=current_row-1, end_column=1)
            ws.merge_cells(start_row=start_row_obj, start_column=2, end_row=current_row-1, end_column=2)

    for row in ws.iter_rows(min_row=2, max_row=current_row-1, min_col=1, max_col=13):
        for idx, cell in enumerate(row):
            cell.border = thin_border
            # Colonnes A, C, D, E alignées à gauche et en haut. Le reste centré.
            if idx in [0, 2, 3, 4]:
                cell.alignment = align_left_top
            else:
                cell.alignment = align_center_top

    stream = io.BytesIO()
    wb.save(stream)
    stream.seek(0)

    return StreamingResponse(
        stream, 
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=Cadre_Resultats.xlsx"}
    )
