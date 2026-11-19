import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/Dashboard.css';

const API_URL = process.env.REACT_APP_API_URL || '';

function Dashboard({ user }) {
  const [bookStats, setBookStats] = useState(null);
  const [loanStats, setLoanStats] = useState(null);
  const [overdueLoans, setOverdueLoans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const [booksRes, loansRes, overdueRes] = await Promise.all([
        axios.get(`${API_URL}/api/books/stats/summary`),
        axios.get(`${API_URL}/api/loans/stats/summary`),
        axios.get(`${API_URL}/api/loans/status/overdue`)
      ]);

      setBookStats(booksRes.data);
      setLoanStats(loansRes.data);
      setOverdueLoans(overdueRes.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return <div className="loading">Chargement...</div>;
  }

  return (
    <div className="dashboard-container">
      <div className="page-header">
        <h1>📊 Dashboard Administrateur</h1>
        <p>Vue d'ensemble de la bibliothèque</p>
      </div>

      <div className="stats-grid">
        {bookStats && (
          <>
            <div className="stat-card">
              <div className="stat-icon">📚</div>
              <div className="stat-content">
                <h3>{bookStats.total_books}</h3>
                <p>Livres uniques</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">📖</div>
              <div className="stat-content">
                <h3>{bookStats.total_copies}</h3>
                <p>Exemplaires totaux</p>
              </div>
            </div>

            <div className="stat-card success">
              <div className="stat-icon">✅</div>
              <div className="stat-content">
                <h3>{bookStats.available_copies}</h3>
                <p>Disponibles</p>
              </div>
            </div>

            <div className="stat-card warning">
              <div className="stat-icon">📤</div>
              <div className="stat-content">
                <h3>{bookStats.borrowed_copies}</h3>
                <p>Empruntés</p>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="stats-grid">
        {loanStats && (
          <>
            <div className="stat-card">
              <div className="stat-icon">📋</div>
              <div className="stat-content">
                <h3>{loanStats.total_loans}</h3>
                <p>Emprunts totaux</p>
              </div>
            </div>

            <div className="stat-card info">
              <div className="stat-icon">🔄</div>
              <div className="stat-content">
                <h3>{loanStats.active_loans}</h3>
                <p>En cours</p>
              </div>
            </div>

            <div className="stat-card danger">
              <div className="stat-icon">⚠️</div>
              <div className="stat-content">
                <h3>{loanStats.overdue_loans}</h3>
                <p>En retard</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">💰</div>
              <div className="stat-content">
                <h3>{parseFloat(loanStats.total_fines_collected || 0).toFixed(2)} €</h3>
                <p>Amendes collectées</p>
              </div>
            </div>
          </>
        )}
      </div>

      {overdueLoans.length > 0 && (
        <div className="overdue-section">
          <h2>⚠️ Emprunts en retard ({overdueLoans.length})</h2>
          <div className="overdue-list">
            {overdueLoans.slice(0, 10).map(loan => (
              <div key={loan.id} className="overdue-card">
                <div className="overdue-info">
                  <strong>Livre ID:</strong> {loan.book_id}
                  <br />
                  <strong>Utilisateur:</strong> {loan.user_id}
                  <br />
                  <strong>Date d'échéance:</strong> {formatDate(loan.due_date)}
                  <br />
                  <strong>Jours de retard:</strong> {loan.days_overdue}
                  <br />
                  <strong>Amende:</strong> {loan.current_fine.toFixed(2)} €
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="additional-stats">
        {bookStats && (
          <div className="info-card">
            <h3>📚 Informations sur le catalogue</h3>
            <ul>
              <li>
                <strong>{bookStats.total_categories}</strong> catégories
              </li>
              <li>
                <strong>{bookStats.total_authors}</strong> auteurs différents
              </li>
              <li>
                <strong>
                  {((bookStats.borrowed_copies / bookStats.total_copies) * 100).toFixed(1)}%
                </strong>{' '}
                taux d'utilisation
              </li>
            </ul>
          </div>
        )}

        {loanStats && loanStats.avg_loan_duration_days && (
          <div className="info-card">
            <h3>📊 Statistiques d'emprunt</h3>
            <ul>
              <li>
                <strong>{parseFloat(loanStats.avg_loan_duration_days).toFixed(1)} jours</strong>{' '}
                durée moyenne d'emprunt
              </li>
              <li>
                <strong>{loanStats.returned_loans}</strong> emprunts retournés
              </li>
              {loanStats.current_overdue_fines > 0 && (
                <li>
                  <strong>{loanStats.current_overdue_fines.toFixed(2)} €</strong>{' '}
                  amendes en attente
                </li>
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
