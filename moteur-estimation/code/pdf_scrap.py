

import os, re, csv, gc
import pdfplumber
import psycopg2
from psycopg2.extras import execute_batch
from dotenv import load_dotenv

load_dotenv()

DB_HOST     = os.getenv("DB_HOST")
DB_PORT     = os.getenv("DB_PORT")
DB_NAME     = os.getenv("DB_NAME")
DB_USER     = os.getenv("DB_USER")
DB_PASSWORD = os.getenv("DB_PASSWORD")

PDF_PATH        = "code/erepertoire.pdf"
FIRST_DATA_PAGE = 22  # index 0-based (= page 23 dans le PDF)

CODE_RE = re.compile(r'^\d{4}\s\d{4}\s\d{3}\s\d{4}$')


CONFIGS = {
    11: dict(fam=(1, 2),  desig=(2, 4),  spec=(4, 6),  unite=6,  bi=9,  bs=10),
    13: dict(fam=(1, 2),  desig=(2, 6),  spec=(6, 8),  unite=8,  bi=11, bs=12),
    15: dict(fam=(1, 4),  desig=(4, 8),  spec=(8, 10), unite=10, bi=13, bs=14),
}



def clean_text(s):
    """Normalise les espaces et supprime les sauts de ligne."""
    if not s:
        return ""
    return re.sub(r'\s+', ' ', str(s).replace('\n', ' ')).strip()


def clean_price(s):
    """Convertit un prix formaté ('28 800 000', '130 000') en entier."""
    if not s:
        return 0
    cleaned = re.sub(r'[\s\u00a0\xa0]', '', str(s))
    try:
        return int(float(cleaned))
    except (ValueError, TypeError):
        return 0


def concat_cols(row, start, end):
    """Concatène le texte des colonnes [start, end[ en ignorant les vides."""
    parts = [
        clean_text(row[i])
        for i in range(start, min(end, len(row)))
        if clean_text(row[i])
    ]
    return ' '.join(parts)


def get_cell(row, idx):
    """Retourne la valeur nettoyée d'une cellule ou '' si hors bornes."""
    return clean_text(row[idx]) if idx < len(row) else ''


def is_data_table(table):
    """Vrai si le tableau commence bien par 'CODE' (tableau de données RPR)."""
    return bool(table and table[0] and str(table[0][0]).strip() == 'CODE')


def get_config(table):
    """Retourne la config correspondant au nombre de colonnes, ou None."""
    n = len(table[0]) if table and table[0] else 0
    return CONFIGS.get(n)


def extract_articles_from_table(table):
    """
    Extrait les articles d'un tableau RPR (pdfplumber).

    Retourne une liste de dicts :
        code, famille, designation, specifications, unite_mesure,
        prix_bi, prix_bs, categorie, description
    """
    if len(table) < 3:
        return []

    cfg = get_config(table)
    if cfg is None:
        return []   # nombre de colonnes inconnu → on ignore

    fam_s, fam_e   = cfg['fam']
    des_s, des_e   = cfg['desig']
    spc_s, spc_e   = cfg['spec']
    uni_c          = cfg['unite']
    bi_c           = cfg['bi']
    bs_c           = cfg['bs']

    articles = []
    current  = None

    for row in table[2:]:      # lignes 0-1 = en-têtes à sauter
        if not row:
            continue

        code_raw = clean_text(row[0])

        if CODE_RE.match(code_raw):
    
            if current:
                articles.append(current)

            current = {
                'code':           code_raw.replace(' ', ''),
                'famille':        concat_cols(row, fam_s, fam_e),
                'designation':    concat_cols(row, des_s, des_e),
                'specifications': concat_cols(row, spc_s, spc_e),
                'unite_mesure':   get_cell(row, uni_c),
                'prix_bi':        clean_price(get_cell(row, bi_c)),
                'prix_bs':        clean_price(get_cell(row, bs_c)),
                'categorie':      '',
                'description':    '',
            }

        elif current:
      
            fam2 = concat_cols(row, fam_s, fam_e)
            des2 = concat_cols(row, des_s, des_e)
            spc2 = concat_cols(row, spc_s, spc_e)
            uni2 = get_cell(row, uni_c)

            # Famille : accumuler sans doublons
            if fam2 and fam2 not in current['famille']:
                current['famille'] = (current['famille'] + ' ' + fam2).strip()

            # Désignation et specs : concaténer
            if des2:
                current['designation'] += ' ' + des2
            if spc2:
                current['specifications'] += ' ' + spc2

            # Unité : prendre la 1re valeur non vide
            if not current['unite_mesure'] and uni2:
                current['unite_mesure'] = uni2

            # Prix : prendre la 1re valeur non nulle
            if current['prix_bi'] == 0:
                current['prix_bi'] = clean_price(get_cell(row, bi_c))
            if current['prix_bs'] == 0:
                current['prix_bs'] = clean_price(get_cell(row, bs_c))

    if current:
        articles.append(current)

    # Nettoyage final des espaces résiduels
    for a in articles:
        for k in ('famille', 'designation', 'specifications', 'unite_mesure'):
            a[k] = a[k].strip()

    return articles


