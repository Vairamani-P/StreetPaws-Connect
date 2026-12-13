import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="feedback-panel">
      <p className="eyebrow">404 · Page not found</p>
      <h1>We can’t find that page</h1>
      <p>The address may be outdated, or the page may have moved.</p>
      <Link className="button button-primary" to="/">Return home</Link>
    </section>
  );
}
