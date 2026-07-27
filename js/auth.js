// Vérifie si l'utilisateur est connecté et possède le bon rôle
function checkAuth(roleRequis = null) {
    const token = getToken();
    const user = getUser();

    if (!token || !user) {
        window.location.href = 'login.html';
        return;
    }

    if (roleRequis && user.role !== roleRequis) {
        alert('Accès non autorisé à cette page.');
        redirectUserByRole(user.role);
    }
}

// Redirection automatique selon le rôle
function redirectUserByRole(role) {
    switch (role) {
        case 'etudiant':
            window.location.href = 'etudiant-dashboard.html';
            break;
        case 'admin':
            window.location.href = 'admin-dashboard.html';
            break;
        case 'examinateur':
            window.location.href = 'examinateur-dashboard.html';
            break;
        default:
            window.location.href = 'login.html';
    }
}

// Gestion de la déconnexion
function logout() {
    fetch(`${API_BASE_URL}/logout`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${getToken()}`,
            'Accept': 'application/json'
        }
    }).then(() => {
        localStorage.clear();
        window.location.href = 'login.html';
    });
}