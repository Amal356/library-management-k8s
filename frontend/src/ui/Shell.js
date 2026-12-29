import React, { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useSession } from '../session';
import { fullName } from '../format';

export default function Shell() {
  const { user, isStaff, close } = useSession();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="shell">
      <header className="menu">
        <Link className="wordmark" to="/">Bibliothèque</Link>
        <nav aria-label="Menu principal">
          <NavLink to="/" end>Aujourd'hui</NavLink>
          <NavLink to="/books">Catalogue</NavLink>
          <NavLink to="/my-loans">Mes emprunts</NavLink>
          {isStaff && <NavLink to="/dashboard">Gestion</NavLink>}
        </nav>
        <div className="menu-user">
          <span>{fullName(user)}</span>
          <button type="button" onClick={close}>Se déconnecter</button>
        </div>
      </header>
      <main className="page"><Outlet /></main>
    </div>
  );
}
