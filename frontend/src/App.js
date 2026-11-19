import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import './App.css';
import Login from './components/Login';
import Register from './components/Register';
import BookList from './components/BookList';
import BookDetail from './components/BookDetail';
import MyLoans from './components/MyLoans';
import Dashboard from './components/Dashboard';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
      setUser(JSON.parse(userData));
    }
    setLoading(false);
  }, []);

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

  if (loading) {
    return <div className="loading">Chargement...</div>;
  }

  return (
    <Router>
      <div className="App">
        {user && (
          <nav className="navbar">
            <div className="nav-container">
              <Link to="/" className="nav-brand">📚 Bibliothèque</Link>
              <div className="nav-links">
                <Link to="/">Accueil</Link>
                <Link to="/books">Livres</Link>
                <Link to="/my-loans">Mes Emprunts</Link>
                {(user.role === 'admin' || user.role === 'librarian') && (
                  <Link to="/dashboard">Dashboard</Link>
                )}
                <span className="user-info">👤 {user.username}</span>
                <button onClick={handleLogout} className="btn-logout">Déconnexion</button>
              </div>
            </div>
          </nav>
        )}

        <div className="main-content">
          <Routes>
            <Route path="/login" element={
              user ? <Navigate to="/" /> : <Login onLogin={handleLogin} />
            } />
            <Route path="/register" element={
              user ? <Navigate to="/" /> : <Register onRegister={handleLogin} />
            } />
            <Route path="/" element={
              user ? <Home user={user} /> : <Navigate to="/login" />
            } />
            <Route path="/books" element={
              user ? <BookList user={user} /> : <Navigate to="/login" />
            } />
            <Route path="/books/:id" element={
              user ? <BookDetail user={user} /> : <Navigate to="/login" />
            } />
            <Route path="/my-loans" element={
              user ? <MyLoans user={user} /> : <Navigate to="/login" />
            } />
            <Route path="/dashboard" element={
              user && (user.role === 'admin' || user.role === 'librarian') ? 
                <Dashboard user={user} /> : <Navigate to="/" />
            } />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

function Home({ user }) {
  return (
    <div className="home">
      <div className="hero">
        <h1>Bienvenue, {user.firstName || user.username} ! 👋</h1>
        <p>Explorez notre collection de livres et gérez vos emprunts facilement.</p>
        <div className="hero-actions">
          <Link to="/books" className="btn btn-primary">Parcourir les livres</Link>
          <Link to="/my-loans" className="btn btn-secondary">Mes emprunts</Link>
        </div>
      </div>

      <div className="features">
        <div className="feature-card">
          <div className="feature-icon">📖</div>
          <h3>Large Collection</h3>
          <p>Des milliers de livres à votre disposition</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">🔍</div>
          <h3>Recherche Facile</h3>
          <p>Trouvez rapidement ce que vous cherchez</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">⏰</div>
          <h3>Gestion d'Emprunts</h3>
          <p>Suivez vos emprunts et dates de retour</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">⭐</div>
          <h3>Notes et Avis</h3>
          <p>Partagez votre opinion sur les livres</p>
        </div>
      </div>
    </div>
  );
}

export default App;
