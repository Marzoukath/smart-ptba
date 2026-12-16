"""
FastAPI Backend - Moteur d'Estimation Budgétaire PTBA 2026
"""
import sys
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from contextlib import asynccontextmanager
import os

# Ajouter le répertoire parent au path
sys.path.insert(0, str(Path(__file__).parent.parent))

from backend.api import activites, estimation, rpr, templates
from backend.database import engine, Base
from backend.config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle events"""
    print("🚀 Démarrage de l'application...")
    print(f"📊 Base de données: {settings.DB_NAME}")
    yield
    print("👋 Arrêt de l'application...")


app = FastAPI(
    title="Moteur d'Estimation Budgétaire PTBA 2026",
    description="API d'aide à l'estimation budgétaire avec recherche sémantique RPR",
    version="2.0.0",
    lifespan=lifespan
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes API
app.include_router(activites.router, prefix="/api/activites", tags=["Activités"])
app.include_router(estimation.router, prefix="/api/estimation", tags=["Estimation"])
app.include_router(rpr.router, prefix="/api/rpr", tags=["RPR"])
app.include_router(templates.router, prefix="/api/templates", tags=["Templates"])

# Static files et frontend
if os.path.exists("frontend/static"):
    app.mount("/static", StaticFiles(directory="frontend/static"), name="static")


@app.get("/", response_class=HTMLResponse)
async def root():
    """Page d'accueil"""
    try:
        with open("frontend/index.html", "r", encoding="utf-8") as f:
            return f.read()
    except FileNotFoundError:
        return """
        <html>
            <head><title>API PTBA 2026</title></head>
            <body style="font-family: Arial; padding: 40px; text-align: center;">
                <h1>🚀 API Estimation Budgétaire PTBA 2026</h1>
                <p>Documentation interactive : <a href="/docs">/docs</a></p>
                <p>Frontend en cours de chargement...</p>
            </body>
        </html>
        """


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "version": "2.0.0",
        "database": settings.DB_NAME
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "backend.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
