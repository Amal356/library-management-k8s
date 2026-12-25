import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || '';
export const api = axios.create({ baseURL: `${API_URL}/api` });

// Adds the JWT to every request once the user is signed in
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// The services answer in English: show the reader a clear French message
const ERRORS = {
  'Invalid credentials': 'E-mail ou mot de passe incorrect.',
  'Account is deactivated': 'Ce compte est désactivé.',
  'User already exists': "Cet e-mail ou ce nom d'utilisateur est déjà pris.",
  'Book is not available': "Il n'y a plus d'exemplaire disponible.",
  'You have already borrowed this book': 'Vous avez déjà emprunté ce livre.',
  'Loan has already been extended': 'Cet emprunt a déjà été prolongé.',
  'Loan is not active': 'Ce livre est déjà rendu.',
  'You have already reviewed this book': 'Vous avez déjà donné votre avis sur ce livre.',
  'Invalid token': 'Votre session a expiré. Reconnectez-vous.',
  'No token provided': 'Votre session a expiré. Reconnectez-vous.'
};
export const errorText = (error, fallback) =>
  ERRORS[error.response?.data?.error] || fallback;

const CATEGORIES = {
  Fiction: 'Romans', Science: 'Sciences', History: 'Histoire', Technology: 'Technologie',
  Art: 'Art', Biography: 'Biographies', Philosophy: 'Philosophie', Poetry: 'Poésie',
  Children: 'Jeunesse', Education: 'Éducation'
};
export const categoryLabel = (name) => CATEGORIES[name] || name || 'Autres';

const LANGUAGES = { French: 'Français', English: 'Anglais', Arabic: 'Arabe' };
export const languageLabel = (name) => LANGUAGES[name] || name;

export const formatDate = (value) =>
  new Date(value).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' });

// PostgreSQL DECIMAL values arrive as strings, hence Number()
export const formatMoney = (value) =>
  `${Number(value || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

export const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;

export const isOverdue = (loan) =>
  loan.status === 'active' && new Date(loan.due_date) < new Date();

export const dueText = (loan) => {
  const days = Math.ceil((new Date(loan.due_date) - new Date()) / 86400000);
  if (isOverdue(loan)) {
    const late = Math.ceil((new Date() - new Date(loan.due_date)) / 86400000);
    return `En retard de ${plural(late, 'jour', 'jours')}`;
  }
  return days <= 1 ? "À rendre d'ici demain" : `À rendre dans ${days} jours`;
};

// A username can be an e-mail address: never show it in full to other readers
export const displayName = (username) => (username || 'Lecteur').split('@')[0];
