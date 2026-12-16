// Configuration API
const API_BASE = 'http://localhost:8000/api';

// État global
let currentActivites = [];
let currentFamille = null;
let currentParametres = {};

// Navigation
function showPage(pageName) {
    // Mettre à jour les liens de navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.dataset.page === pageName) {
            link.classList.add('active');
        }
    });

    // Afficher la page
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(`page-${pageName}`).classList.add('active');

    // Charger les données si nécessaire
    if (pageName === 'activites') {
        loadActivites();
    }
}

// Gestion des liens de navigation
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        showPage(link.dataset.page);
    });
});

// Chargement des activités
async function loadActivites() {
    const search = document.getElementById('search-input').value;
    const famille = document.getElementById('famille-filter').value;
    const statut = document.getElementById('statut-filter').value;

    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (famille) params.append('famille', famille);
    if (statut) params.append('statut', statut);

    try {
        const response = await fetch(`${API_BASE}/activites?${params}`);
        const activites = await response.json();
        currentActivites = activites;
        renderActivites(activites);
    } catch (error) {
        console.error('Erreur chargement activités:', error);
        document.getElementById('activites-list').innerHTML = 
            '<div class="loading">Erreur de chargement</div>';
    }
}

// Rendu de la liste des activités
function renderActivites(activites) {
    const container = document.getElementById('activites-list');

    if (activites.length === 0) {
        container.innerHTML = '<div class="loading">Aucune activité trouvée</div>';
        return;
    }

    container.innerHTML = activites.map(act => `
        <div class="activite-card" onclick="showActiviteDetail(${act.id})">
            <div class="activite-header">
                <div>
                    <div class="activite-title">${act.nom}</div>
                    <div class="activite-code">${act.code_activite || 'Sans code'}</div>
                </div>
            </div>
            <div class="activite-meta">
                <span class="badge badge-famille">${act.famille}</span>
                <span class="badge badge-${act.statut}">${formatStatut(act.statut)}</span>
            </div>
            ${act.prix_estime_bi || act.prix_reel_total ? `
                <div class="activite-prix">
                    ${act.prix_estime_bi ? `
                        <div class="prix-item">
                            <div class="prix-label">Estimé (BI)</div>
                            <div class="prix-value">${formatPrix(act.prix_estime_bi)} FCFA</div>
                        </div>
                    ` : ''}
                    ${act.prix_reel_total ? `
                        <div class="prix-item">
                            <div class="prix-label">Réel</div>
                            <div class="prix-value">${formatPrix(act.prix_reel_total)} FCFA</div>
                        </div>
                    ` : ''}
                </div>
            ` : ''}
        </div>
    `).join('');
}

// Détail d'une activité
async function showActiviteDetail(id) {
    try {
        const response = await fetch(`${API_BASE}/activites/${id}`);
        const activite = await response.json();

        const modalBody = document.getElementById('modal-body');
        modalBody.innerHTML = `
            <h2>${activite.nom}</h2>
            <p><strong>Code:</strong> ${activite.code_activite || 'N/A'}</p>
            <p><strong>Famille:</strong> ${activite.famille}</p>
            <p><strong>Statut:</strong> ${formatStatut(activite.statut)}</p>
            
            <h3 style="margin-top: 2rem;">Description</h3>
            <p>${activite.description}</p>

            ${activite.parametres_proposes ? `
                <h3 style="margin-top: 2rem;">Paramètres proposés</h3>
                <pre style="background: var(--gray-50); padding: 1rem; border-radius: 0.5rem; overflow-x: auto;">
${JSON.stringify(activite.parametres_proposes, null, 2)}</pre>
            ` : ''}

            ${activite.prix_estime_bi ? `
                <h3 style="margin-top: 2rem;">Estimation</h3>
                <p><strong>Budget BI:</strong> ${formatPrix(activite.prix_estime_bi)} FCFA</p>
                <p><strong>Budget BS:</strong> ${formatPrix(activite.prix_estime_bs)} FCFA</p>
            ` : ''}

            ${activite.prix_reel_total ? `
                <h3 style="margin-top: 2rem;">Données réelles</h3>
                <p><strong>Prix total:</strong> ${formatPrix(activite.prix_reel_total)} FCFA</p>
                ${activite.methode_calcul ? `<p><strong>Méthode:</strong> ${activite.methode_calcul}</p>` : ''}
                ${activite.commentaire ? `<p><strong>Commentaire:</strong> ${activite.commentaire}</p>` : ''}
            ` : ''}

            <div style="margin-top: 2rem; display: flex; gap: 1rem;">
                <button class="btn btn-secondary" onclick="closeModal()">Fermer</button>
                <button class="btn btn-primary" onclick="modifierActivite(${activite.id})">Modifier</button>
            </div>
        `;

        document.getElementById('modal-activite').classList.add('active');
    } catch (error) {
        console.error('Erreur chargement détail:', error);
        alert('Erreur lors du chargement des détails');
    }
}

