from fastapi import APIRouter
from api import admin, repertoire, campagne, cadre_resultat, ptba

api_router = APIRouter()

# On inclut le routeur d'administration qu'on vient de créer
api_router.include_router(admin.router, prefix="/admin")

# On inclut le routeur du répertoire des prix
api_router.include_router(repertoire.router)

api_router.include_router(campagne.router)

api_router.include_router(cadre_resultat.router)

api_router.include_router(ptba.router)