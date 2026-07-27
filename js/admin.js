// Logique JavaScript pour l'espace admin

document.addEventListener('DOMContentLoaded', function() {
    checkAuth('admin');
    loadMonographies();
    loadExaminateurs();
    setupFilter();
    setupAttributionForm();
});

// Charger toutes les monographies
function loadMonographies() {
    fetch(`${API_BASE_URL}/monographies`, {
        headers: {
            'Authorization': `Bearer ${getToken()}`,
            'Accept': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        renderMonographies(data);
        updateStats(data);
    })
    .catch(error => {
        console.error('Erreur lors du chargement des monographies:', error);
        showError('Erreur lors du chargement des monographies.');
    });
}

// Charger la liste des examinateurs
function loadExaminateurs() {
    fetch(`${API_BASE_URL}/examinateurs`, {
        headers: {
            'Authorization': `Bearer ${getToken()}`,
            'Accept': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        populateExaminateurSelect(data);
    })
    .catch(error => {
        console.error('Erreur lors du chargement des examinateurs:', error);
    });
}

// Remplir le select des examinateurs
function populateExaminateurSelect(examinateurs) {
    const select = document.getElementById('examinateurSelect');
    select.innerHTML = '<option value="">Sélectionner un examinateur</option>';
    
    examinateurs.forEach(examinateur => {
        select.innerHTML += `
            <option value="${examinateur.id}">
                ${examinateur.nom} ${examinateur.prenom} (${examinateur.email})
            </option>
        `;
    });
}

// Afficher les monographies dans le tableau
function renderMonographies(monographies) {
    const tbody = document.getElementById('monographiesTableBody');
    tbody.innerHTML = '';

    if (monographies.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center">
                    Aucune monographie trouvée.
                </td>
            </tr>
        `;
        return;
    }

    monographies.forEach(monographie => {
        const statusBadge = getStatusBadge(monographie.statut);
        const evaluationInfo = getEvaluationInfo(monographie.evaluation);
        
        tbody.innerHTML += `
            <tr>
                <td>${monographie.etudiant.nom} ${monographie.etudiant.prenom}</td>
                <td>${monographie.etudiant.promo || '-'}</td>
                <td>${monographie.titre}</td>
                <td>${formatDate(monographie.date_depot)}</td>
                <td>${statusBadge}</td>
                <td>${monographie.examinateur ? 
                    `${monographie.examinateur.nom} ${monographie.examinateur.prenom}` : 
                    '<span class="text-muted">Non attribué</span>'}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-primary" onclick="openAttributionModal(${monographie.id})" 
                                ${monographie.examinateur ? 'disabled' : ''}>
                            <i class="bi bi-person-plus"></i> Attribuer
                        </button>
                        <button class="btn btn-sm btn-info" onclick="viewDetails(${monographie.id})">
                            <i class="bi bi-eye"></i> Voir
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });
}

// Obtenir le badge de statut
function getStatusBadge(statut) {
    const badges = {
        'soumis': '<span class="badge badge-soumis">Soumis</span>',
        'en_evaluation': '<span class="badge badge-en_evaluation">En évaluation</span>',
        'a_corriger': '<span class="badge badge-a_corriger">À corriger</span>',
        'evalue': '<span class="badge badge-evalue">Évalué</span>'
    };
    return badges[statut] || statut;
}

// Obtenir les informations d'évaluation
function getEvaluationInfo(evaluation) {
    if (!evaluation) {
        return '<span class="text-muted">En attente</span>';
    }
    return `
        <div>
            <strong>${evaluation.score_final}/20</strong><br>
            <small class="text-muted">${formatDate(evaluation.date_eval)}</small>
        </div>
    `;
}

// Mettre à jour les statistiques
function updateStats(monographies) {
    const total = monographies.length;
    const soumis = monographies.filter(m => m.statut === 'soumis').length;
    const enEvaluation = monographies.filter(m => m.statut === 'en_evaluation').length;
    const evalues = monographies.filter(m => m.statut === 'evalue').length;
    const aCorriger = monographies.filter(m => m.statut === 'a_corriger').length;

    document.getElementById('statTotal').textContent = total;
    document.getElementById('statSoumis').textContent = soumis;
    document.getElementById('statEnEvaluation').textContent = enEvaluation;
    document.getElementById('statEvalues').textContent = evalues;
    document.getElementById('statACorriger').textContent = aCorriger;
}

// Configurer le filtre par statut
function setupFilter() {
    const filterSelect = document.getElementById('statutFilter');
    filterSelect.addEventListener('change', function() {
        filterMonographies(this.value);
    });
}

// Filtrer les monographies par statut
function filterMonographies(statut) {
    fetch(`${API_BASE_URL}/monographies`, {
        headers: {
            'Authorization': `Bearer ${getToken()}`,
            'Accept': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        if (statut) {
            data = data.filter(m => m.statut === statut);
        }
        renderMonographies(data);
    })
    .catch(error => {
        console.error('Erreur lors du filtrage:', error);
    });
}

// Configurer le formulaire d'attribution
function setupAttributionForm() {
    const form = document.getElementById('attributionForm');
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        submitAttribution();
    });
}

