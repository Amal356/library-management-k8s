import React from 'react';

// One square per copy, filled when the copy is on the shelf
export default function Stock({ available, quantity }) {
  const shown = Math.min(quantity, 15);
  const filled = quantity > 15 ? Math.round((available / quantity) * 15) : available;
  return (
    <span className={available ? 'stock' : 'stock stock-empty'}>
      <span className="stock-squares" aria-hidden="true">
        {Array.from({ length: shown }, (_, i) => <i key={i} className={i < filled ? 'in' : ''} />)}
      </span>
      {available ? `${available} sur ${quantity} en rayon` : 'Aucun en rayon'}
    </span>
  );
}
