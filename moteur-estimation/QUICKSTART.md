# ⚡ Guide de démarrage rapide - PTBA 2026

## 🎯 En 5 minutes

### 1. Prérequis

Vérifiez que vous avez :
- ✅ Python 3.9+ installé
- ✅ PostgreSQL 14+ avec pgvector
- ✅ Git (pour cloner le projet)

```bash
# Vérifier Python
python --version  # ou python3 --version

# Vérifier PostgreSQL
psql --version
```

### 2. Installation

```bash
# Cloner le projet (si pas déjà fait)
git clone <votre-repo>
cd Estimation_Budget

# Installer les dépendances
pip install -r requirements.txt
```

### 3. Configuration base de données

```bash
# Se connecter à PostgreSQL
psql -U postgres

# Créer la base de données
CREATE DATABASE budget_ptba;
CREATE EXTENSION vector;
\q
```

### 4. Configuration

```bash
# Copier le fichier d'exemple
cp .env.example .env

# Éditer avec vos paramètres
# Modifier DB_PASSWORD avec votre mot de passe PostgreSQL
```

### 5. Initialisation

```bash
# Charger le Répertoire des Prix (si pas déjà fait)
python code/pdf_scrap.py

# Vectoriser les données
python code/vector_create.py

# Créer les tables et charger les données exemple
python backend/init_db.py
```

### 6. Lancer l'application

```bash
# Démarrer le serveur
python backend/main.py

# Ou utiliser le script de démarrage
# Windows:
start.bat

# Linux/Mac:
chmod +x start.sh
./start.sh
```

### 7. Accéder à l'application

Ouvrir dans votre navigateur :
- **Interface web** : http://localhost:8000
- **Documentation API** : http://localhost:8000/docs
- **Health check** : http://localhost:8000/health

## 🎨 Première utilisation

### Créer votre première estimation

1. Cliquez sur **"Nouvelle estimation"** dans le menu
2. Saisissez le nom : `Formation Python pour débutants`
3. Description : `Organiser une formation de 5 jours pour 20 participants avec 2 experts`
4. Cliquez sur **"Extraire les paramètres automatiquement"**
5. Vérifiez les paramètres détectés
6. Cliquez sur **"Générer l'estimation"**
7. Consultez le budget estimé ! 🎉

### Explorer les activités exemple

1. Retournez sur **"Activités"**
2. Vous verrez 20 activités exemple déjà créées
3. Cliquez sur une activité pour voir les détails
4. Utilisez les filtres pour rechercher par famille ou statut

### Rechercher dans le RPR

1. Allez dans **"Répertoire RPR"**
2. Recherchez : `ordinateur portable`
3. Consultez les prix de référence

## 🔧 Dépannage rapide

### Erreur : "Module not found"

```bash
# Réinstaller les dépendances
pip install -r requirements.txt --force-reinstall
```

### Erreur : "Connection refused" (PostgreSQL)

```bash
# Vérifier que PostgreSQL est démarré
# Windows:
net start postgresql-x64-14

# Linux:
sudo systemctl start postgresql
```

### Erreur : "Extension vector does not exist"

```bash
# Installer pgvector
# Ubuntu/Debian:
sudo apt install postgresql-14-pgvector

# Puis dans psql:
CREATE EXTENSION vector;
```

### Erreur : "Table does not exist"

```bash
# Réinitialiser la base de données
python backend/init_db.py
```

### Le modèle E5 ne se télécharge pas

```bash
# Vérifier la connexion internet
# Le modèle (~100MB) se télécharge au premier démarrage
# Attendre quelques minutes
```

## 📚 Prochaines étapes

1. **Lire la documentation complète** : `README_V2.md`
2. **Tester l'API** : `python test_api.py`
3. **Consulter la roadmap** : `ROADMAP.md`
4. **Déployer en production** : `DEPLOYMENT.md`

## 💡 Astuces

### Extraction NLP sans GROQ API

Si vous n'avez pas de clé GROQ API, le système utilise automatiquement l'extraction par regex (moins précise mais fonctionnelle).

Pour obtenir une clé gratuite :
1. Aller sur https://console.groq.com
2. Créer un compte
3. Générer une clé API
4. Ajouter dans `.env` : `GROQ_API_KEY=votre_cle`

### Améliorer les estimations

Plus vous soumettez d'activités avec les prix réels, plus le système apprend et améliore ses estimations futures !

### Personnaliser les templates

Modifiez `code/templates_calcul_ptba.json` pour ajouter vos propres familles d'activités ou composants.

## 🆘 Besoin d'aide ?

1. Consultez les logs : `tail -f logs/app.log`
2. Vérifiez la santé de l'API : http://localhost:8000/health
3. Testez l'API : `python test_api.py`
4. Consultez la documentation API : http://localhost:8000/docs

## ✅ Checklist de vérification

Avant de commencer à utiliser l'application :

- [ ] PostgreSQL installé et démarré
- [ ] Extension pgvector activée
- [ ] Base de données `budget_ptba` créée
- [ ] Fichier `.env` configuré
- [ ] Dépendances Python installées
- [ ] RPR chargé (`python code/pdf_scrap.py`)
- [ ] RPR vectorisé (`python code/vector_create.py`)
- [ ] Tables créées (`python backend/init_db.py`)
- [ ] Serveur démarré (`python backend/main.py`)
- [ ] Interface accessible (http://localhost:8000)

## 🎉 Félicitations !

Vous êtes prêt à utiliser le système d'estimation budgétaire PTBA 2026 !

---

**Temps estimé** : 5-10 minutes  
**Difficulté** : Débutant  
**Support** : Consultez README_V2.md pour plus de détails
