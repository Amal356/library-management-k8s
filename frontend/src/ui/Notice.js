import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const NoticeContext = createContext(() => {});
export const useNotice = () => useContext(NoticeContext);

export function NoticeProvider({ children }) {
  const [notice, setNotice] = useState(null);
  const notify = useCallback((text, failed = false) => setNotice({ text, failed }), []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <NoticeContext.Provider value={notify}>
      {children}
      <div className="notice-area" role="status">
        {notice && (
          <div className={notice.failed ? 'notice notice-failed' : 'notice'}>
            <p>{notice.text}</p>
            <button type="button" onClick={() => setNotice(null)}>Fermer</button>
          </div>
        )}
      </div>
    </NoticeContext.Provider>
  );
}
