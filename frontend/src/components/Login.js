import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../api';
import AuthLayout from './AuthLayout';

function Login({ onLogin }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/users/login', form);
      onLogin(data.token, data.user);
    } catch (err) {
      setError(errorText(err, 'La connexion a échoué. Réessayez dans un instant.'));
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Se connecter">
      {error && <div className="form-error" role="alert">{error}</div>}
      <form onSubmit={handleSubmit}>
        <label className="field">E-mail
          <input type="email" name="email" autoComplete="email" value={form.email} onChange={handleChange} required />
        </label>
        <label className="field">Mot de passe
          <input type="password" name="password" autoComplete="current-password" value={form.password} onChange={handleChange} required />
        </label>
        <button type="submit" className="btn btn-primary btn-wide" disabled={loading}>
          {loading ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
      <p className="auth-switch">Pas encore de compte ? <Link to="/register">Créer un compte</Link></p>
    </AuthLayout>
  );
}

export default Login;
