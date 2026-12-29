import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { searchBooks } from '../services/books';
import { loansOf } from '../services/loans';
import { useSession } from '../session';
import { byDueDate, count, daysLeft, publicName } from '../format';
import useRequest from '../useRequest';
import BookIndex from '../ui/BookIndex';
import ReturnCalendar from '../ui/ReturnCalendar';
import { Failure, Loading } from '../ui/States';

function summary(loans) {
  if (!loans.length) return "Vous n'avez aucun livre à rendre.";
  const late = loans.filter((loan) => daysLeft(loan) < 0).length;
  const base = `Vous avez ${count(loans.length, 'livre')} à rendre`;
  return late ? `${base}, dont ${late} après la date prévue.` : `${base}.`;
}

export default function Today() {
  const { user } = useSession();
  const navigate = useNavigate();
  const { data, error, reload } = useRequest(async () => {
    const [recent, loans] = await Promise.all([searchBooks({ limit: 4 }), loansOf(user.id, 'active')]);
    return { recent, loans: [...loans].sort(byDueDate) };
  }, [user.id]);

  function search(event) {
    event.preventDefault();
    const query = new FormData(event.currentTarget).get('q').trim();
    navigate(query ? `/books?q=${encodeURIComponent(query)}` : '/books');
  }

  if (error && !data) return <Failure title="La bibliothèque ne répond pas" onRetry={reload} />;
  if (!data) return <Loading>Chargement de votre page…</Loading>;

  return (
    <>
      <h1>Bonjour {user.firstName || publicName(user.username)}. {summary(data.loans)}</h1>
      {data.loans.length > 0 && <ReturnCalendar loans={data.loans} />}

      <form className="finder" role="search" onSubmit={search}>
        <input name="q" type="search" aria-label="Rechercher un livre" placeholder="Un titre, un auteur, un ISBN" />
        <button className="button" type="submit">Rechercher</button>
      </form>

      <div className="heading">
        <h2>Derniers livres arrivés</h2>
        <Link to="/books">Tout le catalogue ({data.recent.pagination.total})</Link>
      </div>
      <BookIndex books={data.recent.books} borrowedIds={data.loans.map((loan) => loan.book_id)} />
    </>
  );
}
