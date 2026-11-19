import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import '../styles/BookDetail.css';

const API_URL = process.env.REACT_APP_API_URL || '';

function BookDetail({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [borrowing, setBorrowing] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchBook();
  }, [id]);

  const fetchBook = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/books/${id}`);
      setBook(response.data);
    } catch (error) {
      console.error('Failed to fetch book:', error);
      setMessage({ type: 'error', text: 'Livre introuvable' });
    } finally {
      setLoading(false);
    }
  };

  const handleBorrow = async () => {
    if (!user) return;

    setBorrowing(true);
    setMessage({ type: '', text: '' });

    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API_URL}/api/loans`,
        { userId: user.id, bookId: book.id },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setMessage({ type: 'success', text: 'Livre emprunté avec succès !' });
      setTimeout(() => navigate('/my-loans'), 2000);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.error || 'Échec de l\'emprunt'
      });
    } finally {
      setBorrowing(false);
    }
  };

  if (loading) {
    return <div className="loading">Chargement...</div>;
  }

  if (!book) {
    return <div className="error">Livre introuvable</div>;
  }

  return (
    <div className="book-detail-container">
      <button onClick={() => navigate('/books')} className="btn-back">
        ← Retour à la liste
      </button>

      {message.text && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}

      <div className="book-detail">
        <div className="book-detail-cover">
          {book.cover_image ? (
            <img src={book.cover_image} alt={book.title} />
          ) : (
            <div className="book-detail-placeholder">📖</div>
          )}
        </div>

        <div className="book-detail-info">
          <h1>{book.title}</h1>
          <h2>par {book.author}</h2>

          <div className="book-meta">
            <div className="meta-item">
              <strong>ISBN:</strong> {book.isbn}
            </div>
            <div className="meta-item">
              <strong>Catégorie:</strong> {book.category}
            </div>
            {book.publisher && (
              <div className="meta-item">
                <strong>Éditeur:</strong> {book.publisher}
              </div>
            )}
            {book.publication_year && (
              <div className="meta-item">
                <strong>Année:</strong> {book.publication_year}
              </div>
            )}
            {book.language && (
              <div className="meta-item">
                <strong>Langue:</strong> {book.language}
              </div>
            )}
            {book.pages && (
              <div className="meta-item">
                <strong>Pages:</strong> {book.pages}
              </div>
            )}
            {book.location && (
              <div className="meta-item">
                <strong>Emplacement:</strong> {book.location}
              </div>
            )}
          </div>

          <div className="book-availability-section">
            <div className="availability-info">
              <strong>Disponibilité:</strong>
              <span className={book.available > 0 ? 'available' : 'unavailable'}>
                {book.available > 0
                  ? `${book.available} exemplaire(s) disponible(s) sur ${book.quantity}`
                  : 'Aucun exemplaire disponible'}
              </span>
            </div>

            {book.available > 0 && (
              <button
                onClick={handleBorrow}
                disabled={borrowing}
                className="btn-borrow"
              >
                {borrowing ? 'Emprunt en cours...' : '📚 Emprunter ce livre'}
              </button>
            )}
          </div>

          {book.description && (
            <div className="book-description">
              <h3>Description</h3>
              <p>{book.description}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default BookDetail;
