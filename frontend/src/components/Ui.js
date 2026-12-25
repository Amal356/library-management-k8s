import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Icon from './Icon';

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const show = useCallback((text, type = 'success') => setToast({ text, type, id: Date.now() }), []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-zone" role="status">
        {toast && (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            <Icon name={toast.type === 'error' ? 'alert' : 'check'} />
            <span>{toast.text}</span>
            <button type="button" onClick={() => setToast(null)} aria-label="Fermer le message">
              <Icon name="close" size={18} />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function ConfirmDialog({ title, children, action, busy, onConfirm, onCancel }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} className="dialog" aria-labelledby="dialog-title"
      onCancel={(e) => { e.preventDefault(); if (!busy) onCancel(); }}>
      <h2 id="dialog-title">{title}</h2>
      <div className="dialog-body">{children}</div>
      <div className="dialog-actions">
        <button type="button" className="btn btn-quiet" onClick={onCancel} disabled={busy}>Annuler</button>
        <button type="button" className="btn btn-primary" onClick={onConfirm} disabled={busy}>
          {busy ? 'Un instant…' : action}
        </button>
      </div>
    </dialog>
  );
}

export function LoadError({ text, onRetry }) {
  return (
    <div className="empty" role="alert">
      <h2>{text}</h2>
      <p>Vérifiez votre connexion, puis réessayez.</p>
      <button type="button" className="btn btn-primary" onClick={onRetry}>Réessayer</button>
    </div>
  );
}

export function Stars({ value }) {
  return (
    <span className="stars" role="img" aria-label={`${value} sur 5`}>
      <span style={{ width: `${(value / 5) * 100}%` }} />
    </span>
  );
}
