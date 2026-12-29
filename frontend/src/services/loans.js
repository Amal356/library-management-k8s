// loan-service (PostgreSQL loansdb): borrowing, returns, fines
import { call } from './http';

export const loansOf = (userId, status) => call('get', `/loans/user/${userId}`, { params: { status } });

export const borrow = (userId, bookId) =>
  call('post', '/loans', { body: { userId, bookId }, fallback: "L'emprunt n'a pas été enregistré. Réessayez." });

export const giveBack = (loanId) =>
  call('patch', `/loans/${loanId}/return`, { body: {}, fallback: "Le retour n'a pas été enregistré. Réessayez." });

export const extend = (loanId, days = 7) =>
  call('patch', `/loans/${loanId}/extend`, { body: { days }, fallback: "La prolongation n'a pas été enregistrée. Réessayez." });

export const activeLoans = () => call('get', '/loans', { params: { status: 'active', limit: 100 } });

export const overdueLoans = () => call('get', '/loans/status/overdue');

export const loanStats = () => call('get', '/loans/stats/summary');
