"""

Combine :
  - classifier_activite  (Étape 3)
  - templates JSON       (Étape 4)
  - RechercheurRPR       (recherche_semantique1.py)

Usage :
    from moteur_budget import suggerer_budget

    result = suggerer_budget(
        description_activite="Organiser une formation de 2 jours pour 30 personnes",
        parametres={"nombre_participants": 30, "nombre_jours": 2,
                    "nombre_experts_encadrants": 3, "experts_etrangers": True,
                    "nombre_experts_locaux": 2, "nombre_experts_etrangers": 1}
    )
"""

from __future__ import annotations
import json
import os
from pathlib import Path
from typing import Any

from code.classifier_activite import classifier_activite, FamilleType
from code.recherche_semantique1 import RechercheurRPR

# ── Chargement des templates ─────────────────────────────────────────────────
_TEMPLATES_PATH = Path(__file__).parent / "templates_calcul_ptba.json"

def _charger_templates() -> dict[str, dict]:
    with open(_TEMPLATES_PATH, encoding="utf-8") as f:
        data = json.load(f)
    return {t["famille"]: t for t in data["templates"]}

TEMPLATES = _charger_templates()


# ── Types internes ────────────────────────────────────────────────────────────
class ComposantBudget:
    """Résultat calculé pour un composant du template."""
    def __init__(self, nom: str, statut: str,
                 articles_rpr: list[dict] | None = None,
                 prix_fixe: float | None = None,
                 quantite: float | None = None,
                 budget_bi: float | None = None,
                 budget_bs: float | None = None,
                 notes: str = ""):
        self.nom = nom
        self.statut = statut          # "rpr" | "fixe" | "devis_requis" | "non_applicable"
        self.articles_rpr = articles_rpr or []
        self.prix_fixe = prix_fixe
        self.quantite = quantite
        self.budget_bi = budget_bi
        self.budget_bs = budget_bs
        self.notes = notes

    def to_dict(self) -> dict:
        return {
            "nom": self.nom,
            "statut": self.statut,
            "articles_rpr": self.articles_rpr[:3] if self.articles_rpr else [],
            "prix_fixe": self.prix_fixe,
            "quantite": self.quantite,
            "budget_bi": self.budget_bi,
            "budget_bs": self.budget_bs,
            "notes": self.notes,
        }


def _evaluer_quantite(formule: str, params: dict[str, Any]) -> float | None:
    """
    Évalue une formule de quantité (string) en substituant les paramètres.
    Retourne None si un paramètre est manquant ou si la formule est un forfait.
    """
    if not formule or formule.strip().lower() in ("forfait", "selon contrat", "1 ar si consultant_international = true"):
        return 1.0  # forfait = 1 unité

    # Substituer les variables connues
    expr = formule
    for key, val in params.items():
        if isinstance(val, (int, float)):
            expr = expr.replace(key, str(val))

    # Supprimer les conditions textuelles restantes
    if any(c in expr for c in ["if", "selon", "inclus"]):
        return None

    try:
        result = eval(expr, {"__builtins__": {}})  # évaluation sécurisée
        return float(result) if result is not None else None
    except Exception:
        return None


