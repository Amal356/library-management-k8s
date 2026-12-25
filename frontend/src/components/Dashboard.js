import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, displayName, dueText, formatDate, formatMoney, isOverdue, plural } from '../api';
import { LoadError } from './Ui';
import '../styles/Dashboard.css';

function Dashboard() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [bookStats, loanStats, loans, overdue, books, users] = await Promise.all([
        api.get('/books/stats/summary'),
        api.get('/loans/stats/summary'),
        api.get('/loans', { params: { status: 'active', limit: 100 } }),
        api.get('/loans/status/overdue'),
        api.get('/books', { params: { limit: 1000 } }),
        api.get('/users').catch(() => ({ data: [] })) // names only: the page works without them
      ]);
      setData({
        bookStats: bookStats.data,
        loanStats: loanStats.data,
        loans: [...loans.data].sort((a, b) => new Date(a.due_date) - new Date(b.due_date)),
        fines: Object.fromEntries(overdue.data.map((loan) => [loan.id, loan.current_fine])),
        titles: Object.fromEntries(books.data.books.map((book) => [book.id, book.title])),
        readers: Object.fromEntries(users.data.map((u) => [
          u._id, u.firstName ? `${u.firstName} ${u.lastName || ''}`.trim() : displayName(u.username)
        ]))
      });
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (failed) return <LoadError text="Les chiffres n'ont pas pu être chargés." onRetry={load} />;
  if (!data) return <p className="loading" role="status">Chargement des chiffres…</p>;

  const { bookStats, loanStats, loans, fines, titles, readers } = data;
  const copies = Number(bookStats.total_copies || 0);
  const out = Number(bookStats.borrowed_copies || 0);
  const late = Number(loanStats.overdue_loans || 0);
  const share = copies ? (out / copies) * 100 : 0;
  const duration = Number(loanStats.avg_loan_duration_days || 0);

  return (
    <>
      <h1>Gestion</h1>
      <div className="board">
        <section className="board-stock">
          <h2>{plural(out, 'exemplaire emprunté', 'exemplaires empruntés')} sur {copies}</h2>
          <div className="meter" role="img" aria-label={`${share.toFixed(0)} % des exemplaires sont empruntés`}>
            <span style={{ width: `${share}%` }} />
          </div>
          <dl className="figures">
            <div><dt>Titres</dt><dd>{bookStats.total_books}</dd></div>
            <div><dt>Auteurs</dt><dd>{bookStats.total_authors}</dd></div>
            <div><dt>Exemplaires en rayon</dt><dd>{bookStats.available_copies || 0}</dd></div>
          </dl>
        </section>
        <section className={`board-late ${late ? 'is-late' : ''}`}>
          <h2>{late ? `${plural(late, 'livre', 'livres')} en retard` : 'Aucun retard'}</h2>
          <dl className="figures">
            <div><dt>Amendes en cours</dt><dd>{formatMoney(loanStats.current_overdue_fines)}</dd></div>
            <div><dt>Amendes des livres rendus</dt><dd>{formatMoney(loanStats.total_fines_collected)}</dd></div>
          </dl>
        </section>
      </div>

      <div className="section-head">
        <h2>Emprunts en cours</h2>
        <p>
          {plural(Number(loanStats.total_loans), 'emprunt', 'emprunts')} depuis le début
          {duration > 0 && `, durée moyenne ${duration.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} jours`}
        </p>
      </div>
      {loans.length === 0 ? (
        <div className="empty"><h2>Tous les livres sont rendus</h2><p>Les prochains emprunts apparaîtront ici.</p></div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Livre</th><th>Lecteur</th><th>Emprunté le</th><th>Retour</th><th className="num">Amende</th></tr></thead>
            <tbody>
              {loans.map((loan) => (
                <tr key={loan.id}>
                  <td><Link to={`/books/${loan.book_id}`}>{titles[loan.book_id] || `Livre n° ${loan.book_id}`}</Link></td>
                  <td>{readers[loan.user_id] || 'Lecteur inconnu'}</td>
                  <td>{formatDate(loan.borrow_date)}</td>
                  <td><span className={`status ${isOverdue(loan) ? 'status-late' : ''}`}>{dueText(loan)}</span></td>
                  <td className="num">{fines[loan.id] ? formatMoney(fines[loan.id]) : 'Aucune'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default Dashboard;
