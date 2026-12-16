"""
classifier_activite.py
======================
Classificateur de type de famille pour les activités du PTBA 2026.
Basé sur une approche par mots-clés pondérés, extraite du corpus PTBA.

Familles supportées :
  1. Formation / Atelier
  2. Prestation intellectuelle
  3. Recrutement / Stagiaires
  4. Acquisition équipements
  5. Fonctionnement récurrent
  6. Mission / Déplacement
"""

from __future__ import annotations
import re
from typing import Literal


FamilleType = Literal[
    "Formation / Atelier",
    "Prestation intellectuelle",
    "Recrutement / Stagiaires",
    "Acquisition équipements",
    "Fonctionnement récurrent",
    "Mission / Déplacement",
]

# ── Dictionnaire de mots-clés pondérés par famille ──────────────────────────
# Format : { famille : { mot_clé : poids } }
# Les mots-clés sont des sous-chaînes normalisées (minuscules, sans accents).
KEYWORDS: dict[FamilleType, dict[str, int]] = {
    "Formation / Atelier": {
        "formation": 3,
        "atelier": 3,
        "summer school": 4,
        "session de formation": 4,
        "organiser": 2,
        "edition": 2,
        "participants": 2,
        "apprenants": 2,
        "encadrant": 2,
        "cours": 2,
        "pedagogie": 2,
        "pedagogique": 2,
        "programme de formation": 3,
        "bachelor": 2,
        "master": 2,
        "ingenierie": 1,
        "enseignement": 2,
        "module": 1,
        "travaux pratiques": 2,
        "soutenance": 2,
        "renforce": 1,
        "capacites": 1,
        "webinaire": 3,
        "certification": 2,
        "diplome": 2,
    },
    "Prestation intellectuelle": {
        "consultant": 4,
        "cabinet": 3,
        "expertise": 3,
        "prestation intellectuelle": 5,
        "elaborer": 2,
        "rediger": 2,
        "concevoir": 2,
        "strategie": 2,
        "etude": 2,
        "analyse": 2,
        "benchmark": 3,
        "rapport": 2,
        "plan d'affaires": 3,
        "business plan": 3,
        "ingenierie pedagogique": 4,
        "montage": 2,
        "orientation strategique": 3,
        "theorie du changement": 4,
        "evaluation": 2,
        "diagnostic": 2,
        "accompagner": 1,
        "accreditation": 2,
        "accréditation": 2,
        "document d'orientation": 3,
        "facturation": 2,
        "recouvrement": 2,
    },
    "Recrutement / Stagiaires": {
        "recruter": 4,
        "recrutement": 4,
        "stagiaire": 4,
        "enseignant": 2,
        "vacataire": 3,
        "permanent": 2,
        "profil": 2,
        "candidat": 2,
        "honoraire": 2,
        "salaire": 2,
        "grille salariale": 3,
        "selection": 2,
        "campagne de recrutement": 3,
        "gratification": 3,
        "personnel": 1,
        "poste": 1,
    },
    "Acquisition équipements": {
        "acquerir": 4,
        "acquisition": 4,
        "equipement": 3,
        "materiel": 3,
        "logiciel": 3,
        "licence": 3,
        "serveur": 3,
        "ordinateur": 3,
        "vehicule": 3,
        "mobilier": 3,
        "paillasse": 3,
        "spectrometre": 3,
        "diffractometre": 3,
        "consommable": 2,
        "piece de rechange": 3,
        "didactique": 2,
        "reseau": 2,
        "routeur": 2,
        "camera": 2,
        "imprimante": 2,
        "installer": 2,
        "deployer": 1,
        "acheter": 2,
        "achat": 2,
    },
    "Fonctionnement récurrent": {
        "fonctionnement": 4,
        "loyer": 4,
        "location": 3,
        "electricite": 3,
        "eau": 2,
        "gardiennage": 3,
        "entretien": 3,
        "maintenance": 3,
        "assurance": 3,
        "carburant": 3,
        "gasoil": 3,
        "charges sociales": 4,
        "charges salariales": 4,
        "indemnite": 3,
        "abonnement": 3,
        "souscription": 3,
        "frais de": 1,
        "payer": 2,
        "assurer": 1,
        "prime": 2,
        "publication": 2,
        "hebergement": 2,
    },
    "Mission / Déplacement": {
        "mission": 4,
        "deplacement": 4,
        "billet d'avion": 4,
        "billet avion": 4,
        "perdiem": 4,
        "per diem": 4,
        "mobilite": 3,
        "transport": 2,
        "sejour": 3,
        "international": 2,
        "interieur": 1,
        "voyage": 3,
        "visa": 2,
        "frais de mission": 4,
        "encadrant": 3,
    },
}


