import axios from 'axios';

// One entry point: nginx sends /api/* to the right microservice
const http = axios.create({ baseURL: `${process.env.REACT_APP_API_URL || ''}/api` });

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// The microservices answer in English, the reader sees French
const MESSAGES = {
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

// Every call returns the body, or throws an Error whose message can be displayed
export async function call(method, url, { body, params, fallback } = {}) {
  try {
    const response = await http.request({ method, url, data: body, params });
    return response.data;
  } catch (cause) {
    const error = new Error(
      MESSAGES[cause.response?.data?.error] || fallback || "Le serveur n'a pas répondu. Réessayez."
    );
    error.status = cause.response?.status;
    throw error;
  }
}
