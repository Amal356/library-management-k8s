import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { signUp } from '../services/users';
import { useSession } from '../session';
import Gate from '../ui/Gate';

export default function SignUp() {
  const { open } = useSession();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const { confirmation, ...account } = Object.fromEntries(new FormData(event.currentTarget));
    if (account.password !== confirmation) {
      setError('Les deux mots de passe sont différents.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      open(await signUp(account));
    } catch (problem) {
      setError(problem.message);
      setBusy(false);
    }
  }

  return (
    <Gate title="Créer un compte" error={error}
      footer={<>Déjà un compte ? <Link to="/login">Se connecter</Link></>}>
      <form className="gate-grid" onSubmit={submit}>
        <label className="entry">Prénom<input name="firstName" autoComplete="given-name" /></label>
        <label className="entry">Nom<input name="lastName" autoComplete="family-name" /></label>
        <label className="entry">Téléphone (facultatif)<input name="phone" type="tel" autoComplete="tel" /></label>
        <label className="entry">Nom d'utilisateur, visible sur vos avis<input name="username" autoComplete="username" required /></label>
        <label className="entry">E-mail<input name="email" type="email" autoComplete="email" required /></label>
        <label className="entry">Mot de passe<input name="password" type="password" autoComplete="new-password" required /></label>
        <label className="entry">Mot de passe, encore une fois<input name="confirmation" type="password" autoComplete="new-password" required /></label>
        <button className="button" type="submit" disabled={busy}>{busy ? 'Création…' : 'Créer mon compte'}</button>
      </form>
    </Gate>
  );
}
