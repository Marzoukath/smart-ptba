""" from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine
import models

app = FastAPI(title="API PTBA")

# Configuration CORS pour autoriser le Frontend à communiquer avec le Backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # L'adresse exacte de ton React
    allow_credentials=True,
    allow_methods=["*"],  # Autorise toutes les méthodes (GET, POST, PUT, DELETE)
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Connexion réussie : le Backend FastAPI communique avec le Frontend React !"} """


from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api.router import api_router

app = FastAPI(
    title="SMART PTBA API",
    description="API pour la gestion du Plan de Travail et Budget Annuel (SCITI)",
    version="1.0.0"
)

# Configuration CORS pour autoriser ton frontend React à discuter avec ton backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # À changer par l'URL de ton frontend en production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# On connecte toutes nos routes (v1) à l'application principale
app.include_router(api_router, prefix="/api")

@app.get("/")
def root():
    return {"message": "Bienvenue sur l'API SMART PTBA. Allez sur /docs pour voir la documentation."}