// Ouvrir le modal d'attribution
function openAttributionModal(monographieId) {
    document.getElementById('monographieId').value = monographieId;
    
    // Récupérer les détails de la monographie
    fetch(`${API_BASE_URL}/monographies/${monographieId}`, {
        headers: {
            'Authorization': `Bearer ${getToken()}`,
            'Accept': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        document.getElementById('monographieInfo').innerHTML = `
            <strong>Étudiant:</strong> ${data.etudiant.nom} ${data.etudiant.prenom}<br>
            <strong>Titre:</strong> ${data.titre}<br>
            <strong>Date de dépôt:</strong> ${formatDate(data.date_depot)}
        `;
    })
    .catch(error => {
        console.error('Erreur lors du chargement des détails:', error);
    });
    
    const modal = new bootstrap.Modal(document.getElementById('attributionModal'));
    modal.show();
}

// Soumettre l'attribution d'examinateur
function submitAttribution() {
    const monographieId = document.getElementById('monographieId').value;
    const examinateurId = document.getElementById('examinateurSelect').value;
    
    if (!examinateurId) {
        showError('Veuillez sélectionner un examinateur.');
        return;
    }
    
    fetch(`${API_BASE_URL}/monographies/${monographieId}/attribuer`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${getToken()}`,
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            examinateur_id: examinateurId
        })
    })
    .then(response => response.json())
    .then(data => {
        showSuccess('Examinateur attribué avec succès!');
        
        // Fermer le modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('attributionModal'));
        modal.hide();
        
        // Réinitialiser le formulaire
        document.getElementById('attributionForm').reset();
        
        // Recharger les monographies
        loadMonographies();
    })
    .catch(error => {
        console.error('Erreur lors de l\'attribution:', error);
        showError('Erreur lors de l\'attribution de l\'examinateur.');
    });
}

// Voir les détails d'une monographie
function viewDetails(id) {
    fetch(`${API_BASE_URL}/monographies/${id}`, {
        headers: {
            'Authorization': `Bearer ${getToken()}`,
            'Accept': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        showDetailsModal(data);
    })
    .catch(error => {
        console.error('Erreur lors du chargement des détails:', error);
        showError('Erreur lors du chargement des détails.');
    });
}

// Afficher le modal de détails
function showDetailsModal(monographie) {
    document.getElementById('detailEtudiant').textContent = 
        `${monographie.etudiant.nom} ${monographie.etudiant.prenom} (${monographie.etudiant.promo || '-'})`;
    document.getElementById('detailTitre').textContent = monographie.titre;
    document.getElementById('detailResume').textContent = monographie.resume || 'Non renseigné';
    document.getElementById('detailDirecteur').textContent = monographie.nom_directeur || 'Non renseigné';
    document.getElementById('detailDateDepot').textContent = formatDate(monographie.date_depot);
    document.getElementById('detailStatut').innerHTML = getStatusBadge(monographie.statut);
    document.getElementById('detailExaminateur').textContent = monographie.examinateur ? 
        `${monographie.examinateur.nom} ${monographie.examinateur.prenom}` : 
        'Non attribué';
    
    // Afficher l'évaluation si disponible
    if (monographie.evaluation) {
        document.getElementById('detailEvaluation').classList.remove('d-none');
        document.getElementById('detailNote').textContent = `${monographie.evaluation.score_final}/20`;
        document.getElementById('detailDateEval').textContent = formatDate(monographie.evaluation.date_eval);
        document.getElementById('detailRemarques').textContent = monographie.evaluation.remarques || 'Aucune remarque';
        document.getElementById('detailExaminateurEval').textContent = 
            `${monographie.evaluation.examinateur.nom} ${monographie.evaluation.examinateur.prenom}`;
        
        // Afficher la grille d'évaluation
        const grilleHtml = renderGrille(monographie.evaluation.grille_json);
        document.getElementById('detailGrille').innerHTML = grilleHtml;
    } else {
        document.getElementById('detailEvaluation').classList.add('d-none');
    }
    
    const modal = new bootstrap.Modal(document.getElementById('detailsModal'));
    modal.show();
}

// Afficher la grille d'évaluation
function renderGrille(grille) {
    let html = '<ul class="list-group">';
    for (const [critere, note] of Object.entries(grille)) {
        html += `
            <li class="list-group-item d-flex justify-content-between align-items-center">
                ${formatCritere(critere)}
                <span class="badge bg-primary rounded-pill">${note}/20</span>
            </li>
        `;
    }
    html += '</ul>';
    return html;
}

// Formater le nom du critère
function formatCritere(critere) {
    return critere.charAt(0).toUpperCase() + critere.slice(1).replace(/_/g, ' ');
}

// Formater la date
function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

// Afficher un message de succès
function showSuccess(message) {
    const alertDiv = document.createElement('div');
    alertDiv.className = 'alert alert-success alert-dismissible fade show';
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    document.querySelector('.container').prepend(alertDiv);
    
    setTimeout(() => {
        alertDiv.remove();
    }, 5000);
}

// Afficher un message d'erreur
function showError(message) {
    const alertDiv = document.createElement('div');
    alertDiv.className = 'alert alert-danger alert-dismissible fade show';
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    document.querySelector('.container').prepend(alertDiv);
    
    setTimeout(() => {
        alertDiv.remove();
    }, 5000);
}
