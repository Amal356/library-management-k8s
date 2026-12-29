// user-service (MongoDB): accounts and reviews
import { call } from './http';

export const signIn = (credentials) =>
  call('post', '/users/login', { body: credentials, fallback: 'La connexion a échoué. Réessayez dans un instant.' });

export const signUp = (account) =>
  call('post', '/users/register', { body: account, fallback: "Le compte n'a pas pu être créé. Réessayez dans un instant." });

export const listUsers = () => call('get', '/users');

export const listReviews = (bookId) => call('get', `/reviews/book/${bookId}`);

export const publishReview = (bookId, rating, comment) =>
  call('post', '/reviews', { body: { bookId, rating, comment }, fallback: "Votre avis n'a pas été publié. Réessayez." });
