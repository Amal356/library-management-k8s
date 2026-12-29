// book-service (PostgreSQL booksdb): catalogue and stock
import { call } from './http';

export const searchBooks = ({ search, category, page = 1, limit = 12 } = {}) =>
  call('get', '/books', { params: { search: search || undefined, category: category || undefined, page, limit } });

export const getBook = (id) => call('get', `/books/${id}`);

export const listCategories = () => call('get', '/categories');

export const bookStats = () => call('get', '/books/stats/summary');
