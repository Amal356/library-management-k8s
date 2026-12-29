import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getBook } from '../services/books';
import { borrow, loansOf } from '../services/loans';
import { useSession } from '../session';
import { categoryName, languageName, longDate } from '../format';
import useRequest from '../useRequest';
import { useNotice } from '../ui/Notice';
import Reviews from '../ui/Reviews';
import Shelfmark from '../ui/Shelfmark';
import Stock from '../ui/Stock';
import { Empty, Failure, Loading } from '../ui/States';

export default function BookSheet() {
  const { id } = useParams();
  const { user } = useSession();
  const notify = useNotice();
  const [step, setStep] = useState('idle'); // idle, sending, stamped

  const { data, error, reload } = useRequest(async () => {
    const [book, loans] = await Promise.all([getBook(id), loansOf(user.id, 'active').catch(() => [])]);
    return { book, loan: loans.find((loan) => loan.book_id === book.id) };
  }, [id, user.id]);

  async function handleBorrow() {
    setStep('sending');
    try {
      await borrow(user.id, data.book.id);
      setStep('stamped');
    } catch (problem) {
      notify(problem.message, true);
      setStep('idle');
    }
    await reload();
  }

  if (error?.status === 404) {
    return (
      <Empty title="Ce livre n'est pas dans le catalogue" text="Il a peut-être été retiré.">
        <Link className="button" to="/books">Voir le catalogue</Link>
      </Empty>
    );
  }
  if (error && !data) return <Failure title="Ce livre n'a pas pu être chargé" onRetry={reload} />;
  if (!data) return <Loading>Chargement du livre…</Loading>;

  const { book, loan } = data;
  const details = {
    Catégorie: book.category && <Link to={`/books?category=${encodeURIComponent(book.category)}`}>{categoryName(book.category)}</Link>,
    Éditeur: book.publisher,
    Année: book.publication_year,
    Pages: book.pages,
    Langue: languageName(book.language),
    ISBN: book.isbn,
    Emplacement: book.location
  };

  return (
    <>
      <article className="sheet">
        <div className="sheet-label">
          <Shelfmark book={book} large />
          {loan && (
            <p className={step === 'stamped' ? 'stamp stamp-new' : 'stamp'} role="status">
              À rendre le <strong>{longDate(loan.due_date)}</strong>
            </p>
          )}
        </div>
        <div className="sheet-text">
          <h1>{book.title}</h1>
          <p className="sheet-author">{book.author}</p>
          {book.description && <p className="sheet-summary">{book.description}</p>}
          <div className="sheet-action">
            {loan ? (
              <Link className="button" to="/my-loans">Voir mes emprunts</Link>
            ) : (
              <button type="button" className="button" onClick={handleBorrow} disabled={!book.available || step === 'sending'}>
                {step === 'sending' ? 'Emprunt en cours…' : 'Emprunter pour 14 jours'}
              </button>
            )}
            <Stock available={book.available} quantity={book.quantity} />
          </div>
          <table className="details">
            <tbody>
              {Object.entries(details).filter(([, value]) => value).map(([name, value]) => (
                <tr key={name}><th scope="row">{name}</th><td>{value}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
      <Reviews bookId={book.id} />
    </>
  );
}
