import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, categoryLabel, plural } from '../api';
import BookCard from './BookCard';
import Icon from './Icon';
import { LoadError } from './Ui';
import '../styles/BookList.css';

const LIMIT = 12;

// Search, category and page live in the URL: the browser's Back button keeps them
function BookList() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const [text, setText] = useState(q);
  const [categories, setCategories] = useState([]);
  const [result, setResult] = useState(null);
  const [failed, setFailed] = useState(false);
  const request = useRef(0);

  const update = useCallback((changes) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
      return next;
    }, { replace: 'q' in changes });
  }, [setParams]);

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data)).catch(() => {});
  }, []);

  useEffect(() => { setText(q); }, [q]);

  // Waits until typing stops before searching
  useEffect(() => {
    if (text.trim() === q) return undefined;
    const timer = setTimeout(() => update({ q: text.trim(), page: '' }), 300);
    return () => clearTimeout(timer);
  }, [text, q, update]);

  const load = useCallback(async () => {
    const current = ++request.current;
    setFailed(false);
    try {
      const { data } = await api.get('/books', {
        params: { page, limit: LIMIT, category: category || undefined, search: q || undefined }
      });
      if (current === request.current) setResult(data);
    } catch {
      if (current === request.current) setFailed(true);
    }
  }, [page, category, q]);
  useEffect(() => { load(); }, [load]);

  const { books = [], pagination = { total: 0, pages: 1 } } = result || {};

  return (
    <>
      <div className="catalogue-head">
        <h1>Catalogue</h1>
        <div className="searchbar" role="search">
          <Icon name="search" />
          <input type="search" aria-label="Rechercher dans le catalogue" placeholder="Titre, auteur, ISBN"
            value={text} onChange={(e) => setText(e.target.value)} />
        </div>
      </div>

      <div className="catalogue">
        <nav className="categories" aria-label="Catégories">
          <button type="button" aria-pressed={!category} onClick={() => update({ category: '', page: '' })}>Toutes</button>
          {categories.map((cat) => (
            <button type="button" key={cat.id} aria-pressed={category === cat.name}
              onClick={() => update({ category: cat.name, page: '' })}>
              {categoryLabel(cat.name)}
            </button>
          ))}
        </nav>

        <div className="results">
          {failed ? <LoadError text="Le catalogue ne répond pas." onRetry={load} /> : !result ? (
            <p className="loading" role="status">Chargement du catalogue…</p>
          ) : books.length === 0 ? (
            <div className="empty">
              <h2>{q ? `Aucun livre pour « ${q} »` : 'Aucun livre dans cette catégorie'}</h2>
              <p>{q ? "Vérifiez l'orthographe, ou cherchez par auteur." : 'Regardez les autres catégories du catalogue.'}</p>
              <button type="button" className="btn btn-primary" onClick={() => { setText(''); setParams({}); }}>
                Voir tout le catalogue
              </button>
            </div>
          ) : (
            <>
              <p className="results-count" role="status">
                {plural(pagination.total, 'livre', 'livres')}{q && ` pour « ${q} »`}
              </p>
              <div className="books-grid">
                {books.map((book) => <BookCard key={book.id} book={book} />)}
              </div>
              {pagination.pages > 1 && (
                <nav className="pagination" aria-label="Pages">
                  <button type="button" className="btn btn-quiet" disabled={page <= 1}
                    onClick={() => update({ page: String(page - 1) })}><Icon name="back" size={18} /> Précédent</button>
                  <span>Page {page} sur {pagination.pages}</span>
                  <button type="button" className="btn btn-quiet" disabled={page >= pagination.pages}
                    onClick={() => update({ page: String(page + 1) })}>Suivant <Icon name="next" size={18} /></button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}

export default BookList;
