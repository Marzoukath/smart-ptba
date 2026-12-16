@echo off
echo 🚀 Démarrage de l'application PTBA 2026
echo ========================================

REM Vérifier que Python est installé
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python n'est pas installé
    pause
    exit /b 1
)

REM Créer l'environnement virtuel si nécessaire
if not exist "venv" (
    echo 📦 Création de l'environnement virtuel...
    python -m venv venv
)

REM Activer l'environnement virtuel
echo 📦 Activation de l'environnement virtuel...
call venv\Scripts\activate.bat

REM Installer les dépendances
echo 📦 Installation des dépendances...
pip install -r requirements.txt --quiet

REM Initialiser la base de données
echo 📊 Initialisation de la base de données...
python backend\init_db.py

echo.
echo ✅ Prêt à démarrer!
echo.
echo 🌐 Lancement du serveur sur http://localhost:8000
echo 📚 Documentation API: http://localhost:8000/docs
echo.
echo Appuyez sur Ctrl+C pour arrêter
echo.

REM Lancer le serveur
python backend\main.py

pause
