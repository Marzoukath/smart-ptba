import os
import re
import gc
from typing import List, Dict
from datetime import date

try:
    import pdfplumber
except ImportError:
    pdfplumber = None

CODE_RE = re.compile(r'^\d{4}\s\d{4}\s\d{3}\s\d{4}$')

CONFIGS = {
    11: dict(fam=(1, 2),  desig=(2, 4),  spec=(4, 6),  unite=6,  bi=9,  bs=10),
    13: dict(fam=(1, 2),  desig=(2, 6),  spec=(6, 8),  unite=8,  bi=11, bs=12),
    15: dict(fam=(1, 4),  desig=(4, 8),  spec=(8, 10), unite=10, bi=13, bs=14),
}

FIRST_DATA_PAGE = 22  # index 0-based (= page 23 dans le PDF)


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
    parts = [clean_text(row[i])
             for i in range(start, min(end, len(row)))
             if clean_text(row[i])]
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
    """Extrait les articles d'un tableau RPR (pdfplumber).
    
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


def extract_all_articles(pdf_path: str) -> List[Dict]:
    """Extrait tous les articles du PDF RPR."""
    if pdfplumber is None:
        raise ImportError("pdfplumber n'est pas installé. Installez-le avec: pip install pdfplumber")
    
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
