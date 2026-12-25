import React from 'react';
import { Link } from 'react-router-dom';
import { plural } from '../api';
import Cover from './Cover';
import '../styles/BookList.css';

export default function BookCard({ book }) {
  return (
    <Link to={`/books/${book.id}`} className="book">
      <Cover book={book} />
      <h3>{book.title}</h3>
      <p>{book.author}</p>
      <span className={`stock ${book.available > 0 ? '' : 'stock-none'}`}>
        {book.available > 0 ? plural(book.available, 'disponible', 'disponibles') : 'Tous empruntés'}
      </span>
    </Link>
  );
}
