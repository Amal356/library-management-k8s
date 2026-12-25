import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, dueText, errorText, formatDate, formatMoney, isOverdue } from '../api';
import Cover from './Cover';
import { ConfirmDialog, LoadError, useToast } from './Ui';
import '../styles/MyLoans.css';

const TABS = [['active', 'En cours'], ['returned', 'Rendus'], ['', 'Tous']];

function MyLoans({ user }) {
  const toast = useToast();
  const [filter, setFilter] = useState('active');
  const [loans, setLoans] = useState(null);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(null); // { type: 'return' | 'extend', loan }
  const [busy, setBusy] = useState(false);
  const request = useRef(0);

  const load = useCallback(async () => {
    const current = ++request.current;
    setFailed(false);
    try {
      const { data } = await api.get(`/loans/user/${user.id}`);
      if (current === request.current) setLoans(data);
    } catch {
      if (current === request.current) setFailed(true);
    }
  }, [user.id]);
  useEffect(() => { load(); }, [load]);

  const handleConfirm = async () => {
    const { type, loan } = pending;
    const title = loan.book?.title || 'Le livre';
    setBusy(true);
    try {
      if (type === 'return') {
        const { data } = await api.patch(`/loans/${loan.id}/return`, {});
        toast(Number(data.fine_amount) > 0
          ? `« ${title} » est rendu. Amende : ${formatMoney(data.fine_amount)}.`
          : `« ${title} » est rendu.`);
      } else {
        const { data } = await api.patch(`/loans/${loan.id}/extend`, { days: 7 });
        toast(`« ${title} » est prolongé jusqu'au ${formatDate(data.due_date)}.`);
      }
      await load();
    } catch (error) {
      toast(errorText(error, "L'opération n'a pas abouti. Réessayez."), 'error');
    }
    setBusy(false);
    setPending(null);
  };

  const count = (status) => (loans || []).filter((loan) => !status || loan.status === status).length;
  const shown = (loans || []).filter((loan) => !filter || loan.status === filter);

  return (
    <>
      <h1>Mes emprunts</h1>
      <div className="tabs" role="group" aria-label="Filtrer les emprunts">
        {TABS.map(([value, label]) => (
          <button type="button" key={label} aria-pressed={filter === value} onClick={() => setFilter(value)}>
            {label}{loans && <span>{count(value)}</span>}
          </button>
        ))}
      </div>

      {failed ? <LoadError text="Vos emprunts n'ont pas pu être chargés." onRetry={load} /> : !loans ? (
        <p className="loading" role="status">Chargement de vos emprunts…</p>
      ) : shown.length === 0 ? (
        <div className="empty">
          <h2>{filter === 'active' ? "Vous n'avez aucun livre en ce moment" : filter === 'returned' ? "Vous n'avez encore rendu aucun livre" : "Vous n'avez encore rien emprunté"}</h2>
          <p>Vos emprunts apparaîtront ici avec leur date de retour.</p>
          <Link to="/books" className="btn btn-primary">Choisir un livre</Link>
        </div>
      ) : (
        <ul className="loans">
          {shown.map((loan) => {
            const late = isOverdue(loan);
            const fine = Number(loan.current_fine || loan.fine_amount || 0);
            return (
              <li key={loan.id} className="loan">
                <Cover book={loan.book} className="cover-small" />
                <div className="loan-info">
                  <h2><Link to={`/books/${loan.book_id}`}>{loan.book?.title || 'Livre inconnu'}</Link></h2>
                  <p>{loan.book?.author}</p>
                  <dl>
                    <div><dt>Emprunté le</dt><dd>{formatDate(loan.borrow_date)}</dd></div>
                    <div><dt>À rendre avant le</dt><dd>{formatDate(loan.due_date)}{loan.extended && ' (prolongé)'}</dd></div>
                    {loan.return_date && <div><dt>Rendu le</dt><dd>{formatDate(loan.return_date)}</dd></div>}
                  </dl>
                </div>
                <div className="loan-side">
                  <span className={`status ${loan.status === 'returned' ? 'status-done' : late ? 'status-late' : ''}`}>
                    {loan.status === 'returned' ? 'Rendu' : dueText(loan)}
                  </span>
                  {fine > 0 && <span className="fine">Amende : {formatMoney(fine)}</span>}
                  {loan.status === 'active' && (
                    <div className="loan-actions">
                      {!loan.extended && (
                        <button type="button" className="btn btn-quiet" onClick={() => setPending({ type: 'extend', loan })}>Prolonger</button>
                      )}
                      <button type="button" className="btn btn-primary" onClick={() => setPending({ type: 'return', loan })}>Rendre</button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {pending && (
        <ConfirmDialog busy={busy} onCancel={() => setPending(null)} onConfirm={handleConfirm}
          title={pending.type === 'return' ? 'Rendre ce livre ?' : 'Prolonger de 7 jours ?'}
          action={pending.type === 'return' ? 'Rendre' : 'Prolonger'}>
          <p><strong>{pending.loan.book?.title}</strong></p>
          {pending.type === 'extend' && <p>Un emprunt ne peut être prolongé qu'une seule fois.</p>}
          {pending.type === 'return' && Number(pending.loan.current_fine) > 0 && (
            <p>Ce livre est en retard : une amende de {formatMoney(pending.loan.current_fine)} sera enregistrée.</p>
          )}
        </ConfirmDialog>
      )}
    </>
  );
}

export default MyLoans;
