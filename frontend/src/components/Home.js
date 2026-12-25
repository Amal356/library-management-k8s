import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, categoryLabel, displayName, dueText, isOverdue, plural } from '../api';
import BookCard from './BookCard';
import Cover from './Cover';
import Icon from './Icon';
import { LoadError } from './Ui';
import '../styles/Home.css';

function Home({ user }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [books, loans, categories] = await Promise.all([
        api.get('/books', { params: { limit: 5 } }),
        api.get(`/loans/user/${user.id}`, { params: { status: 'active' } }),
        api.get('/categories')
      ]);
      setData({
        books: books.data.books,
        total: books.data.pagination.total,
        loans: [...loans.data].sort((a, b) => new Date(a.due_date) - new Date(b.due_date)),
        categories: categories.data
      });
    } catch {
      setFailed(true);
    }
  }, [user.id]);
  useEffect(() => { load(); }, [load]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/books?q=${encodeURIComponent(q)}` : '/books');
  };

  return (
    <>
      <section className="home-top">
        <div className="home-search">
          <h1>Bonjour {user.firstName || displayName(user.username)}, que voulez-vous lire ?</h1>
          <form className="searchbar" role="search" onSubmit={handleSearch}>
            <Icon name="search" />
            <input type="search" aria-label="Rechercher un livre" placeholder="Titre, auteur, ISBN"
              value={query} onChange={(e) => setQuery(e.target.value)} />
            <button type="submit" className="btn btn-primary">Rechercher</button>
          </form>
          {data && (
            <div className="home-cats">
              {data.categories.map((cat) => (
                <Link key={cat.id} to={`/books?category=${encodeURIComponent(cat.name)}`}>{categoryLabel(cat.name)}</Link>
              ))}
            </div>
          )}
        </div>

        {data && (
          <aside className="home-loans">
            <h2>{data.loans.length ? `${plural(data.loans.length, 'livre', 'livres')} chez vous` : 'Aucun livre chez vous'}</h2>
            {data.loans.length === 0 && <p>Choisissez un livre dans le catalogue : vous le gardez 14 jours.</p>}
            <ul>
              {data.loans.slice(0, 3).map((loan) => (
                <li key={loan.id}>
                  <Cover book={loan.book} className="cover-mini" />
                  <div>
                    <Link to={`/books/${loan.book_id}`}>{loan.book?.title || 'Livre inconnu'}</Link>
                    <span className={isOverdue(loan) ? 'late' : ''}>{dueText(loan)}</span>
                  </div>
                </li>
              ))}
            </ul>
            {data.loans.length > 0 && <Link to="/my-loans" className="btn btn-light">Gérer mes emprunts</Link>}
          </aside>
        )}
      </section>

      {failed && <LoadError text="La bibliothèque ne répond pas." onRetry={load} />}

      {data && data.books.length > 0 && (
        <section>
          <div className="section-head">
            <h2>Derniers livres ajoutés</h2>
            <Link to="/books">Voir les {data.total} livres</Link>
          </div>
          <div className="books-grid home-grid">
            {data.books.map((book) => <BookCard key={book.id} book={book} />)}
          </div>
        </section>
      )}
    </>
  );
}

export default Home;
