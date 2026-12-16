# 🚀 Guide de déploiement - PTBA 2026

## 📋 Prérequis serveur

### Système d'exploitation
- Ubuntu 20.04+ / Debian 11+ / CentOS 8+
- Windows Server 2019+ (avec WSL2)

### Logiciels requis
- Python 3.9+
- PostgreSQL 14+ avec extension pgvector
- Nginx (pour reverse proxy)
- Supervisor ou systemd (pour gestion processus)

## 🔧 Installation sur serveur Linux

### 1. Installer PostgreSQL avec pgvector

```bash
# PostgreSQL
sudo apt update
sudo apt install postgresql postgresql-contrib

# pgvector
sudo apt install postgresql-14-pgvector

# Ou compiler depuis source
git clone https://github.com/pgvector/pgvector.git
cd pgvector
make
sudo make install
```

### 2. Créer la base de données

```bash
sudo -u postgres psql

CREATE DATABASE budget_ptba;
CREATE USER ptba_user WITH PASSWORD 'votre_mot_de_passe_securise';
GRANT ALL PRIVILEGES ON DATABASE budget_ptba TO ptba_user;

\c budget_ptba
CREATE EXTENSION vector;
\q
```

### 3. Cloner et configurer l'application

```bash
# Cloner le projet
cd /var/www
git clone <votre-repo> ptba2026
cd ptba2026

# Créer environnement virtuel
python3 -m venv venv
source venv/bin/activate

# Installer dépendances
pip install -r requirements.txt
pip install gunicorn  # Pour production
```

### 4. Configuration

```bash
# Créer fichier .env
cat > .env << EOF
DB_HOST=localhost
DB_PORT=5432
DB_NAME=budget_ptba
DB_USER=ptba_user
DB_PASSWORD=votre_mot_de_passe_securise

GROQ_API_KEY=votre_cle_groq

DEBUG=False
EOF

# Permissions
chmod 600 .env
```

### 5. Initialiser la base de données

```bash
# Charger le RPR
python code/pdf_scrap.py

# Vectoriser
python code/vector_create.py

# Créer tables et seeders
python backend/init_db.py
```

### 6. Configurer Gunicorn

```bash
# Créer fichier de configuration
cat > gunicorn_config.py << EOF
bind = "127.0.0.1:8000"
workers = 4
worker_class = "uvicorn.workers.UvicornWorker"
timeout = 120
keepalive = 5
errorlog = "/var/log/ptba2026/error.log"
accesslog = "/var/log/ptba2026/access.log"
loglevel = "info"
EOF

# Créer dossier logs
sudo mkdir -p /var/log/ptba2026
sudo chown $USER:$USER /var/log/ptba2026
```

### 7. Configurer systemd

```bash
# Créer service systemd
sudo cat > /etc/systemd/system/ptba2026.service << EOF
[Unit]
Description=PTBA 2026 API
After=network.target postgresql.service

[Service]
Type=notify
User=$USER
Group=$USER
WorkingDirectory=/var/www/ptba2026
Environment="PATH=/var/www/ptba2026/venv/bin"
ExecStart=/var/www/ptba2026/venv/bin/gunicorn backend.main:app -c gunicorn_config.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# Activer et démarrer
sudo systemctl daemon-reload
sudo systemctl enable ptba2026
sudo systemctl start ptba2026
sudo systemctl status ptba2026
```

### 8. Configurer Nginx

```bash
# Créer configuration Nginx
sudo cat > /etc/nginx/sites-available/ptba2026 << EOF
server {
    listen 80;
    server_name votre-domaine.com;

    client_max_body_size 50M;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    location /static {
        alias /var/www/ptba2026/frontend/static;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
EOF

# Activer le site
sudo ln -s /etc/nginx/sites-available/ptba2026 /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 9. SSL avec Let's Encrypt (optionnel)

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d votre-domaine.com
```

## 🔒 Sécurité

### Firewall

