"""
Script de test rapide de l'API
"""
import requests
import json

API_BASE = "http://localhost:8000/api"


def test_health():
    """Test health check"""
    print("🔍 Test health check...")
    response = requests.get("http://localhost:8000/health")
    print(f"   Status: {response.status_code}")
    print(f"   Response: {response.json()}")
    print()


def test_templates():
    """Test liste des templates"""
    print("🔍 Test liste des templates...")
    response = requests.get(f"{API_BASE}/templates/")
    print(f"   Status: {response.status_code}")
    templates = response.json()
    print(f"   Nombre de templates: {len(templates)}")
    for t in templates:
        print(f"   - {t['famille']}: {t['nb_composants']} composants")
    print()


def test_activites():
    """Test liste des activités"""
    print("🔍 Test liste des activités...")
    response = requests.get(f"{API_BASE}/activites/")
    print(f"   Status: {response.status_code}")
    activites = response.json()
    print(f"   Nombre d'activités: {len(activites)}")
    if activites:
        print(f"   Première activité: {activites[0]['nom']}")
    print()


def test_rpr_stats():
    """Test stats RPR"""
    print("🔍 Test stats RPR...")
    response = requests.get(f"{API_BASE}/rpr/stats")
    print(f"   Status: {response.status_code}")
    stats = response.json()
    print(f"   Total articles: {stats.get('total_articles', 0)}")
    print(f"   Articles vectorisés: {stats.get('articles_vectorises', 0)}")
    print(f"   Taux vectorisation: {stats.get('taux_vectorisation', 0)}%")
    print()


def test_recherche_rpr():
    """Test recherche RPR"""
    print("🔍 Test recherche RPR...")
    response = requests.post(
        f"{API_BASE}/rpr/rechercher",
        json={
            "query": "ordinateur portable",
            "top_k": 3,
            "mode": "semantique"
        }
    )
    print(f"   Status: {response.status_code}")
    result = response.json()
    print(f"   Résultats trouvés: {result.get('total', 0)}")
    if result.get('resultats'):
        print(f"   Premier résultat: {result['resultats'][0]['designation'][:60]}...")
    print()


def test_extraction_parametres():
    """Test extraction NLP"""
    print("🔍 Test extraction paramètres NLP...")
    response = requests.post(
        f"{API_BASE}/estimation/extraire-parametres",
        json={
            "description": "Formation de 30 jours pour 2 personnes avec 3 experts"
        }
    )
    print(f"   Status: {response.status_code}")
    result = response.json()
    print(f"   Paramètres extraits: {result.get('parametres_extraits', {})}")
    print(f"   Confiance: {result.get('confiance', 0)}")
    print(f"   Famille détectée: {result.get('famille_detectee', 'N/A')}")
    print()


def test_classification():
    """Test classification"""
    print("🔍 Test classification...")
    response = requests.post(
        f"{API_BASE}/estimation/classifier?description=Organiser une formation de 2 jours"
    )
    print(f"   Status: {response.status_code}")
    result = response.json()
    print(f"   Famille: {result.get('famille', 'N/A')}")
    print(f"   Confiance: {result.get('confiance', 0)}")
    print(f"   Méthode: {result.get('methode', 'N/A')}")
    print()


def test_estimation_complete():
    """Test estimation complète"""
    print("🔍 Test estimation complète...")
    response = requests.post(
        f"{API_BASE}/estimation/suggerer",
        json={
            "description_activite": "Organiser une formation de 2 jours pour 30 participants",
            "parametres": {
                "nombre_participants": 30,
                "nombre_jours": 2,
                "nombre_experts_encadrants": 3,
                "experts_etrangers": False,
                "nombre_experts_locaux": 3
            },
            "top_k_rpr": 3
        }
    )
    print(f"   Status: {response.status_code}")
    if response.status_code == 200:
        result = response.json()
        print(f"   Famille: {result.get('famille', 'N/A')}")
        print(f"   Composants: {len(result.get('composants', []))}")
        totaux = result.get('totaux', {})
        print(f"   Budget BI: {totaux.get('budget_bi_fcfa', 0):,.0f} FCFA")
        print(f"   Budget BS: {totaux.get('budget_bs_fcfa', 0):,.0f} FCFA")
        print(f"   Fourchette: {totaux.get('fourchette', 'N/A')}")
    else:
        print(f"   Erreur: {response.text}")
    print()


def run_all_tests():
    """Exécute tous les tests"""
    print("\n" + "="*60)
    print("  TESTS API - PTBA 2026")
    print("="*60 + "\n")
    
    try:
        test_health()
        test_templates()
        test_activites()
        test_rpr_stats()
        test_recherche_rpr()
        test_extraction_parametres()
        test_classification()
        test_estimation_complete()
        
        print("="*60)
        print("  ✅ TOUS LES TESTS TERMINÉS")
        print("="*60 + "\n")
        
    except requests.exceptions.ConnectionError:
        print("\n❌ ERREUR: Impossible de se connecter à l'API")
        print("   Assurez-vous que le serveur est démarré:")
        print("   python backend/main.py\n")
    except Exception as e:
        print(f"\n❌ ERREUR: {e}\n")


if __name__ == "__main__":
    run_all_tests()
