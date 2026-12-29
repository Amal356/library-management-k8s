import React from 'react';
import { shelfmark } from '../format';

// The label stuck on the back of a library book, used instead of a cover
export default function Shelfmark({ book, large = false }) {
  const lines = shelfmark(book);
  return (
    <span className={large ? 'mark mark-large' : 'mark'} role="img" aria-label={`Cote ${lines.join(' ')}`}>
      {lines.map((line, i) => <span key={i} aria-hidden="true">{line}</span>)}
    </span>
  );
}
