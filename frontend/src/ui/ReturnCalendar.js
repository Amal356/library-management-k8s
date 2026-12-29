import React from 'react';
import { Link } from 'react-router-dom';
import { dueLabel, daysLeft } from '../format';

const LENGTH = 22; // today + 14 days of loan + 7 days of extension

// Three weeks ahead: each line runs from today to the day a book must be back
export default function ReturnCalendar({ loans }) {
  const days = Array.from({ length: LENGTH }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() + i);
    return date;
  });

  return (
    <div className="calendar">
      <div className="calendar-days" aria-hidden="true">
        {days.map((date) => (
          <span key={date.toISOString()} className={[0, 6].includes(date.getDay()) ? 'weekend' : ''}>
            <small>{date.toLocaleDateString('fr-FR', { weekday: 'narrow' })}</small>{date.getDate()}
          </span>
        ))}
      </div>
      <ul>
        {loans.map((loan) => {
          const left = daysLeft(loan);
          const span = Math.min(LENGTH, Math.max(1, left + 1));
          return (
            <li key={loan.id} className={left < 0 ? 'is-late' : ''}>
              <span className="calendar-line" style={{ width: `${(span / LENGTH) * 100}%` }} aria-hidden="true" />
              <Link to={`/books/${loan.book_id}`}>{loan.book?.title || 'Livre inconnu'}</Link>
              <span>{dueLabel(loan)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
