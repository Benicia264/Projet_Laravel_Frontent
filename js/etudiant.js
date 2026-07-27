// Logique JavaScript pour l'espace étudiant

document.addEventListener('DOMContentLoaded', function() {
    checkAuth('etudiant');
    loadMonographies();
    setupFormSubmission();
    setupFileUpload();
});

// Charger les monographies de l'étudiant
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
                    Aucune monographie déposée.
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
                <td>${monographie.titre}</td>
                <td>${formatDate(monographie.date_depot)}</td>
                <td>${statusBadge}</td>
                <td>${monographie.examinateur ? 
                    `${monographie.examinateur.nom} ${monographie.examinateur.prenom}` : 
                    'Non attribué'}</td>
                <td>${evaluationInfo}</td>
                <td>
                    <button class="btn btn-sm btn-info" onclick="viewDetails(${monographie.id})">
                        <i class="bi bi-eye"></i> Voir
                    </button>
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
    const soumis = monographies.filter(m => m.statut === 'soumis').length;
    const enEvaluation = monographies.filter(m => m.statut === 'en_evaluation').length;
    const evalues = monographies.filter(m => m.statut === 'evalue').length;

    document.getElementById('statTotal').textContent = total;
    document.getElementById('statSoumis').textContent = soumis;
    document.getElementById('statEnEvaluation').textContent = enEvaluation;
    document.getElementById('statEvalues').textContent = evalues;
}

// Configurer la soumission du formulaire
function setupFormSubmission() {
    const form = document.getElementById('monographieForm');
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        submitMonographie();
    });
}

// Configurer l'upload de fichier
function setupFileUpload() {
    const fileInput = document.getElementById('pdfFile');
    const fileWrapper = document.querySelector('.file-upload-wrapper');
    
    fileWrapper.addEventListener('click', () => fileInput.click());
    
    fileWrapper.addEventListener('dragover', (e) => {
        e.preventDefault();
        fileWrapper.classList.add('dragover');
    });
    
    fileWrapper.addEventListener('dragleave', () => {
        fileWrapper.classList.remove('dragover');
    });
    
    fileWrapper.addEventListener('drop', (e) => {
        e.preventDefault();
        fileWrapper.classList.remove('dragover');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            fileInput.files = files;
            updateFileName(files[0]);
        }
    });
    
    fileInput.addEventListener('change', function() {
        if (this.files.length > 0) {
            updateFileName(this.files[0]);
        }
    });
}

// Mettre à jour le nom du fichier sélectionné
function updateFileName(file) {
    const fileNameDisplay = document.getElementById('fileNameDisplay');
    fileNameDisplay.textContent = file.name;
    fileNameDisplay.classList.remove('text-muted');
}

// Soumettre une nouvelle monographie
function submitMonographie() {
    const form = document.getElementById('monographieForm');
    const formData = new FormData();
    
    formData.append('titre', document.getElementById('titre').value);
    formData.append('resume', document.getElementById('resume').value);
    formData.append('nom_directeur', document.getElementById('nom_directeur').value);
    formData.append('pdf', document.getElementById('pdfFile').files[0]);
    
    fetch(`${API_BASE_URL}/monographies`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${getToken()}`,
            'Accept': 'application/json'
        },
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        showSuccess('Monographie déposée avec succès!');
        form.reset();
        document.getElementById('fileNameDisplay').textContent = 'Glissez-déposez votre fichier PDF ici ou cliquez pour sélectionner';
        document.getElementById('fileNameDisplay').classList.add('text-muted');
        
        // Fermer le modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('depositModal'));
        modal.hide();
        
        // Recharger les monographies
        loadMonographies();
    })
    .catch(error => {
        console.error('Erreur lors du dépôt:', error);
        showError('Erreur lors du dépôt de la monographie.');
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
