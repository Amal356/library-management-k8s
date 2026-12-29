import React from 'react';
import { searchBooks } from '../services/books';
import useRequest from '../useRequest';

// Public pages: the form sits in a white band, above the titles of the catalogue
export default function Gate({ title, error, children, footer }) {
  const { data } = useRequest(() => searchBooks({ limit: 14 }), []);
  return (
    <div className="gate">
      <p className="gate-name">Bibliothèque</p>
      <main className="gate-band">
        <h1>{title}</h1>
        {error && <p className="gate-error" role="alert">{error}</p>}
        {children}
        <p className="gate-switch">{footer}</p>
      </main>
      <div className="gate-titles" aria-hidden="true">
        {(data?.books || []).map((book) => <span key={book.id}>{book.title}</span>)}
      </div>
    </div>
  );
}
