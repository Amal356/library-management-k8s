import React from 'react';

export const Loading = ({ children }) => <p className="loading" role="status">{children}</p>;

export function Failure({ title, onRetry }) {
  return (
    <div className="message" role="alert">
      <h2>{title}</h2>
      <p>Vérifiez votre connexion, puis réessayez.</p>
      <button type="button" className="button" onClick={onRetry}>Réessayer</button>
    </div>
  );
}

export function Empty({ title, text, children }) {
  return (
    <div className="message">
      <h2>{title}</h2>
      <p>{text}</p>
      {children}
    </div>
  );
}
