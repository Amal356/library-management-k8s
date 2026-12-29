import React from 'react';
import { Link } from 'react-router-dom';
import { bookStats, searchBooks } from '../services/books';
import { activeLoans, loanStats, overdueLoans } from '../services/loans';
import { listUsers } from '../services/users';
import { byDueDate, categoryName, count, daysLeft, dueLabel, euros, fullName, longDate } from '../format';
import useRequest from '../useRequest';
import { Empty, Failure, Loading } from '../ui/States';

// Adds up the stock of each category from the book list
function stockByCategory(books) {
  const totals = {};
  books.forEach(({ category, quantity, available }) => {
    const line = totals[category] || (totals[category] = { quantity: 0, out: 0 });
    line.quantity += quantity;
    line.out += quantity - available;
  });
  return Object.entries(totals).sort(([, a], [, b]) => b.quantity - a.quantity);
}

async function loadManagement() {
  const [stock, lending, loans, overdue, catalogue, users] = await Promise.all([
    bookStats(), loanStats(), activeLoans(), overdueLoans(), searchBooks({ limit: 1000 }),
    listUsers().catch(() => []) // only used for names
  ]);
  return {
    stock,
    lending,
    loans: [...loans].sort(byDueDate),
    fines: new Map(overdue.map((loan) => [loan.id, loan.current_fine])),
    books: new Map(catalogue.books.map((book) => [book.id, book.title])),
    readers: new Map(users.map((user) => [user._id, fullName(user)])),
    categories: stockByCategory(catalogue.books)
  };
}

export default function Management() {
  const { data, error, reload } = useRequest(loadManagement, []);
  if (error && !data) return <Failure title="Les chiffres n'ont pas pu être chargés" onRetry={reload} />;
  if (!data) return <Loading>Chargement des chiffres…</Loading>;

  const { stock, lending, loans, fines, books, readers, categories } = data;
  const out = Number(stock.borrowed_copies || 0);
  const late = Number(lending.overdue_loans || 0);
  const largest = Math.max(1, ...categories.map(([, line]) => line.quantity));

  return (
    <>
      <h1>
        {count(out, 'exemplaire')} {out > 1 ? 'sont sortis' : 'est sorti'} sur {stock.total_copies || 0},{' '}
        {late ? `dont ${late} après la date prévue.` : 'tous dans les temps.'}
      </h1>

      <div className="heading"><h2>Livres à récupérer</h2><p>{count(Number(lending.total_loans), 'emprunt')} depuis l'ouverture</p></div>
      {loans.length ? (
        <div className="scroll">
          <table className="grid">
            <thead><tr><th>Titre</th><th>Lecteur</th><th>À rendre le</th><th>Situation</th><th className="right">Amende</th></tr></thead>
            <tbody>
              {loans.map((loan) => (
                <tr key={loan.id} className={daysLeft(loan) < 0 ? 'row-late' : ''}>
                  <td><Link to={`/books/${loan.book_id}`}>{books.get(loan.book_id) || `Livre n° ${loan.book_id}`}</Link></td>
                  <td>{readers.get(loan.user_id) || 'Lecteur inconnu'}</td>
                  <td>{longDate(loan.due_date)}</td>
                  <td>{dueLabel(loan)}</td>
                  <td className="right">{fines.has(loan.id) ? euros(fines.get(loan.id)) : 'Aucune'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty title="Tous les livres sont rendus" text="Les prochains emprunts apparaîtront ici." />}

      <div className="management">
        <section>
          <h2>Exemplaires par catégorie</h2>
          <ul className="bars">
            {categories.map(([category, line]) => (
              <li key={category}>
                <span>{categoryName(category)}</span>
                <span className="bar" style={{ width: `${(line.quantity / largest) * 100}%` }} aria-hidden="true">
                  <i style={{ width: `${(line.out / line.quantity) * 100}%` }} />
                </span>
                <span>{line.quantity}{line.out > 0 && `, dont ${line.out} ${line.out > 1 ? 'sortis' : 'sorti'}`}</span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Amendes</h2>
          <table className="details">
            <tbody>
              <tr><th scope="row">Livres rendus</th><td>{euros(lending.total_fines_collected)}</td></tr>
              <tr><th scope="row">Retards en cours</th><td>{euros(lending.current_overdue_fines)}</td></tr>
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
