// URL de votre API Laravel
const API_BASE_URL = 'http://localhost:8000/api';
const STORAGE_BASE_URL = 'http://localhost:8000/storage';

// Helper pour récupérer le token stocké
function getToken() {
    return localStorage.getItem('access_token');
}

// Helper pour récupérer l'utilisateur connecté
function getUser() {
    return JSON.parse(localStorage.getItem('user_data'));
}