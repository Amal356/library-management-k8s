import React from 'react';
import { Link } from 'react-router-dom';
import { categoryName } from '../format';
import Shelfmark from './Shelfmark';
import Stock from './Stock';

export default function BookIndex({ books, borrowedIds = [] }) {
  return (
    <ul className="index">
      {books.map((book) => (
        <li key={book.id}>
          <Shelfmark book={book} />
          <div className="index-title">
            <Link to={`/books/${book.id}`}>{book.title}</Link>
            <span>{book.author}</span>
          </div>
          <span className="index-category">{categoryName(book.category)}</span>
          {borrowedIds.includes(book.id)
            ? <span className="tag">Chez vous</span>
            : <Stock available={book.available} quantity={book.quantity} />}
        </li>
      ))}
    </ul>
  );
}
