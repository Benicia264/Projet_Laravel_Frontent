// Logique JavaScript pour l'espace examinateur

document.addEventListener('DOMContentLoaded', function() {
    checkAuth('examinateur');
    loadMonographies();
});

// Charger les monographies assignées à l'examinateur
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
        showError('Erreur lors du chargement de vos monographies.');
    });
}

// Afficher les monographies dans le tableau
function renderMonographies(monographies) {
    const tbody = document.getElementById('monographiesTableBody');
    tbody.innerHTML = '';

    if (monographies.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    Aucune monographie ne vous a été attribuée.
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
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-success" onclick="downloadPDF(${monographie.id})">
                            <i class="bi bi-download"></i> PDF
                        </button>
                        <button class="btn btn-sm btn-primary" onclick="openEvaluationForm(${monographie.id})"
                                ${monographie.evaluation ? 'disabled' : ''}>
                            <i class="bi bi-pencil"></i> Évaluer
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
            <strong>Note: ${evaluation.score_final}/20</strong><br>
            <small class="text-muted">${formatDate(evaluation.date_eval)}</small>
        </div>
    `;
}

// Mettre à jour les statistiques
function updateStats(monographies) {
    const total = monographies.length;
    const enEvaluation = monographies.filter(m => m.statut === 'en_evaluation').length;
    const evalues = monographies.filter(m => m.statut === 'evalue').length;
    const aCorriger = monographies.filter(m => m.statut === 'a_corriger').length;

    document.getElementById('statTotal').textContent = total;
    document.getElementById('statEnEvaluation').textContent = enEvaluation;
    document.getElementById('statEvalues').textContent = evalues;
    document.getElementById('statACorriger').textContent = aCorriger;
}

// Télécharger le PDF
function downloadPDF(monographieId) {
    fetch(`${API_BASE_URL}/monographies/${monographieId}`, {
        headers: {
            'Authorization': `Bearer ${getToken()}`,
            'Accept': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.chemin_pdf) {
            const pdfUrl = `${STORAGE_BASE_URL}/${data.chemin_pdf}`;
            window.open(pdfUrl, '_blank');
        } else {
            showError('Fichier PDF non disponible.');
        }
    })
    .catch(error => {
        console.error('Erreur lors du téléchargement:', error);
        showError('Erreur lors du téléchargement du PDF.');
    });
}

// Ouvrir le formulaire d'évaluation
function openEvaluationForm(monographieId) {
    // Récupérer les détails de la monographie
    fetch(`${API_BASE_URL}/monographies/${monographieId}`, {
        headers: {
            'Authorization': `Bearer ${getToken()}`,
            'Accept': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        document.getElementById('evalMonographieId').value = monographieId;
        document.getElementById('evalMonographieInfo').innerHTML = `
            <strong>Étudiant:</strong> ${data.etudiant.nom} ${data.etudiant.prenom}<br>
            <strong>Titre:</strong> ${data.titre}<br>
            <strong>Résumé:</strong> ${data.resume || 'Non renseigné'}
        `;
        
        // Réinitialiser le formulaire
        document.getElementById('evaluationForm').reset();
        document.getElementById('scoreFinalDisplay').textContent = '0/20';
        
        // Réinitialiser les sliders
        document.querySelectorAll('.evaluation-range').forEach(slider => {
            slider.value = 10;
            updateRangeValue(slider);
        });
        
        const modal = new bootstrap.Modal(document.getElementById('evaluationModal'));
        modal.show();
    })
    .catch(error => {
        console.error('Erreur lors du chargement des détails:', error);
        showError('Erreur lors du chargement des détails.');
    });
}

// Configurer les sliders d'évaluation
document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.evaluation-range').forEach(slider => {
        slider.addEventListener('input', function() {
            updateRangeValue(this);
            calculateTotalScore();
        });
    });
});

// Mettre à jour la valeur affichée pour un slider
function updateRangeValue(slider) {
    const valueDisplay = document.getElementById(`${slider.id}Value`);
    if (valueDisplay) {
        valueDisplay.textContent = `${slider.value}/20`;
    }
}

// Calculer le score total
function calculateTotalScore() {
    const sliders = document.querySelectorAll('.evaluation-range');
    let total = 0;
    let count = 0;
    
    sliders.forEach(slider => {
        total += parseInt(slider.value);
        count++;
    });
    
    const average = count > 0 ? (total / count).toFixed(2) : 0;
    document.getElementById('scoreFinalDisplay').textContent = `${average}/20`;
    document.getElementById('scoreFinal').value = average;
}

// Soumettre l'évaluation
function submitEvaluation() {
    const monographieId = document.getElementById('evalMonographieId').value;
    const remarques = document.getElementById('remarques').value;
    const scoreFinal = document.getElementById('scoreFinal').value;
    
    // Construire la grille JSON
    const grilleJson = {};
    document.querySelectorAll('.evaluation-range').forEach(slider => {
        grilleJson[slider.id] = parseInt(slider.value);
    });
    
    fetch(`${API_BASE_URL}/monographies/${monographieId}/evaluer`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${getToken()}`,
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            grille_json: grilleJson,
            score_final: scoreFinal,
            remarques: remarques
        })
    })
    .then(response => response.json())
    .then(data => {
        showSuccess('Évaluation enregistrée avec succès!');
        
        // Fermer le modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('evaluationModal'));
        modal.hide();
        
        // Recharger les monographies
        loadMonographies();
    })
    .catch(error => {
        console.error('Erreur lors de l\'évaluation:', error);
        showError('Erreur lors de l\'enregistrement de l\'évaluation.');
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
    
    // Afficher l'évaluation si disponible
    if (monographie.evaluation) {
        document.getElementById('detailEvaluation').classList.remove('d-none');
        document.getElementById('detailNote').textContent = `${monographie.evaluation.score_final}/20`;
        document.getElementById('detailDateEval').textContent = formatDate(monographie.evaluation.date_eval);
        document.getElementById('detailRemarques').textContent = monographie.evaluation.remarques || 'Aucune remarque';
        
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