def suggerer_budget(
    description_activite: str,
    parametres: dict[str, Any] | None = None,
    rechercheur: RechercheurRPR | None = None,
    top_k_rpr: int = 3,
) -> dict:
    """
    Point d'entrée principal du moteur budgétaire.

    Parameters
    ----------
    description_activite : str
        Description libre de l'activité (ex: "Organiser une formation 2 jours 30 personnes").
    parametres : dict, optional
        Valeurs numériques pour les formules de quantité.
        Clés attendues selon la famille (voir templates JSON).
    top_k_rpr : int
        Nombre d'articles RPR à proposer par composant.
    rechercheur : RechercheurRPR, optional
        Instance réutilisable. Si None, une nouvelle connexion est créée.

    Returns
    -------
    dict avec les clés :
        famille, template_nom, parametres_utilises,
        composants (list[dict]), totaux, parametres_manquants
    """
    parametres = parametres or {}

    # ── 1. Classification ────────────────────────────────────────────────────
    famille: FamilleType = classifier_activite(description_activite)
    template = TEMPLATES.get(famille)
    if not template:
        return {"erreur": f"Famille '{famille}' non trouvée dans les templates."}

    # ── 2. Vérifier les paramètres requis ────────────────────────────────────
    params_requis = template.get("parametres_requis", [])
    params_manquants = [p for p in params_requis if p not in parametres]

    # ── 3. Instancier le rechercheur RPR (si besoin) ─────────────────────────
    _own_rechercheur = False
    if rechercheur is None:
        try:
            rechercheur = RechercheurRPR()
            _own_rechercheur = True
        except Exception as e:
            rechercheur = None
            _rpr_error = str(e)

    # ── 4. Traiter chaque composant ──────────────────────────────────────────
    composants_calcules: list[ComposantBudget] = []

    for comp in template["composants"]:
        nom = comp["nom"]
        obligatoire = comp.get("obligatoire", False)
        notes = comp.get("notes", "")
        formule = comp.get("quantite_formule", "")
        quantite = _evaluer_quantite(formule, parametres)

        # ── Cas A : Devis requis (hors RPR) ──────────────────────────────
        if comp.get("hors_rpr"):
            composants_calcules.append(ComposantBudget(
                nom=nom,
                statut="devis_requis",
                quantite=quantite,
                notes=f" DEVIS REQUIS — {notes}" if notes else "DEVIS REQUIS",
            ))
            continue

        # ── Cas B : Prix fixe institutionnel ─────────────────────────────
        if comp.get("prix_fixe") is not None:
            prix = float(comp["prix_fixe"])
            bi = prix * quantite if quantite else None
            composants_calcules.append(ComposantBudget(
                nom=nom,
                statut="fixe",
                prix_fixe=prix,
                quantite=quantite,
                budget_bi=bi,
                budget_bs=bi,   # prix fixe → BI = BS
                notes=f"Taux institutionnel PTBA — {comp.get('devise', '')}. {notes}",
            ))
            continue

        # ── Cas C : Recherche RPR sémantique ─────────────────────────────
        recherche_query = comp.get("recherche_rpr", "")
        articles: list[dict] = []

        if recherche_query and rechercheur:
            try:
                articles = rechercheur.rechercher(recherche_query, top_k=top_k_rpr)
            except Exception as e:
                notes = f"[Erreur RPR: {e}] {notes}"

        # Calcul budgétaire avec le meilleur article RPR
        budget_bi = budget_bs = None
        if articles and quantite is not None:
            best = articles[0]
            if best.get("prix_bi"):
                budget_bi = float(best["prix_bi"]) * quantite
            if best.get("prix_bs"):
                budget_bs = float(best["prix_bs"]) * quantite

        composants_calcules.append(ComposantBudget(
            nom=nom,
            statut="rpr" if articles else "rpr_vide",
            articles_rpr=articles,
            quantite=quantite,
            budget_bi=budget_bi,
            budget_bs=budget_bs,
            notes=notes,
        ))

    # ── 5. Calcul des totaux ─────────────────────────────────────────────────
    total_bi = sum(
        c.budget_bi for c in composants_calcules
        if c.budget_bi is not None
    )
    total_bs = sum(
        c.budget_bs for c in composants_calcules
        if c.budget_bs is not None
    )
    nb_devis = sum(1 for c in composants_calcules if c.statut == "devis_requis")
    nb_rpr_vide = sum(1 for c in composants_calcules if c.statut == "rpr_vide")

    if _own_rechercheur and rechercheur:
        rechercheur.close()

    # ── 6. Résultat final ────────────────────────────────────────────────────
    return {
        "famille": famille,
        "template_nom": template["famille"],
        "description_activite": description_activite,
        "parametres_utilises": parametres,
        "parametres_manquants": params_manquants,
        "composants": [c.to_dict() for c in composants_calcules],
        "totaux": {
            "budget_bi_fcfa": round(total_bi),
            "budget_bs_fcfa": round(total_bs),
            "fourchette": f"{total_bi:,.0f} – {total_bs:,.0f} FCFA".replace(",", " "),
            "nb_composants_devis_requis": nb_devis,
            "nb_composants_rpr_non_trouve": nb_rpr_vide,
            "note": (
                f"⚠️ {nb_devis} composant(s) nécessitent un devis externe — non inclus dans la fourchette."
                if nb_devis > 0 else ""
            ),
        },
        "formule_budget": template.get("formule_budget_engagement", ""),
    }