def _normalize(text: str) -> str:
    """Minuscules + suppression des accents communs."""
    text = text.lower()
    replacements = {
        "é": "e", "è": "e", "ê": "e", "ë": "e",
        "à": "a", "â": "a", "ä": "a",
        "î": "i", "ï": "i",
        "ô": "o", "ö": "o",
        "ù": "u", "û": "u", "ü": "u",
        "ç": "c",
        "œ": "oe", "æ": "ae",
    }
    for src, dst in replacements.items():
        text = text.replace(src, dst)
    return text


def classifier_activite(description: str) -> FamilleType:

    norm = _normalize(description)
    scores: dict[FamilleType, float] = {f: 0.0 for f in KEYWORDS}

    for famille, kw_dict in KEYWORDS.items():
        for keyword, weight in kw_dict.items():
            # Compte toutes les occurrences dans le texte
            occurrences = len(re.findall(re.escape(keyword), norm))
            scores[famille] += occurrences * weight

    best_famille = max(scores, key=lambda f: scores[f])

    # Si aucun signal → fallback "Fonctionnement récurrent"
    if scores[best_famille] == 0:
        return "Fonctionnement récurrent"

    return best_famille


def classifier_activite_detail(description: str) -> dict:
    """
    Version détaillée : retourne la famille + les scores par catégorie.
    Utile pour le débogage ou la validation manuelle.
    """
    norm = _normalize(description)
    scores: dict[str, float] = {f: 0.0 for f in KEYWORDS}
    matches: dict[str, list[str]] = {f: [] for f in KEYWORDS}

    for famille, kw_dict in KEYWORDS.items():
        for keyword, weight in kw_dict.items():
            occurrences = len(re.findall(re.escape(keyword), norm))
            if occurrences > 0:
                scores[famille] += occurrences * weight
                matches[famille].append(f"{keyword}×{occurrences}(w={weight})")

    best = max(scores, key=lambda f: scores[f])
    return {
        "famille": best if scores[best] > 0 else "Fonctionnement récurrent",
        "scores": dict(sorted(scores.items(), key=lambda x: -x[1])),
        "mots_cles_detectes": {f: m for f, m in matches.items() if m},
    }


if __name__ == "__main__":
    exemples = [
        ("organiser la 5ème édition de la Summer School sur les matériaux innovants écologiques",
         "Formation / Atelier"),
        ("recruter un consultant pour élaborer la stratégie de levée de fonds",
         "Prestation intellectuelle"),
        ("recruter les enseignants vacataires pour les deux filières d'ingénieurs",
         "Recrutement / Stagiaires"),
        ("acquérir les accessoires du spectromètre de fluorescence X (logiciels)",
         "Acquisition équipements"),
        ("assurer les charges salariales du personnel de janvier à décembre 2026",
         "Fonctionnement récurrent"),
        ("assurer les frais de déplacement pour les missions à l'intérieur et à l'international",
         "Mission / Déplacement"),
        ("assurer les frais de fonctionnement des enseignants vacataires nationaux et internationaux",
         "Fonctionnement récurrent"),
        ("élaborer le document d'orientation stratégique Recherche & Innovation",
         "Prestation intellectuelle"),
    ]

    print("=" * 70)
    print("TEST DU CLASSIFICATEUR — PTBA 2026")
    print("=" * 70)
    correct = 0
    for desc, attendu in exemples:
        resultat = classifier_activite(desc)
        status = "✅" if resultat == attendu else "❌"
        if resultat == attendu:
            correct += 1
        print(f"\n{status} Description : {desc[:60]}...")
        print(f"   Attendu  : {attendu}")
        print(f"   Obtenu   : {resultat}")

    print(f"\n{'=' * 70}")
    print(f"Score : {correct}/{len(exemples)} ({100*correct//len(exemples)}%)")
    print("=" * 70)