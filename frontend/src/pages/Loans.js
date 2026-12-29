import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { extend, giveBack, loansOf } from '../services/loans';
import { useSession } from '../session';
import { byDueDate, daysLeft, dueLabel, euros, longDate, monthName } from '../format';
import useRequest from '../useRequest';
import { useNotice } from '../ui/Notice';
import { Empty, Failure, Loading } from '../ui/States';

const titleOf = (loan) => loan.book?.title || 'Livre inconnu';

// Each action asks for a confirmation inside its own row
function ActiveLoan({ loan, onDone }) {
  const notify = useNotice();
  const [asking, setAsking] = useState(null); // 'return' or 'extend'
  const [busy, setBusy] = useState(false);
  const fine = Number(loan.current_fine || 0);

  async function confirm() {
    setBusy(true);
    try {
      if (asking === 'return') {
        const closed = await giveBack(loan.id);
        const paid = Number(closed.fine_amount);
        notify(`« ${titleOf(loan)} » est rendu.${paid > 0 ? ` Amende : ${euros(paid)}.` : ''}`);
      } else {
        const longer = await extend(loan.id);
        notify(`« ${titleOf(loan)} » est à rendre le ${longDate(longer.due_date)}.`);
      }
    } catch (error) {
      notify(error.message, true);
    }
    await onDone();
    setBusy(false);
    setAsking(null);
  }

  return (
    <li className={daysLeft(loan) < 0 ? 'due due-late' : 'due'}>
      <time dateTime={loan.due_date}><b>{new Date(loan.due_date).getDate()}</b>{monthName(loan.due_date)}</time>
      <div className="due-book">
        <Link to={`/books/${loan.book_id}`}>{titleOf(loan)}</Link>
        <span>{loan.book?.author}</span>
        <span>Emprunté le {longDate(loan.borrow_date)}{loan.extended && ', prolongé une fois'}</span>
      </div>
      {asking ? (
        <div className="due-actions">
          <p>{asking === 'extend' ? 'Prolonger de 7 jours ? Possible une seule fois.'
            : fine > 0 ? `Rendre ce livre et enregistrer ${euros(fine)} d'amende ?` : 'Rendre ce livre ?'}</p>
          {/* Cancel comes first: a double click on "Rendre" can never confirm */}
          <button type="button" className="button button-plain" onClick={() => setAsking(null)} disabled={busy}>Annuler</button>
          <button type="button" className="button" onClick={confirm} disabled={busy}>
            {busy ? 'Un instant…' : asking === 'return' ? 'Confirmer le retour' : 'Confirmer'}
          </button>
        </div>
      ) : (
        <div className="due-actions">
          <p>{dueLabel(loan)}{fine > 0 && `, amende de ${euros(fine)}`}</p>
          <button type="button" className="button" onClick={() => setAsking('return')}>Rendre</button>
          {!loan.extended && <button type="button" className="button button-plain" onClick={() => setAsking('extend')}>Prolonger</button>}
        </div>
      )}
    </li>
  );
}

export default function Loans() {
  const { user } = useSession();
  const { data: loans, error, reload } = useRequest(() => loansOf(user.id), [user.id]);

  if (error && !loans) return <Failure title="Vos emprunts n'ont pas pu être chargés" onRetry={reload} />;
  if (!loans) return <Loading>Chargement de vos emprunts…</Loading>;

  const active = loans.filter((loan) => loan.status === 'active').sort(byDueDate);
  const returned = loans.filter((loan) => loan.status === 'returned');

  return (
    <>
      <h1>Mes emprunts</h1>
      {active.length ? (
        <ul className="due-list">{active.map((loan) => <ActiveLoan key={loan.id} loan={loan} onDone={reload} />)}</ul>
      ) : (
        <Empty title="Vous n'avez aucun livre à rendre" text="Un livre emprunté apparaît ici avec sa date de retour.">
          <Link className="button" to="/books">Choisir un livre</Link>
        </Empty>
      )}

      {returned.length > 0 && (
        <section className="history">
          <h2>Livres déjà rendus</h2>
          <div className="scroll">
            <table className="grid">
              <thead><tr><th>Titre</th><th>Emprunté le</th><th>Rendu le</th><th className="right">Amende</th></tr></thead>
              <tbody>
                {returned.map((loan) => (
                  <tr key={loan.id}>
                    <td><Link to={`/books/${loan.book_id}`}>{titleOf(loan)}</Link></td>
                    <td>{longDate(loan.borrow_date)}</td>
                    <td>{longDate(loan.return_date)}</td>
                    <td className="right">{Number(loan.fine_amount) > 0 ? euros(loan.fine_amount) : 'Aucune'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
