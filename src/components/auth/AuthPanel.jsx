import { Link } from 'react-router-dom';

export default function AuthPanel({ eyebrow, title, description, children, footer }) {
  return (
    <section className="auth-page">
      <div className="auth-aside">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{description}</p>
        <div className="auth-aside-note">
          <span aria-hidden="true">♥</span>
          <p>Every clear report can help a neighborhood get care to an animal sooner.</p>
        </div>
      </div>
      <div className="auth-panel">
        {children}
        {footer && <div className="auth-panel-footer">{footer}</div>}
      </div>
      <p className="auth-back"><Link to="/">← Back to StreetPaws Connect</Link></p>
    </section>
  );
}
