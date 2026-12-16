import psycopg2
import os
from sentence_transformers import SentenceTransformer
from dotenv import load_dotenv

class RechercheurRPR:
    def __init__(self):
        print("Chargement du modèle E5...")
        self.model = SentenceTransformer('intfloat/multilingual-e5-small')

        load_dotenv()
        self.conn = psycopg2.connect(
            dbname=os.getenv("DB_NAME"),
            user=os.getenv("DB_USER"),
            password=os.getenv("DB_PASSWORD"),
            host=os.getenv("DB_HOST"),
            port=os.getenv("DB_PORT")
        )
        print("Connexion base établie.")

    def rechercher(self, description_activite, top_k=10):
        """
        Recherche sémantique : trouve les articles RPR les plus proches
        d'une description d'activité budgétaire.

        Le préfixe "query:" est obligatoire pour le modèle E5 —
        il indique que c'est une requête (et non un passage à indexer).
        """
        query_text = f"query: {description_activite}"
        query_embedding = self.model.encode(query_text).tolist()

        cur = self.conn.cursor()
        cur.execute("""
            SELECT
                id,
                code,
                designation,
                famille,
                specifications,
                unite_mesure,
                prix_bi,
                prix_bs,
                1 - (embedding <=> %s::vector) AS similarite
            FROM repertoire_prix
            WHERE embedding IS NOT NULL
            ORDER BY embedding <=> %s::vector
            LIMIT %s
        """, (query_embedding, query_embedding, top_k))

        resultats = cur.fetchall()
        cur.close()

        articles = []
        for row in resultats:
            articles.append({
                'id':              row[0],
                'code':            row[1],
                'designation':     row[2],
                'famille':         row[3],
                'specifications':  row[4],
                'unite':           row[5],
                'prix_bi':         row[6],
                'prix_bs':         row[7],
                'score_similarite': round(row[8], 3),
            })
        return articles

    def rechercher_par_mots_cles(self, mots_cles, top_k=10):
        """
        Recherche lexicale exacte dans designation, famille et specifications.
        Complémentaire à la recherche sémantique pour les codes ou termes précis.
        """
        cur = self.conn.cursor()
        pattern = '%' + '%'.join(mots_cles.split()) + '%'

        cur.execute("""
            SELECT
                id, code, designation, famille, specifications, unite_mesure, prix_bi, prix_bs
            FROM repertoire_prix
            WHERE
                LOWER(designation)     LIKE LOWER(%s)
                OR LOWER(famille)      LIKE LOWER(%s)
                OR LOWER(specifications) LIKE LOWER(%s)
            LIMIT %s
        """, (pattern, pattern, pattern, top_k))

        resultats = cur.fetchall()
        cur.close()

        articles = []
        for row in resultats:
            articles.append({
                'id':              row[0],
                'code':            row[1],
                'designation':     row[2],
                'famille':         row[3],
                'specifications':  row[4],
                'unite':           row[5],
                'prix_bi':         row[6],
                'prix_bs':         row[7],
                'score_similarite': None,
            })
        return articles

    def close(self):
        self.conn.close()



def afficher(resultats):
    for i, a in enumerate(resultats, 1):
        score = f"{a['score_similarite']:.3f}" if a['score_similarite'] else "—"
        bi    = f"{float(a['prix_bi']):,.0f}" if a['prix_bi'] else "—"
        bs    = f"{float(a['prix_bs']):,.0f}" if a['prix_bs'] else "—"
        print(f"\n{i}. {str(a['designation'])[:75]}")
        print(f"   Famille : {a['famille']}")
        if a['specifications']:
            print(f"   Specs   : {str(a['specifications'])[:70]}")
        print(f"   Prix    : {bi} - {bs} FCFA / {a['unite']}")
        print(f"   Score   : {score}")


if __name__ == "__main__":
    r = RechercheurRPR()

    # ── Test 1 : formation ────────────────────────────────────────────────
    # CONSEIL : le RPR utilise "séminaire", "atelier", "forum" comme mots-clés.
    # Mentionner le type de dépense (restauration, pause-café, salle) améliore
    # les résultats car ce sont des articles distincts dans le répertoire.
    print("\n" + "="*80)
    print("RECHERCHE : Organiser un atelier de formation de 2 jours")
    print("="*80)
    afficher(r.rechercher(
        "restauration déjeuner pause café lors d'un séminaire atelier forum participants",
        top_k=5
    ))

    # ── Test 1b : salle de réunion ────────────────────────────────────────
    print("\n" + "="*80)
    print("RECHERCHE : Salle et équipements pour un séminaire")
    print("="*80)
    afficher(r.rechercher(
        "location salle de réunion conférence séminaire équipements sonorisation",
        top_k=5
    ))

    # ── Test 2 : consultant ───────────────────────────────────────────────
    print("\n" + "="*80)
    print("RECHERCHE : Recruter un consultant en stratégie bac+5")
    print("="*80)
    afficher(r.rechercher(
        "Recruter un consultant en stratégie numérique niveau bac+5",
        top_k=5
    ))

    # ── Test 3 : ordinateurs portables ───────────────────────────────────
    print("\n" + "="*80)
    print("RECHERCHE : Acheter des ordinateurs portables")
    print("="*80)
    afficher(r.rechercher(
        "acquisition ordinateur portable profil utilisateur bureau",
        top_k=5
    ))

    r.close()
    print("\n" + "="*80)
    print("Tests terminés.")