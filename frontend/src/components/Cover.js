import React from 'react';

// Cloth colour of each category
const CLOTH = {
  Fiction: '#7a2438', Science: '#1c4f7c', History: '#7a4a1c', Technology: '#22484f',
  Art: '#8a3a69', Biography: '#4b4b66', Philosophy: '#3d3a76', Poetry: '#2b665a',
  Children: '#ad431d', Education: '#46611a'
};
const cloth = (category) => CLOTH[category] || '#3f4f4a';

// Largest title size (in % of the cover width) that never splits a word
const titleSize = (title, variant) => {
  const longestWord = Math.max(...title.split(/\s+/).map((word) => word.length));
  const available = variant === 1 ? 61 : 74;
  const base = title.length > 32 ? 10.5 : title.length > 16 ? 12.5 : 17.5;
  return Math.min(base, available / (longestWord * 0.69)).toFixed(1);
};

// Typographic cover drawn from the book's own data when it has no picture
export default function Cover({ book, className = '' }) {
  const title = book?.title || 'Livre';
  if (book?.cover_image) {
    return <div className={`cover ${className}`}><img src={book.cover_image} alt="" loading="lazy" /></div>;
  }
  const variant = (book?.id || 0) % 3;
  return (
    <div className={`cover cover-drawn cover-${variant} ${className}`}
      style={{ '--cloth': cloth(book?.category) }} aria-hidden="true">
      <div className="cover-face">
        <span className="cover-title" style={{ fontSize: `${titleSize(title, variant)}cqw` }}>{title}</span>
        <span className="cover-author">{book?.author}</span>
      </div>
    </div>
  );
}