def extract_all_articles(pdf_path):
    all_articles = []
    seen_codes   = set()

    with pdfplumber.open(pdf_path) as pdf:
        total = len(pdf.pages)
        print(f"PDF ouvert : {total} pages au total")

        for idx in range(FIRST_DATA_PAGE, total):
            page   = pdf.pages[idx]
            tables = page.extract_tables({
                "vertical_strategy":   "lines",
                "horizontal_strategy": "lines",
            })

            for table in tables:
                if not is_data_table(table):
                    continue
                for art in extract_articles_from_table(table):
                    if art['code'] not in seen_codes:
                        seen_codes.add(art['code'])
                        all_articles.append(art)

            del page, tables

            done = idx - FIRST_DATA_PAGE + 1
            if done % 50 == 0:
                gc.collect()
                print(f"  ... page {idx + 1}/{total} — {len(all_articles)} articles extraits")

    print(f"\n[OK] Extraction PDF terminée : {len(all_articles)} articles uniques")
    return all_articles

def get_existing_codes(cursor):
    cursor.execute("SELECT code FROM repertoire_prix")
    return {row[0] for row in cursor.fetchall()}


def upsert_articles(cursor, articles):
    """
    Insère les articles manquants ET met à jour les existants.
    Remet embedding = NULL pour forcer le recalcul des vecteurs.
    """
    if not articles:
        print("[OK] Aucun article à traiter.")
        return 0

    sql = """
        INSERT INTO repertoire_prix
            (code, designation, specifications, unite_mesure,
             prix_bi, prix_bs, categorie, famille, description, date_mise_a_jour)
        VALUES
            (%(code)s, %(designation)s, %(specifications)s, %(unite_mesure)s,
             %(prix_bi)s, %(prix_bs)s, %(categorie)s, %(famille)s, %(description)s, NOW())
        ON CONFLICT (code) DO UPDATE SET
            designation      = EXCLUDED.designation,
            specifications   = EXCLUDED.specifications,
            unite_mesure     = EXCLUDED.unite_mesure,
            prix_bi          = EXCLUDED.prix_bi,
            prix_bs          = EXCLUDED.prix_bs,
            famille          = EXCLUDED.famille,
            date_mise_a_jour = NOW(),
            embedding        = NULL
    """
    execute_batch(cursor, sql, articles, page_size=500)
    print(f"[OK] {len(articles)} articles insérés/mis à jour.")
    return len(articles)


def export_csv(articles, filename):
    if not articles:
        print(f"  (rien à exporter dans {filename})")
        return
    with open(filename, 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=articles[0].keys())
        writer.writeheader()
        writer.writerows(articles)
    print(f"[CSV] Exporté : {filename}  ({len(articles)} lignes)")




if __name__ == '__main__':

    print('=' * 60)
    print('  SYNCHRONISATION RPR PDF -> PostgreSQL  (v4)')
    print('=' * 60)

    # 1. Extraction PDF
    print('\n[1/3] Extraction des articles depuis le PDF...')
    articles = extract_all_articles(PDF_PATH)
    export_csv(articles, 'articles_extraits_pdf.csv')

    # Vérification rapide : afficher les unités trouvées
    unites = {}
    for a in articles:
        u = a['unite_mesure'] or '(vide)'
        unites[u] = unites.get(u, 0) + 1
    print("\n  Unités trouvées (top 15) :")
    for u, cnt in sorted(unites.items(), key=lambda x: -x[1])[:15]:
        print(f"    {u:25s} → {cnt} articles")

    # 2. Connexion BD
    print('\n[2/3] Connexion à PostgreSQL...')
    connexion = cursor = None

    try:
        connexion = psycopg2.connect(
            host=DB_HOST, port=DB_PORT, dbname=DB_NAME,
            user=DB_USER, password=DB_PASSWORD,
        )
        cursor = connexion.cursor()
        print('  [OK] Connexion réussie.')

        existing_codes = get_existing_codes(cursor)
        print(f'  Articles en base avant       : {len(existing_codes)}')
        print(f'  Articles extraits du PDF     : {len(articles)}')

        # 3. Upsert (insert + mise à jour + reset embedding)
        print('\n[3/3] Insertion / mise à jour de tous les articles...')
        n = upsert_articles(cursor, articles)
        connexion.commit()

        print(f"\n{'=' * 60}")
        print(f'  RÉSUMÉ FINAL')
        print(f'  Articles traités             : {n}')
        print(f'  Embeddings remis à NULL      : oui')
        print(f"{'=' * 60}")
        print('\n  → Lancez maintenant vector_create2.py pour recalculer les embeddings.')

    except psycopg2.OperationalError as e:
        print(f'\n[ERREUR] Connexion PostgreSQL : {e}')
        print("  Le fichier 'articles_extraits_pdf.csv' peut être importé manuellement.")

    except Exception as e:
        if connexion:
            connexion.rollback()
        print(f'\n[ERREUR] Inattendue : {e}')
        raise

    finally:
        if cursor:    cursor.close()
        if connexion: connexion.close()