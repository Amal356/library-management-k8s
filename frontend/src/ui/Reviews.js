import React, { useState } from 'react';
import { listReviews, publishReview } from '../services/users';
import { count, longDate, publicName } from '../format';
import useRequest from '../useRequest';
import { useNotice } from './Notice';

const WORDS = { 1: 'Décevant', 2: 'Moyen', 3: 'Bien', 4: 'Très bien', 5: 'Excellent' };

function ReviewForm({ bookId, onPublished }) {
  const notify = useNotice();
  const [rating, setRating] = useState(null);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSending(true);
    try {
      await publishReview(bookId, rating, comment.trim());
      setRating(null);
      setComment('');
      notify('Votre avis est publié.');
      await onPublished();
    } catch (error) {
      notify(error.message, true);
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="review-form" onSubmit={submit}>
      <fieldset>
        <legend>Votre note</legend>
        <div className="scale">
          {Object.entries(WORDS).map(([value, word]) => (
            <label key={value}>
              <input type="radio" name="rating" required checked={rating === Number(value)}
                onChange={() => setRating(Number(value))} />
              <span><b>{value}</b>{word}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="entry">Commentaire (facultatif)
        <textarea rows="3" maxLength="1000" value={comment} onChange={(e) => setComment(e.target.value)} />
      </label>
      <button className="button" type="submit" disabled={!rating || sending}>
        {sending ? 'Publication…' : 'Publier mon avis'}
      </button>
    </form>
  );
}

export default function Reviews({ bookId }) {
  const { data: reviews, error, reload } = useRequest(() => listReviews(bookId), [bookId]);
  const total = reviews?.length || 0;
  const mean = total ? reviews.reduce((sum, review) => sum + review.rating, 0) / total : 0;

  return (
    <section className="reviews">
      <div className="heading">
        <h2>Avis des lecteurs</h2>
        {total > 0 && (
          <p>{mean.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} sur 5, {count(total, 'avis', 'avis')}</p>
        )}
      </div>
      {error && <p>Les avis ne sont pas disponibles pour le moment.</p>}
      {reviews && total === 0 && <p>Aucun avis pour l'instant. Donnez le premier.</p>}
      <ul>
        {(reviews || []).map((review) => (
          <li key={review._id}>
            <span className="review-score" role="img" aria-label={`${review.rating} sur 5`}>{review.rating}</span>
            <div>
              <p>{review.comment || WORDS[review.rating]}</p>
              <small>{publicName(review.userId?.username)}, le {longDate(review.createdAt)}</small>
            </div>
          </li>
        ))}
      </ul>
      <ReviewForm bookId={bookId} onPublished={reload} />
    </section>
  );
}
