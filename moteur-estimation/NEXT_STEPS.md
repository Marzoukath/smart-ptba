# 🎯 Prochaines actions - Guide pratique

## 📋 Actions immédiates (À faire maintenant)

### 1. Vérifier l'installation ✅

```bash
# Vérifier que PostgreSQL fonctionne
psql --version

# Vérifier que Python est installé
python --version

# Vérifier que le RPR est chargé
python -c "from backend.database import SessionLocal; from backend.models import RepertoirePrix; db = SessionLocal(); print(f'Articles RPR: {db.query(RepertoirePrix).count()}'); db.close()"
```

### 2. Installer les dépendances 📦

```bash
# Créer environnement virtuel (recommandé)
python -m venv venv

# Activer
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Installer
pip install -r requirements.txt
```

### 3. Configurer l'environnement ⚙️

```bash
# Copier le fichier exemple
cp .env.example .env

# Éditer .env avec vos paramètres
# IMPORTANT: Modifier DB_PASSWORD avec votre mot de passe PostgreSQL
```

### 4. Initialiser la base de données 🗄️

```bash
# Si le RPR n'est pas encore chargé
python code/pdf_scrap.py
python code/vector_create.py

# Créer les nouvelles tables et charger les seeders
python backend/init_db.py
```

### 5. Tester l'API 🧪

```bash
# Démarrer le serveur
python backend/main.py

# Dans un autre terminal, tester
python test_api.py
```

### 6. Accéder à l'interface 🌐

Ouvrir dans votre navigateur :
- http://localhost:8000 (Interface web)
- http://localhost:8000/docs (Documentation API)

## 🔍 Vérifications importantes

### ✅ Checklist de démarrage

- [ ] PostgreSQL installé et démarré
- [ ] Extension pgvector activée
- [ ] Base de données `budget_ptba` créée
- [ ] Fichier `.env` configuré avec bon mot de passe
- [ ] Dépendances Python installées
- [ ] RPR chargé (table `repertoire_prix` non vide)
- [ ] RPR vectorisé (colonne `embedding` remplie)
- [ ] Nouvelles tables créées (`activites`, `historique_estimations`, etc.)
- [ ] Seeders exécutés (20 activités créées)
- [ ] Serveur démarre sans erreur
- [ ] Interface web accessible
- [ ] Tests API passent

### 🔧 Commandes de vérification

```bash
# Vérifier PostgreSQL
sudo systemctl status postgresql  # Linux
net start postgresql-x64-14       # Windows

# Vérifier base de données
psql -U postgres -d budget_ptba -c "\dt"

# Vérifier extension pgvector
psql -U postgres -d budget_ptba -c "SELECT * FROM pg_extension WHERE extname = 'vector';"

# Vérifier nombre d'activités
psql -U postgres -d budget_ptba -c "SELECT COUNT(*) FROM activites;"

# Vérifier RPR
psql -U postgres -d budget_ptba -c "SELECT COUNT(*) FROM repertoire_prix WHERE embedding IS NOT NULL;"
```

## 🎨 Tester les fonctionnalités

### 1. Créer une estimation

1. Aller sur http://localhost:8000
2. Cliquer "Nouvelle estimation"
3. Saisir :
   - Nom : `Test Formation IA`
   - Description : `Formation de 5 jours pour 20 participants avec 2 experts`
4. Cliquer "Extraire les paramètres automatiquement"
5. Vérifier les paramètres détectés
6. Cliquer "Générer l'estimation"
7. Vérifier le résultat

### 2. Explorer les activités

1. Retourner sur "Activités"
2. Vérifier que 20 activités sont listées
3. Tester les filtres (famille, statut)
4. Tester la recherche
5. Cliquer sur une activité pour voir les détails

### 3. Rechercher dans le RPR

1. Aller sur "Répertoire RPR"
2. Rechercher : `ordinateur portable`
3. Vérifier les résultats avec scores de similarité

### 4. Tester l'API directement

```bash
# Créer une activité
curl -X POST http://localhost:8000/api/activites/ \
  -H "Content-Type: application/json" \
  -d '{
    "nom": "Test API",
    "description": "Test depuis curl",
    "famille": "Formation / Atelier"
  }'

# Lister les activités
curl http://localhost:8000/api/activites/

# Rechercher RPR
curl -X POST http://localhost:8000/api/rpr/rechercher \
  -H "Content-Type: application/json" \
  -d '{"query": "ordinateur", "top_k": 5, "mode": "semantique"}'
```

## 🐛 Résolution de problèmes courants

### Problème : "Module not found"

```bash
# Solution
pip install -r requirements.txt --force-reinstall
```

### Problème : "Connection refused" PostgreSQL

```bash
# Vérifier que PostgreSQL est démarré
# Linux:
sudo systemctl start postgresql
sudo systemctl status postgresql

# Windows:
net start postgresql-x64-14
```

### Problème : "Extension vector does not exist"

```bash
# Installer pgvector
# Ubuntu/Debian:
sudo apt install postgresql-14-pgvector

# Puis activer
psql -U postgres -d budget_ptba -c "CREATE EXTENSION vector;"
```

### Problème : "Table does not exist"

```bash
# Réinitialiser
python backend/init_db.py
```

### Problème : Extraction NLP ne fonctionne pas

