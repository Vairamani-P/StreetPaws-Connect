import { Link } from 'react-router-dom';
import { useReports } from '../hooks/useReports.js';
import ErrorState from './common/ErrorState.jsx';
import Loading from './common/Loading.jsx';
import ReportCard from './reports/ReportCard.jsx';

const steps = [
  {
    number: '01',
    title: 'Share what you saw',
    description: 'Tell us where the dog is and what kind of help they may need.',
  },
  {
    number: '02',
    title: 'Local help gets connected',
    description: 'Rescue volunteers review reports and coordinate a response.',
  },
  {
    number: '03',
    title: 'Follow the progress',
    description: 'Check the report status as the community works together.',
  },
];

export default function Home() {
  const { data, isPending, isError, error, refetch } = useReports({ page: 1, limit: 3 });

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="hero-copy">
          <p className="eyebrow"><span className="hero-live-dot" /> A neighborhood network for animal care</p>
          <h1>Small actions.<br /><span>Safer streets</span><br />for every paw.</h1>
          <p className="hero-description">
            Spot a dog who needs help? Share what you know and connect with people nearby who can make a difference.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" to="/report">＋ Report a dog</Link>
            <Link className="button button-secondary" to="/reports">Explore reports <span aria-hidden="true">→</span></Link>
          </div>
          <div className="hero-trust">
            <span className="trust-icon" aria-hidden="true">✓</span>
            <span>Built for neighbors, volunteers, and rescue teams</span>
          </div>
        </div>
        <div className="hero-illustration" aria-label="Illustration of a dog waiting for care" role="img">
          <div className="hero-sun" />
          <div className="hero-circle hero-circle-one" />
          <div className="hero-circle hero-circle-two" />
          <div className="hero-leaf leaf-one" />
          <div className="hero-leaf leaf-two" />
          <div className="hero-dog">
            <div className="dog-ear dog-ear-left" />
            <div className="dog-ear dog-ear-right" />
            <div className="dog-body" />
            <div className="dog-head">
              <span className="dog-eye eye-left" />
              <span className="dog-eye eye-right" />
              <span className="dog-muzzle" />
              <span className="dog-nose" />
            </div>
            <div className="dog-tail" />
            <div className="dog-leg leg-one" />
            <div className="dog-leg leg-two" />
          </div>
          <div className="hero-caption"><span>♥</span> Here when they need us</div>
        </div>
      </section>

      <section className="how-section">
        <div className="section-heading">
          <p className="eyebrow">Together, it adds up</p>
          <h2>From the first sighting to a helping hand.</h2>
          <p>Simple steps make it easier for a caring community to respond.</p>
        </div>
        <div className="steps-grid">
          {steps.map((step) => (
            <article className="step-card" key={step.number}>
              <span className="step-number">{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="latest-section">
        <div className="section-heading latest-heading">
          <div>
            <p className="eyebrow">The community board</p>
            <h2>Reports that need a little attention.</h2>
          </div>
          <Link className="text-link" to="/reports">See all reports <span aria-hidden="true">→</span></Link>
        </div>
        {isPending ? (
          <Loading label="Loading recent reports" />
        ) : isError ? (
          <ErrorState message={error.response?.data?.error?.message || 'Recent reports are unavailable right now.'} onRetry={refetch} />
        ) : data?.items?.length ? (
          <div className="report-grid">
            {data.items.map((report) => <ReportCard key={report._id} report={report} />)}
          </div>
        ) : (
          <div className="empty-state home-empty">
            <span className="empty-paw" aria-hidden="true">🐾</span>
            <h3>No public reports yet</h3>
            <p>If you see a dog who needs help, you can be the first to report it.</p>
            <Link className="button button-primary" to="/report">Share a report</Link>
          </div>
        )}
      </section>

      <section className="home-callout">
        <div>
          <p className="eyebrow">Be someone’s good news</p>
          <h2>Noticed a dog who needs help?</h2>
          <p>A few details can help local volunteers know where to start.</p>
        </div>
        <Link className="button button-light" to="/report">Make a report <span aria-hidden="true">→</span></Link>
      </section>
    </div>
  );
}