// Fermer modal
function closeModal() {
    document.getElementById('modal-activite').classList.remove('active');
}

// Extraction automatique des paramètres
async function extraireParametres() {
    const description = document.getElementById('description-activite').value;
    if (!description) {
        alert('Veuillez saisir une description');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/estimation/extraire-parametres`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ description })
        });

        const result = await response.json();
        currentFamille = result.famille_detectee;
        currentParametres = result.parametres_extraits;

        // Afficher les paramètres
        const container = document.getElementById('parametres-container');
        container.innerHTML = Object.entries(currentParametres).map(([key, value]) => `
            <div class="parametre-item">
                <div class="parametre-label">${formatParametreLabel(key)}</div>
                <input type="text" class="input" value="${value}" 
                       onchange="currentParametres['${key}'] = this.value">
            </div>
        `).join('');

        document.getElementById('parametres-section').style.display = 'block';

        if (result.confiance < 0.7) {
            alert('⚠️ Extraction avec faible confiance. Vérifiez les paramètres.');
        }
    } catch (error) {
        console.error('Erreur extraction:', error);
        alert('Erreur lors de l\'extraction des paramètres');
    }
}

// Génération de l'estimation
document.getElementById('form-estimation').addEventListener('submit', async (e) => {
    e.preventDefault();

    const nom = document.getElementById('nom-activite').value;
    const description = document.getElementById('description-activite').value;

    try {
        // 1. Créer l'activité
        const createResponse = await fetch(`${API_BASE}/activites/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                nom,
                description,
                famille: currentFamille || 'Fonctionnement récurrent',
                parametres_proposes: currentParametres
            })
        });

        const activite = await createResponse.json();

        // 2. Générer l'estimation
        const estimationResponse = await fetch(`${API_BASE}/estimation/suggerer`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                description_activite: description,
                parametres: currentParametres,
                top_k_rpr: 3
            })
        });

        const estimation = await estimationResponse.json();

        // 3. Mettre à jour l'activité avec l'estimation
        await fetch(`${API_BASE}/activites/${activite.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                prix_estime_bi: estimation.totaux.budget_bi_fcfa,
                prix_estime_bs: estimation.totaux.budget_bs_fcfa,
                composants_proposes: { composants: estimation.composants }
            })
        });

        // 4. Afficher le résultat
        renderEstimation(estimation);
        document.getElementById('resultat-estimation').style.display = 'block';

        // Scroll vers le résultat
        document.getElementById('resultat-estimation').scrollIntoView({ behavior: 'smooth' });

    } catch (error) {
        console.error('Erreur génération estimation:', error);
        alert('Erreur lors de la génération de l\'estimation');
    }
});

// Rendu de l'estimation
function renderEstimation(estimation) {
    const content = document.getElementById('estimation-content');

    content.innerHTML = `
        <div class="estimation-header">
            <h4>Famille: ${estimation.famille}</h4>
            <p><strong>Description:</strong> ${estimation.description_activite}</p>
            ${estimation.parametres_manquants.length > 0 ? `
                <p style="color: var(--warning);">
                    ⚠️ Paramètres manquants: ${estimation.parametres_manquants.join(', ')}
                </p>
            ` : ''}
        </div>

        <h4>Composants budgétaires</h4>
        <table class="composants-table">
            <thead>
                <tr>
                    <th>Composant</th>
                    <th>Statut</th>
                    <th>Quantité</th>
                    <th>Budget BI</th>
                    <th>Budget BS</th>
                </tr>
            </thead>
            <tbody>
                ${estimation.composants.map(comp => `
                    <tr>
                        <td>
                            <strong>${comp.nom}</strong>
                            ${comp.notes ? `<br><small style="color: var(--gray-600);">${comp.notes}</small>` : ''}
                        </td>
                        <td>${formatStatutComposant(comp.statut)}</td>
                        <td>${comp.quantite ? comp.quantite.toFixed(0) : '—'}</td>
                        <td>${comp.budget_bi ? formatPrix(comp.budget_bi) : '—'}</td>
                        <td>${comp.budget_bs ? formatPrix(comp.budget_bs) : '—'}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>

        <div class="totaux-section">
            <h4>Total estimé</h4>
            <div class="fourchette">${estimation.totaux.fourchette}</div>
            ${estimation.totaux.note_amelioration ? `
                <p style="margin-top: 1rem; opacity: 0.9;">${estimation.totaux.note_amelioration}</p>
            ` : ''}
            ${estimation.totaux.note ? `
                <p style="margin-top: 0.5rem; opacity: 0.9;">${estimation.totaux.note}</p>
            ` : ''}
        </div>
    `;
}

// Recherche RPR
async function rechercherRPR() {
    const query = document.getElementById('rpr-search').value;
    if (!query) {
        alert('Veuillez saisir un terme de recherche');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/rpr/rechercher`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query, top_k: 10, mode: 'semantique' })
        });

        const result = await response.json();
        renderRPRResults(result.resultats);
    } catch (error) {
        console.error('Erreur recherche RPR:', error);
        alert('Erreur lors de la recherche');
    }
}

// Rendu des résultats RPR
function renderRPRResults(resultats) {
    const container = document.getElementById('rpr-results');

    if (resultats.length === 0) {
        container.innerHTML = '<div class="loading">Aucun résultat trouvé</div>';
        return;
    }

    container.innerHTML = resultats.map(art => `
        <div class="rpr-item">
            <div class="rpr-designation">${art.designation}</div>
            ${art.specifications ? `
                <div class="rpr-specs">${art.specifications}</div>
            ` : ''}
            <div class="rpr-prix">
                <div>
                    <strong>Prix BI:</strong> ${art.prix_bi ? formatPrix(art.prix_bi) : '—'} FCFA
                </div>
                <div>
                    <strong>Prix BS:</strong> ${art.prix_bs ? formatPrix(art.prix_bs) : '—'} FCFA
                </div>
                <div>
                    <strong>Unité:</strong> ${art.unite || '—'}
                </div>
                ${art.score_similarite ? `
                    <div>
                        <strong>Score:</strong> ${(art.score_similarite * 100).toFixed(1)}%
                    </div>
                ` : ''}
            </div>
        </div>
    `).join('');
}

// Utilitaires de formatage
function formatPrix(prix) {
    return new Intl.NumberFormat('fr-FR').format(Math.round(prix));
}

function formatStatut(statut) {
    const labels = {
        'brouillon': 'Brouillon',
        'en_cours': 'En cours',
        'valide': 'Validé',
        'soumis': 'Soumis'
    };
    return labels[statut] || statut;
}

function formatStatutComposant(statut) {
    const labels = {
        'rpr': '✅ RPR',
        'fixe': '📌 Fixe',
        'devis_requis': '⚠️ Devis',
        'rpr_vide': '❓ RPR vide'
    };
    return labels[statut] || statut;
}

function formatParametreLabel(key) {
    const labels = {
        'nombre_participants': 'Nombre de participants',
        'nombre_jours': 'Nombre de jours',
        'nombre_experts_encadrants': 'Nombre d\'experts',
        'experts_etrangers': 'Experts étrangers',
        'nombre_experts_locaux': 'Experts locaux',
        'nombre_experts_etrangers': 'Experts étrangers',
        'duree_mission_jours': 'Durée mission (jours)',
        'niveau_consultant': 'Niveau consultant',
        'type_consultant': 'Type consultant'
    };
    return labels[key] || key;
}

// Filtres
document.getElementById('search-input').addEventListener('input', debounce(loadActivites, 500));
document.getElementById('famille-filter').addEventListener('change', loadActivites);
document.getElementById('statut-filter').addEventListener('change', loadActivites);

// Debounce helper
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Chargement initial
loadActivites();