```bash
# Vérifier clé GROQ dans .env
# Si pas de clé, le système utilise regex (moins précis mais fonctionnel)

# Pour obtenir une clé gratuite:
# 1. Aller sur https://console.groq.com
# 2. Créer un compte
# 3. Générer une clé API
# 4. Ajouter dans .env: GROQ_API_KEY=votre_cle
```

### Problème : Modèle E5 ne se télécharge pas

```bash
# Le modèle (~100MB) se télécharge au premier démarrage
# Vérifier connexion internet
# Attendre quelques minutes
# Vérifier espace disque disponible
```

## 📚 Apprendre le système

### 1. Comprendre l'architecture

Lire dans cet ordre :
1. `README_V2.md` - Vue d'ensemble
2. `IMPLEMENTATION_SUMMARY.md` - Détails implémentation
3. `backend/main.py` - Point d'entrée
4. `backend/api/` - Routes API
5. `backend/services/` - Logique métier

### 2. Explorer l'API

1. Ouvrir http://localhost:8000/docs
2. Tester chaque endpoint
3. Voir les schémas de données
4. Essayer les exemples

### 3. Modifier le code

Exemples de modifications simples :

#### Ajouter un nouveau statut d'activité

```python
# backend/models.py
class StatutActivite(str, enum.Enum):
    BROUILLON = "brouillon"
    EN_COURS = "en_cours"
    VALIDE = "valide"
    SOUMIS = "soumis"
    ARCHIVE = "archive"  # ← Nouveau
```

#### Ajouter un filtre dans l'interface

```javascript
// frontend/static/js/app.js
// Ajouter dans la fonction loadActivites()
const annee = document.getElementById('annee-filter').value;
if (annee) params.append('annee', annee);
```

#### Modifier un template

```json
// code/templates_calcul_ptba.json
// Ajouter un nouveau composant dans une famille
{
  "nom": "Nouveau composant",
  "recherche_rpr": "mots clés recherche",
  "quantite_formule": "nombre_participants",
  "unite": "unités",
  "source": "RPR",
  "obligatoire": false
}
```

## 🚀 Déploiement en production

Quand vous êtes prêt :

1. Lire `DEPLOYMENT.md`
2. Configurer serveur Linux
3. Installer Nginx + Gunicorn
4. Configurer SSL
5. Mettre en place monitoring
6. Configurer backups

## 📈 Améliorer le système

### Court terme

1. **Ajouter tests unitaires**
   ```bash
   pip install pytest pytest-cov
   # Créer tests/ avec vos tests
   pytest tests/
   ```

2. **Améliorer l'interface**
   - Ajouter graphiques (Chart.js)
   - Améliorer UX mobile
   - Ajouter animations

3. **Optimiser performance**
   - Ajouter cache Redis
   - Optimiser requêtes DB
   - Compresser assets

### Moyen terme

Voir `ROADMAP.md` pour :
- Authentification
- Tableau de bord
- Export PDF/Excel
- Notifications

## 💡 Conseils

### Développement

1. **Toujours tester** après modification
2. **Commiter régulièrement** avec Git
3. **Documenter** les changements
4. **Sauvegarder** la base de données

### Production

1. **Désactiver DEBUG** dans .env
2. **Utiliser HTTPS** (SSL)
3. **Monitorer** les logs
4. **Backup** quotidien

### Apprentissage

1. **Lire la doc** FastAPI : https://fastapi.tiangolo.com
2. **Comprendre SQLAlchemy** : https://docs.sqlalchemy.org
3. **Maîtriser PostgreSQL** : https://www.postgresql.org/docs/

## 🎯 Objectifs à atteindre

### Semaine 1
- [ ] Installation complète
- [ ] Comprendre l'architecture
- [ ] Tester toutes les fonctionnalités
- [ ] Créer 10 activités réelles

### Semaine 2
- [ ] Soumettre 5 activités avec prix réels
- [ ] Analyser les écarts d'estimation
- [ ] Personnaliser templates si nécessaire
- [ ] Former les utilisateurs

### Mois 1
- [ ] 50+ activités créées
- [ ] 20+ soumissions
- [ ] Précision estimation > 80%
- [ ] Feedback utilisateurs collecté

### Mois 3
- [ ] 200+ activités
- [ ] Précision > 85%
- [ ] Améliorations v2.1 implémentées
- [ ] Déploiement production

## 📞 Besoin d'aide ?

1. **Documentation** : Lire README_V2.md
2. **Logs** : Vérifier logs/app.log
3. **API** : Tester avec test_api.py
4. **Health** : http://localhost:8000/health

## ✅ Validation finale

Avant de considérer le système prêt :

- [ ] Tous les tests passent
- [ ] Interface accessible et fonctionnelle
- [ ] API répond correctement
- [ ] Base de données peuplée
- [ ] Documentation lue et comprise
- [ ] Première estimation créée avec succès
- [ ] Recherche RPR fonctionne
- [ ] Extraction NLP testée

## 🎉 Félicitations !

Vous avez maintenant un système complet d'estimation budgétaire avec :
- ✅ API REST moderne
- ✅ Interface web intuitive
- ✅ Intelligence artificielle
- ✅ Amélioration continue
- ✅ Documentation complète

**Bon développement ! 🚀**

---

**Dernière mise à jour** : 23 avril 2026  
**Version** : 2.0.0