```bash
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

### PostgreSQL

```bash
# Modifier pg_hba.conf pour restreindre accès
sudo nano /etc/postgresql/14/main/pg_hba.conf

# Autoriser uniquement localhost
local   all             all                                     peer
host    all             all             127.0.0.1/32            md5
```

### Permissions fichiers

```bash
# Restreindre accès
chmod 700 /var/www/ptba2026
chmod 600 /var/www/ptba2026/.env
```

## 📊 Monitoring

### Logs

```bash
# Logs application
tail -f /var/log/ptba2026/error.log
tail -f /var/log/ptba2026/access.log

# Logs systemd
sudo journalctl -u ptba2026 -f

# Logs Nginx
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

### Supervision

```bash
# Vérifier statut
sudo systemctl status ptba2026
sudo systemctl status postgresql
sudo systemctl status nginx

# Redémarrer si nécessaire
sudo systemctl restart ptba2026
```

## 🔄 Mise à jour

```bash
cd /var/www/ptba2026

# Sauvegarder DB
pg_dump -U ptba_user budget_ptba > backup_$(date +%Y%m%d).sql

# Mettre à jour code
git pull origin main

# Mettre à jour dépendances
source venv/bin/activate
pip install -r requirements.txt --upgrade

# Migrations DB si nécessaire
python backend/init_db.py

# Redémarrer
sudo systemctl restart ptba2026
```

## 🐛 Dépannage

### Service ne démarre pas

```bash
# Vérifier logs
sudo journalctl -u ptba2026 -n 50

# Vérifier configuration
/var/www/ptba2026/venv/bin/python backend/main.py
```

### Erreur connexion DB

```bash
# Vérifier PostgreSQL
sudo systemctl status postgresql
sudo -u postgres psql -c "SELECT version();"

# Tester connexion
psql -U ptba_user -d budget_ptba -h localhost
```

### Erreur 502 Bad Gateway

```bash
# Vérifier que Gunicorn écoute
netstat -tlnp | grep 8000

# Vérifier logs Nginx
tail -f /var/log/nginx/error.log
```

## 📈 Performance

### Optimisation PostgreSQL

```bash
# Modifier postgresql.conf
sudo nano /etc/postgresql/14/main/postgresql.conf

# Paramètres recommandés
shared_buffers = 256MB
effective_cache_size = 1GB
maintenance_work_mem = 64MB
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100
random_page_cost = 1.1
effective_io_concurrency = 200
work_mem = 4MB
min_wal_size = 1GB
max_wal_size = 4GB
```

### Cache Nginx

```nginx
# Ajouter dans configuration Nginx
proxy_cache_path /var/cache/nginx levels=1:2 keys_zone=api_cache:10m max_size=100m;

location /api/ {
    proxy_cache api_cache;
    proxy_cache_valid 200 5m;
    proxy_cache_key "$scheme$request_method$host$request_uri";
    # ... reste de la config
}
```

## 🔐 Backup automatique

```bash
# Créer script backup
cat > /usr/local/bin/backup_ptba.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/var/backups/ptba2026"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR

# Backup DB
pg_dump -U ptba_user budget_ptba | gzip > $BACKUP_DIR/db_$DATE.sql.gz

# Backup fichiers
tar -czf $BACKUP_DIR/files_$DATE.tar.gz /var/www/ptba2026 --exclude=venv

# Garder seulement 7 derniers jours
find $BACKUP_DIR -name "*.gz" -mtime +7 -delete

echo "Backup terminé: $DATE"
EOF

chmod +x /usr/local/bin/backup_ptba.sh

# Ajouter cron (tous les jours à 2h)
sudo crontab -e
0 2 * * * /usr/local/bin/backup_ptba.sh >> /var/log/ptba2026/backup.log 2>&1
```

## 📞 Support

En cas de problème:
1. Vérifier les logs
2. Consulter la documentation
3. Contacter l'équipe technique

---

**Version**: 2.0  
**Dernière mise à jour**: 2026
