import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <Link className="brand brand-footer" to="/">StreetPaws<span className="brand-light">Connect</span></Link>
      <p>Helping neighbors get care to dogs who need it.</p>
      <span>© {new Date().getFullYear()} StreetPaws Connect</span>
    </footer>
  );
}
