import { Component } from 'react';

// A bug in a page shows this message instead of a blank screen
export default class CrashScreen extends Component {
  state = { crashed: false };

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  render() {
    if (!this.state.crashed) return this.props.children;
    return (
      <div className="crash" role="alert">
        <h1>Cette page n'a pas pu s'afficher</h1>
        <p>Rechargez la page, ou revenez à l'accueil.</p>
        <a className="button" href="/">Revenir à l'accueil</a>
      </div>
    );
  }
}
