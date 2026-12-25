import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../api';
import AuthLayout from './AuthLayout';

const EMPTY = { username: '', email: '', password: '', confirmPassword: '', firstName: '', lastName: '', phone: '' };

function Register({ onRegister }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const field = (name) => ({
    name, value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value })
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Les deux mots de passe sont différents.');
      return;
    }
    setLoading(true);
    try {
      const { confirmPassword, ...payload } = form;
      const { data } = await api.post('/users/register', payload);
      onRegister(data.token, data.user);
    } catch (err) {
      setError(errorText(err, "Le compte n'a pas pu être créé. Réessayez dans un instant."));
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Créer un compte">
      {error && <div className="form-error" role="alert">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="field-row">
          <label className="field">Prénom<input type="text" autoComplete="given-name" {...field('firstName')} /></label>
          <label className="field">Nom<input type="text" autoComplete="family-name" {...field('lastName')} /></label>
        </div>
        <label className="field">Nom d'utilisateur
          <input type="text" autoComplete="username" required {...field('username')} />
          <small>Visible par les autres lecteurs à côté de vos avis.</small>
        </label>
        <label className="field">E-mail<input type="email" autoComplete="email" required {...field('email')} /></label>
        <label className="field">Téléphone (facultatif)<input type="tel" autoComplete="tel" {...field('phone')} /></label>
        <div className="field-row">
          <label className="field">Mot de passe<input type="password" autoComplete="new-password" required {...field('password')} /></label>
          <label className="field">Confirmation<input type="password" autoComplete="new-password" required {...field('confirmPassword')} /></label>
        </div>
        <button type="submit" className="btn btn-primary btn-wide" disabled={loading}>
          {loading ? 'Création…' : 'Créer mon compte'}
        </button>
      </form>
      <p className="auth-switch">Déjà un compte ? <Link to="/login">Se connecter</Link></p>
    </AuthLayout>
  );
}

export default Register;