def demander_parametres(famille: FamilleType) -> dict[str, Any]:
    """
    Mode interactif CLI : pose les questions à l'utilisateur pour
    renseigner les paramètres requis du template.
    """
    template = TEMPLATES.get(famille, {})
    params_requis = template.get("parametres_requis", [])

    QUESTIONS = {
        "nombre_participants":        ("Nombre de participants",         int),
        "nombre_jours":               ("Nombre de jours",                int),
        "nombre_experts_encadrants":  ("Nombre d'experts encadrants (total)", int),
        "experts_etrangers":          ("Y a-t-il des experts étrangers ? (o/n)", "bool"),
        "nombre_experts_locaux":      ("Nombre d'experts locaux",        int),
        "nombre_experts_etrangers":   ("Nombre d'experts étrangers",     int),
        "duree_mission_jours":        ("Durée de la mission (jours ouvrables)", int),
        "niveau_consultant":          ("Niveau consultant (ex: bac+5)",  str),
        "type_consultant":            ("Type consultant (national/international)", str),
        "nombre_personnes":           ("Nombre de personnes à recruter", int),
        "duree_contrat_mois":         ("Durée du contrat (mois)",        int),
        "nombre_stagiaires":          ("Nombre de stagiaires",           int),
        "duree_stage_mois":           ("Durée du stage (mois)",          int),
        "nombre_missions":            ("Nombre total de missions",        int),
        "duree_mission_jours":        ("Durée moyenne par mission (jours)", int),
        "destination":                ("Destination (interieur/international)", str),
    }

    params: dict[str, Any] = {}
    print(f"\n📋 Paramètres requis pour la famille : {famille}")
    print("-" * 50)

    for key in params_requis:
        if key in QUESTIONS:
            label, typ = QUESTIONS[key]
            val_str = input(f"  {label} : ").strip()
            if not val_str:
                continue
            if typ == "bool":
                params[key] = val_str.lower() in ("o", "oui", "y", "yes", "true", "1")
            elif typ == int:
                try:
                    params[key] = int(val_str)
                except ValueError:
                    pass
            else:
                params[key] = val_str

    return params


def afficher_budget(result: dict) -> None:
    """Affichage formaté du résultat dans le terminal."""
    sep = "=" * 80
    print(f"\n{sep}")
    print(f"  SUGGESTION BUDGÉTAIRE — {result['famille']}")
    print(f"{sep}")
    print(f"  Activité : {result['description_activite']}")
    if result["parametres_manquants"]:
        print(f"  ⚠️  Paramètres manquants : {', '.join(result['parametres_manquants'])}")

    print(f"\n{'─'*80}")
    print(f"  {'#':<3} {'COMPOSANT':<35} {'QTÉ':>6}  {'STATUT':<15}  {'BI':>14}  {'BS':>14}")
    print(f"{'─'*80}")

    for i, comp in enumerate(result["composants"], 1):
        statut_label = {
            "rpr":         "✅ RPR",
            "fixe":        "📌 Fixe",
            "devis_requis":"⚠️  Devis",
            "rpr_vide":    "❓ RPR vide",
            "non_applicable": "—",
        }.get(comp["statut"], comp["statut"])

        qte = f"{comp['quantite']:.0f}" if comp["quantite"] else "—"
        bi  = f"{comp['budget_bi']:>14,.0f}".replace(",", " ") if comp["budget_bi"] else " " * 14 + "—"
        bs  = f"{comp['budget_bs']:>14,.0f}".replace(",", " ") if comp["budget_bs"] else " " * 14 + "—"

        print(f"  {i:<3} {comp['nom'][:35]:<35} {qte:>6}  {statut_label:<15}  {bi}  {bs}")

        # Top 3 articles RPR
        for j, art in enumerate(comp["articles_rpr"][:3], 1):
            prix_bi = f"{float(art['prix_bi']):>10,.0f}".replace(",", " ") if art.get("prix_bi") else "—"
            prix_bs = f"{float(art['prix_bs']):>10,.0f}".replace(",", " ") if art.get("prix_bs") else "—"
            score = f"{art['score_similarite']:.3f}" if art.get("score_similarite") else "—"
            print(f"       → {j}. {str(art['designation'])[:45]:<45}  {prix_bi} / {prix_bs} FCFA/{art.get('unite','?')}  [{score}]")

    t = result["totaux"]
    print(f"\n{'─'*80}")
    print(f"  TOTAL ESTIMÉ (hors devis) : {t['fourchette']}")
    if t["note"]:
        print(f"  {t['note']}")
    print(f"{sep}\n")

if __name__ == "__main__":
    print("\n" + "=" * 80)
    print("  MOTEUR DE SUGGESTION BUDGÉTAIRE — PTBA 2026")
    print("=" * 80)

    description = input("\n📝 Décrivez l'activité : ").strip()
    if not description:
        description = "Organiser une formation de 2 jours pour 30 personnes"
        print(f"  (exemple utilisé : '{description}')")

    famille_detectee = classifier_activite(description)
    print(f"\n  🏷️  Famille détectée : {famille_detectee}")

    params = demander_parametres(famille_detectee)

    print("\n  🔍 Recherche dans le RPR et calcul en cours...")
    result = suggerer_budget(description, parametres=params)

    afficher_budget(result)