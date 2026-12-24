import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/MyLoans.css';

const API_URL = process.env.REACT_APP_API_URL || '';

function MyLoans({ user }) {
  const [loans, setLoans] = useState([]);
  const [filter, setFilter] = useState('active');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchLoans();
  }, [filter]);

  const fetchLoans = async () => {
    setLoading(true);
    try {
      const params = filter ? { status: filter } : {};
      const response = await axios.get(`${API_URL}/api/loans/user/${user.id}`, { params });
      setLoans(response.data);
    } catch (error) {
      console.error('Failed to fetch loans:', error);
      setMessage({ type: 'error', text: 'Erreur lors du chargement des emprunts' });
    } finally {
      setLoading(false);
    }
  };

  const handleReturn = async (loanId) => {
    if (!window.confirm('Confirmer le retour de ce livre ?')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.patch(
        `${API_URL}/api/loans/${loanId}/return`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setMessage({ type: 'success', text: 'Livre retourné avec succès !' });
      fetchLoans();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.error || 'Échec du retour'
      });
    }
  };

  const handleExtend = async (loanId) => {
    if (!window.confirm('Prolonger l\'emprunt de 7 jours ?')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.patch(
        `${API_URL}/api/loans/${loanId}/extend`,
        { days: 7 },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setMessage({ type: 'success', text: 'Emprunt prolongé de 7 jours !' });
      fetchLoans();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.error || 'Échec de la prolongation'
      });
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const isOverdue = (dueDate) => {
    return new Date(dueDate) < new Date();
  };

  return (
    <div className="my-loans-container">
      <div className="page-header">
        <h1>📖 Mes Emprunts</h1>
        <p>Gérez vos livres empruntés</p>
      </div>

      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
          <button onClick={() => setMessage({ type: '', text: '' })}>×</button>
        </div>
      )}

      <div className="filter-tabs">
        <button
          className={filter === 'active' ? 'active' : ''}
          onClick={() => setFilter('active')}
        >
          En cours
        </button>
        <button
          className={filter === 'returned' ? 'active' : ''}
          onClick={() => setFilter('returned')}
        >
          Retournés
        </button>
        <button
          className={filter === '' ? 'active' : ''}
          onClick={() => setFilter('')}
        >
          Tous
        </button>
      </div>

      {loading ? (
        <div className="loading">Chargement...</div>
      ) : (
        <>
          {loans.length === 0 ? (
            <div className="no-loans">
              <p>Vous n'avez aucun emprunt {filter === 'active' ? 'en cours' : filter === 'returned' ? 'retourné' : ''}.</p>
            </div>
          ) : (
            <div className="loans-list">
              {loans.map(loan => (
                <div key={loan.id} className="loan-card">
                  <div className="loan-book-info">
                    <div className="loan-book-cover">
                      {loan.book?.cover_image ? (
                        <img src={loan.book.cover_image} alt={loan.book?.title} />
                      ) : (
                        <div className="loan-book-placeholder">📖</div>
                      )}
                    </div>
                    <div className="loan-details">
                      <h3>{loan.book?.title || 'Livre inconnu'}</h3>
                      <p className="loan-author">{loan.book?.author}</p>
                      <div className="loan-dates">
                        <div>
                          <strong>Emprunté le:</strong> {formatDate(loan.borrow_date)}
                        </div>
                        <div className={isOverdue(loan.due_date) && loan.status === 'active' ? 'overdue' : ''}>
                          <strong>Date de retour:</strong> {formatDate(loan.due_date)}
                          {isOverdue(loan.due_date) && loan.status === 'active' && (
                            <span className="overdue-badge">⚠️ En retard</span>
                          )}
                        </div>
                        {loan.return_date && (
                          <div>
                            <strong>Retourné le:</strong> {formatDate(loan.return_date)}
                          </div>
                        )}
                      </div>
                      {loan.extended && (
                        <div className="extended-badge">✓ Prolongé</div>
                      )}
                      {(loan.current_fine > 0 || loan.fine_amount > 0) && (
                        <div className="fine-amount">
                          <strong>Amende:</strong> {Number(loan.current_fine || loan.fine_amount).toFixed(2)} €
                        </div>
                      )}
                    </div>
                  </div>

                  {loan.status === 'active' && (
                    <div className="loan-actions">
                      <button onClick={() => handleReturn(loan.id)} className="btn-return">
                        ✓ Retourner
                      </button>
                      {!loan.extended && (
                        <button onClick={() => handleExtend(loan.id)} className="btn-extend">
                          ⏰ Prolonger
                        </button>
                      )}
                    </div>
                  )}

                  {loan.status === 'returned' && (
                    <div className="loan-status returned">✓ Retourné</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default MyLoans;
