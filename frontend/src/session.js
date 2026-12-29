import React, { createContext, useContext, useMemo, useState } from 'react';

const SessionContext = createContext(null);
export const useSession = () => useContext(SessionContext);

function restore() {
  try {
    return localStorage.getItem('token') ? JSON.parse(localStorage.getItem('user')) : null;
  } catch {
    return null;
  }
}

export function SessionProvider({ children }) {
  const [user, setUser] = useState(restore);

  const session = useMemo(() => ({
    user,
    isStaff: ['admin', 'librarian'].includes(user?.role),
    open({ token, user: account }) {
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(account));
      setUser(account);
    },
    close() {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
    }
  }), [user]);

  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}
