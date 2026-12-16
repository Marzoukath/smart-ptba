import psycopg2
import os
from sentence_transformers import SentenceTransformer
from dotenv import load_dotenv

print("Chargement du modèle de vectorisation...")
model = SentenceTransformer('intfloat/multilingual-e5-small')

load_dotenv()

conn = psycopg2.connect(
    dbname=os.getenv("DB_NAME"),
    user=os.getenv("DB_USER"),
    password=os.getenv("DB_PASSWORD"),
    host=os.getenv("DB_HOST"),
    port=os.getenv("DB_PORT")
)

cur = conn.cursor()

try:
    cur.execute("""
        SELECT id, designation, famille, specifications, unite_mesure
        FROM repertoire_prix
        WHERE embedding IS NULL
    """)


    articles = cur.fetchall()

    if not articles:
        print("Aucun nouvel article à vectoriser.")
    else:
        print(f"{len(articles)} articles trouvés. Début du traitement...")

        for article in articles:
            article_id  = article[0]
            designation = article[1]   # [1] = designation
            famille     = article[2]   # [2] = famille
            specs       = article[3]   # [3] = specifications
            unite       = article[4]   # [4] = unite_mesure

            parties = []
            if designation: parties.append(f"Désignation: {str(designation).strip()}")
            if famille:     parties.append(f"Famille: {str(famille).strip()}")
            if specs:       parties.append(f"Spécifications: {str(specs).strip()}")
            if unite:       parties.append(f"Unité: {str(unite).strip()}")

            # Format obligatoire pour E5 : "passage: ..."
            text_to_embed = "passage: " + " . ".join(parties)

            embedding = model.encode(text_to_embed).tolist()

            cur.execute(
                "UPDATE repertoire_prix SET embedding = %s WHERE id = %s",
                (embedding, article_id)
            )

        conn.commit()
        print("Vectorisation terminée et mise à jour de la base de données réussie !")

except Exception as e:
    print(f"Erreur lors de la vectorisation : {e}")
    conn.rollback()
finally:
    cur.close()
    conn.close()