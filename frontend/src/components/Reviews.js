import React, { useCallback, useEffect, useState } from 'react';
import { api, displayName, errorText, formatDate, plural } from '../api';
import { Stars, useToast } from './Ui';

const LABELS = ['', 'Décevant', 'Moyen', 'Bien', 'Très bien', 'Excellent'];

// Reviews are stored in MongoDB by the user-service
export default function Reviews({ bookId }) {
  const toast = useToast();
  const [reviews, setReviews] = useState(null);
  const [failed, setFailed] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(() => api.get(`/reviews/book/${bookId}`)
    .then((res) => { setReviews(res.data); setFailed(false); })
    .catch(() => setFailed(true)), [bookId]);
  useEffect(() => { load(); }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await api.post('/reviews', { bookId, rating, comment: comment.trim() });
      toast('Votre avis est publié.');
      setRating(0);
      setComment('');
      await load();
    } catch (error) {
      toast(errorText(error, "Votre avis n'a pas été publié. Réessayez."), 'error');
    }
    setSending(false);
  };

  const count = reviews?.length || 0;
  const average = count ? reviews.reduce((sum, r) => sum + r.rating, 0) / count : 0;

  return (
    <section className="reviews">
      <div>
        <h2>Avis des lecteurs</h2>
        {failed && <p>Les avis ne sont pas disponibles pour le moment.</p>}
        {reviews && !failed && (count === 0 ? <p>Personne n'a encore donné son avis. Soyez le premier.</p> : (
          <p className="reviews-average">
            <strong>{average.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</strong>
            <Stars value={Math.round(average * 10) / 10} />
            <span>{plural(count, 'avis', 'avis')}</span>
          </p>
        ))}
        <ul className="reviews-list">
          {(reviews || []).map((review) => (
            <li key={review._id}>
              <div className="review-head">
                <strong>{displayName(review.userId?.username)}</strong>
                <Stars value={review.rating} />
                <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
              </div>
              {review.comment && <p>{review.comment}</p>}
            </li>
          ))}
        </ul>
      </div>

      <form className="review-form" onSubmit={handleSubmit}>
        <h3>Donner mon avis</h3>
        <fieldset className="rate">
          <legend>Ma note</legend>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={n <= rating ? 'on' : ''}>
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} required />
              <span aria-hidden="true">★</span>
              <span className="sr-only">{n} sur 5, {LABELS[n]}</span>
            </label>
          ))}
          <span className="rate-label">{LABELS[rating]}</span>
        </fieldset>
        <label className="field">Commentaire (facultatif)
          <textarea rows="4" maxLength="1000" value={comment} onChange={(e) => setComment(e.target.value)} />
        </label>
        <button type="submit" className="btn btn-primary" disabled={sending || !rating}>
          {sending ? 'Publication…' : 'Publier mon avis'}
        </button>
      </form>
    </section>
  );
}
