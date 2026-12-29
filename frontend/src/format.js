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

// Positive: days left. Negative: days past the due date.
export function daysLeft(loan) {
  const gap = (new Date(loan.due_date) - new Date()) / DAY;
  return gap < 0 ? -Math.ceil(-gap) : Math.ceil(gap);
}

export function dueLabel(loan) {
  const days = daysLeft(loan);
  if (days < 0) return `Date dépassée de ${count(-days, 'jour')}`;
  return days <= 1 ? 'Retour demain au plus tard' : `Retour dans ${days} jours`;
}

export const byDueDate = (a, b) => new Date(a.due_date) - new Date(b.due_date);

// A username may be an e-mail address: never show it in full
export const publicName = (username) => (username || 'Lecteur').split('@')[0];
export const fullName = (user) =>
  user.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : publicName(user.username);
