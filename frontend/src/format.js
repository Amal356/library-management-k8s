const DAY = 86400000;

const CATEGORY_NAMES = {
  Fiction: 'Romans', Science: 'Sciences', History: 'Histoire', Technology: 'Technologie', Art: 'Art',
  Biography: 'Biographies', Philosophy: 'Philosophie', Poetry: 'Poésie', Children: 'Jeunesse', Education: 'Éducation'
};
const LANGUAGE_NAMES = { French: 'Français', English: 'Anglais', Arabic: 'Arabe' };

export const categoryName = (value) => CATEGORY_NAMES[value] || value || 'Autres';
export const languageName = (value) => LANGUAGE_NAMES[value] || value;

const letters = (text) =>
  text.normalize('NFD').replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase();

// Shelfmark printed on the label: category, first author's surname, year
export function shelfmark(book) {
  const surname = (book?.author || '').split(',')[0].trim().split(/\s+/).pop() || '';
  return [letters(categoryName(book?.category)), letters(surname), book?.publication_year || ''].filter(Boolean);
}

export const longDate = (value) =>
  new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

export const monthName = (value) => new Date(value).toLocaleDateString('fr-FR', { month: 'long' });

// PostgreSQL DECIMAL values arrive as strings, hence Number()
export const euros = (value) =>
  `${Number(value || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

export const count = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;

const midnight = (value) => new Date(value).setHours(0, 0, 0, 0);

// Days left are counted on the calendar (due today: 0).
// Late loans are negative and counted like the loan-service does for fines.
export function daysLeft(loan) {
  const late = (new Date() - new Date(loan.due_date)) / DAY;
  if (late > 0) return -Math.ceil(late);
  return Math.round((midnight(loan.due_date) - midnight(new Date())) / DAY);
}

export function dueLabel(loan) {
  const days = daysLeft(loan);
  if (days < 0) return `Date dépassée de ${count(-days, 'jour')}`;
  if (days === 0) return "Retour aujourd'hui";
  return days === 1 ? 'Retour demain' : `Retour dans ${days} jours`;
}

export const byDueDate = (a, b) => new Date(a.due_date) - new Date(b.due_date);

// A username may be an e-mail address: never show it in full
export const publicName = (username) => (username || 'Lecteur').split('@')[0];
export const fullName = (user) =>
  user.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : publicName(user.username);
