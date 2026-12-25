import React, { Component, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, NavLink, Navigate, useLocation } from 'react-router-dom';
import './App.css';
import Icon, { Logo } from './components/Icon';
import { ToastProvider } from './components/Ui';
import Home from './components/Home';
import Login from './components/Login';
import Register from './components/Register';
import BookList from './components/BookList';
import BookDetail from './components/BookDetail';
import MyLoans from './components/MyLoans';
import Dashboard from './components/Dashboard';
import { displayName } from './api';

const readUser = () => {
  try {
    return localStorage.getItem('token') ? JSON.parse(localStorage.getItem('user')) : null;
  } catch {
    return null;
  }
};

// A bug in one page shows a message instead of a blank screen
class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="wrap empty" role="alert">
        <h1>Cette page n'a pas pu s'afficher</h1>
        <p>Rechargez la page, ou revenez à l'accueil.</p>
        <a href="/" className="btn btn-primary">Revenir à l'accueil</a>
      </div>
    );
  }
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function Header({ user, isStaff, onLogout }) {
  const name = user.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : displayName(user.username);
  return (
    <header className="topbar">
      <div className="wrap topbar-inner">
        <Link to="/" className="brand"><Logo /> Bibliothèque</Link>
        <nav className="nav" aria-label="Navigation principale">
          <NavLink to="/" end><Icon name="home" /> Accueil</NavLink>
          <NavLink to="/books"><Icon name="books" /> Catalogue</NavLink>
          <NavLink to="/my-loans"><Icon name="loans" /> Mes emprunts</NavLink>
          {isStaff && <NavLink to="/dashboard"><Icon name="chart" /> Gestion</NavLink>}
        </nav>
        <div className="account">
          <span className="account-name">{name}</span>
          <button type="button" className="account-logout" onClick={onLogout} aria-label="Se déconnecter" title="Se déconnecter">
            <Icon name="logout" />
          </button>
        </div>
      </div>
    </header>
  );
}

function App() {
  const [user, setUser] = useState(readUser);
  const isStaff = user?.role === 'admin' || user?.role === 'librarian';

  const handleLogin = (token, userData) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <ErrorBoundary>
    <Router>
      <ScrollToTop />
      <ToastProvider>
        {!user ? (
          <Routes>
            <Route path="/login" element={<Login onLogin={handleLogin} />} />
            <Route path="/register" element={<Register onRegister={handleLogin} />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        ) : (
          <>
            <Header user={user} isStaff={isStaff} onLogout={handleLogout} />
            <main className="wrap page">
              <Routes>
                <Route path="/" element={<Home user={user} />} />
                <Route path="/books" element={<BookList />} />
                <Route path="/books/:id" element={<BookDetail user={user} />} />
                <Route path="/my-loans" element={<MyLoans user={user} />} />
                {isStaff && <Route path="/dashboard" element={<Dashboard />} />}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </>
        )}
      </ToastProvider>
    </Router>
    </ErrorBoundary>
  );
}

export default App;
