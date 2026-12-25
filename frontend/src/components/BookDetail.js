import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, categoryLabel, dueText, errorText, languageLabel, plural } from '../api';
import Cover from './Cover';
import Icon from './Icon';
import Reviews from './Reviews';
import { LoadError, useToast } from './Ui';
import '../styles/BookDetail.css';

function BookDetail({ user }) {
  const { id } = useParams();
  const toast = useToast();
  const [book, setBook] = useState(null);
  const [loan, setLoan] = useState(null);
  const [status, setStatus] = useState('loading');
  const [borrowing, setBorrowing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [bookRes, loansRes] = await Promise.all([
        api.get(`/books/${id}`),
        api.get(`/loans/user/${user.id}`, { params: { status: 'active' } }).catch(() => ({ data: [] }))
      ]);
      setBook(bookRes.data);
      setLoan(loansRes.data.find((item) => item.book_id === bookRes.data.id) || null);
      setStatus('ready');
    } catch (error) {
      setStatus(error.response?.status === 404 ? 'missing' : 'failed');
    }
  }, [id, user.id]);
  useEffect(() => { setStatus('loading'); load(); }, [load]);

  const handleBorrow = async () => {
    setBorrowing(true);
    try {
      await api.post('/loans', { userId: user.id, bookId: book.id });
      toast(`« ${book.title} » est à vous pour 14 jours.`);
    } catch (error) {
      toast(errorText(error, "L'emprunt n'a pas été enregistré. Réessayez."), 'error');
    }
    await load();
    setBorrowing(false);
  };

  if (status === 'loading') return <p className="loading" role="status">Chargement du livre…</p>;
  if (status === 'failed') return <LoadError text="Ce livre n'a pas pu être chargé." onRetry={load} />;
  if (status === 'missing') {
    return (
      <div className="empty">
        <h2>Ce livre n'est pas dans le catalogue</h2>
        <p>Il a peut-être été retiré.</p>
        <Link to="/books" className="btn btn-primary">Voir le catalogue</Link>
      </div>
    );
  }

  const facts = [
    ['Éditeur', book.publisher], ['Année', book.publication_year], ['Pages', book.pages],
    ['Langue', languageLabel(book.language)], ['ISBN', book.isbn], ['Emplacement', book.location]
  ].filter(([, value]) => value);

  return (
    <>
      <Link to="/books" className="back"><Icon name="back" size={18} /> Catalogue</Link>
      <article className="detail">
        <Cover book={book} className="cover-large" />
        <div className="detail-main">
          <h1>{book.title}</h1>
          <p className="detail-author">{book.author}</p>
          {book.category && (
            <Link className="detail-cat" to={`/books?category=${encodeURIComponent(book.category)}`}>
              {categoryLabel(book.category)}
            </Link>
          )}
          {book.description && <p className="detail-text">{book.description}</p>}
          <dl className="facts">
            {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </div>
        <aside className="borrow">
          {loan ? (
            <>
              <h2>Ce livre est chez vous</h2>
              <p>{dueText(loan)}.</p>
              <Link to="/my-loans" className="btn btn-primary btn-wide">Gérer mes emprunts</Link>
            </>
          ) : book.available > 0 ? (
            <>
              <h2>{plural(book.available, 'exemplaire disponible', 'exemplaires disponibles')}</h2>
              <p>Sur {book.quantity} au total. Vous le gardez 14 jours, et vous pouvez prolonger une fois de 7 jours.</p>
              <button type="button" className="btn btn-primary btn-wide" onClick={handleBorrow} disabled={borrowing}>
                {borrowing ? 'Emprunt en cours…' : 'Emprunter'}
              </button>
            </>
          ) : (
            <>
              <h2>Tous les exemplaires sont empruntés</h2>
              <p>Revenez dans quelques jours, ou choisissez un livre proche.</p>
              <Link to={`/books?category=${encodeURIComponent(book.category || '')}`} className="btn btn-quiet btn-wide">
                Voir la même catégorie
              </Link>
            </>
          )}
        </aside>
      </article>
      <Reviews bookId={book.id} />
    </>
  );
}

export default BookDetail;
