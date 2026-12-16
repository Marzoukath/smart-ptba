import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import List
import os
from dotenv import load_dotenv

load_dotenv()  # Charger les variables d'environnement depuis le fichier .env
SMTP_SERVER = os.getenv("MAIL_HOST")
SMTP_PORT = os.getenv("MAIL_PORT")
SMTP_USERNAME = os.getenv("MAIL_USERNAME")
SMTP_PASSWORD = os.getenv("MAIL_PASSWORD")
SMTP_FROM_EMAIL = os.getenv("MAIL_FROM_ADDRESS")



def send_notification_email(recipients: List[str], exercice: int, date_limite: str):
    """
    Envoie un e-mail de notification à une liste d'utilisateurs.
    """
    if not recipients:
        return

    msg = MIMEMultipart()
    msg['From'] = f"SMART PTBA Système <{SMTP_USERNAME}>"
    msg['Bcc'] = ", ".join(recipients) # Utilisation de BCC (Copie Cachée) pour que les utilisateurs ne voient pas les emails des autres
    msg['Subject'] = f"🚨 SMART PTBA : Lancement de la campagne budgétaire {exercice}"

    # Corps du message en HTML pour un rendu professionnel
    html = f"""
    <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
            <div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
                <h2 style="color: #003366;">Lancement de la Campagne PTBA {exercice}</h2>
                <p>Bonjour,</p>
                <p>Nous vous informons que la Note de Cadrage pour l'exercice budgétaire <b>{exercice}</b> vient d'être publiée par la Direction Générale.</p>
                <p>Vous pouvez dès à présent vous connecter sur la plateforme <b>SMART PTBA</b> pour consulter les orientations stratégiques et commencer la saisie des actions, activités et tâches de votre département.</p>
                
                <div style="background-color: #fff9e6; border-left: 5px solid #ffcc00; padding: 15px; margin: 20px 0;">
                    <strong style="color: #cc9900;">📅 Date limite de rigueur pour la soumission :</strong> 
                    <span style="color: #d9534f; font-weight: bold;">{date_limite}</span>
                </div>
                
                <p>Cet e-mail est généré automatiquement par le système, merci de ne pas y répondre.</p>
                <br>
                <p>Cordialement,<br><b>L'Équipe SCITI - SMART PTBA</b></p>
            </div>
        </body>
    </html>
    """
    
    msg.attach(MIMEText(html, 'html'))

    try:
        # Connexion sécurisée au serveur SMTP
        server = smtplib.SMTP(SMTP_SERVER, SMTP_PORT)
        server.starttls()
        server.login(SMTP_USERNAME, SMTP_PASSWORD)
        server.sendmail(SMTP_FROM_EMAIL, recipients, msg.as_string())
        server.quit()
        print(f"✅ Mails de notification pour {exercice} envoyés avec succès à {len(recipients)} utilisateurs.")
    except Exception as e:
        print(f"❌ Erreur lors de l'envoi des e-mails : {str(e)}")