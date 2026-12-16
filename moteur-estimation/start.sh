#!/bin/bash

echo "🚀 Démarrage de l'application PTBA 2026"
echo "========================================"

# Vérifier que Python est installé
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 n'est pas installé"
    exit 1
fi

# Vérifier que PostgreSQL est accessible
echo "📊 Vérification de PostgreSQL..."
if ! command -v psql &> /dev/null; then
    echo "⚠️  psql non trouvé. Assurez-vous que PostgreSQL est installé."
fi

# Installer les dépendances si nécessaire
if [ ! -d "venv" ]; then
    echo "📦 Création de l'environnement virtuel..."
    python3 -m venv venv
fi

echo "📦 Activation de l'environnement virtuel..."
source venv/bin/activate

echo "📦 Installation des dépendances..."
pip install -r requirements.txt --quiet

# Initialiser la base de données si nécessaire
echo "📊 Initialisation de la base de données..."
python backend/init_db.py

# Vérifier si le RPR est chargé
echo "📋 Vérification du Répertoire des Prix..."
# TODO: Ajouter vérification

echo ""
echo "✅ Prêt à démarrer!"
echo ""
echo "🌐 Lancement du serveur sur http://localhost:8000"
echo "📚 Documentation API: http://localhost:8000/docs"
echo ""
echo "Appuyez sur Ctrl+C pour arrêter"
echo ""

# Lancer le serveur
python backend/main.py
