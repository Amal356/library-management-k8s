import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { Logo } from './Icon';
import Cover from './Cover';
import '../styles/Auth.css';

const ROWS = 7;

// Sign-in pages: a wall made of the real books of the catalogue, behind the form
export default function AuthLayout({ title, children }) {
  const [books, setBooks] = useState([]);
  useEffect(() => {
    api.get('/books', { params: { limit: 24 } })
      .then((res) => setBooks(res.data.books))
      .catch(() => {}); // without books, the background stays plain green
  }, []);

  // Each repetition starts at another book, so the same cover never lines up
  const wall = useMemo(() => Array.from({ length: ROWS }, (_, row) => {
    const start = (row * 3) % (books.length || 1);
    return [...books.slice(start), ...books.slice(0, start)].map((book) => ({ book, key: `${row}-${book.id}` }));
  }).flat(), [books]);

  return (
    <div className="auth">
      <div className="auth-wall" aria-hidden="true">
        {wall.map(({ book, key }) => <Cover key={key} book={book} />)}
      </div>
      <main className="auth-panel">
        <div className="auth-brand"><Logo /> Bibliothèque</div>
        <h1>{title}</h1>
        {children}
      </main>
    </div>
  );
}
