import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { signIn } from '../services/users';
import { useSession } from '../session';
import Gate from '../ui/Gate';

export default function SignIn() {
  const { open } = useSession();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      open(await signIn({ email, password }));
    } catch (problem) {
      setError(problem.message);
      setBusy(false);
    }
  }

  return (
    <Gate title="Se connecter" error={error}
      footer={<>Pas encore de compte ? <Link to="/register">Créer un compte</Link></>}>
      <form className="gate-row" onSubmit={submit}>
        <label className="entry">E-mail
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label className="entry">Mot de passe
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <button className="button" type="submit" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</button>
      </form>
    </Gate>
  );
}
