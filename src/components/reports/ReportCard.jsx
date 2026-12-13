import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge.jsx';

const categoryLabels = {
  stray: 'Stray dog',
  injured: 'Injured dog',
  lost: 'Lost dog',
  abandoned: 'Abandoned',
  aggressive: 'Safety concern',
  other: 'Other concern',
};

const urgencyLabels = {
  low: 'Low urgency',
  medium: 'Medium urgency',
  high: 'High urgency',
  critical: 'Urgent',
};

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value));
}

export default function ReportCard({ report }) {
  const image = report.images?.[0];
  return (
    <article className="report-card">
      {image ? (
        <img className="report-card-image" src={image.url} alt={image.altText || 'Reported dog'} />
      ) : (
        <div className="report-card-placeholder" aria-hidden="true"><span>🐾</span></div>
      )}
      <div className="report-card-content">
        <div className="report-card-topline">
          <span className="category-label">{categoryLabels[report.category] || report.category}</span>
          <StatusBadge status={report.status} />
        </div>
        <Link className="report-card-title" to={`/reports/${report._id}`}>
          <h2>{report.title}</h2>
        </Link>
        <p className="report-card-description">{report.description}</p>
        <div className="report-card-meta">
          <span className={`urgency-label urgency-${report.urgency}`}>
            <span aria-hidden="true">●</span> {urgencyLabels[report.urgency] || report.urgency}
          </span>
          <time dateTime={report.createdAt}>{formatDate(report.createdAt)}</time>
        </div>
        <Link className="text-link" to={`/reports/${report._id}`}>View report <span aria-hidden="true">→</span></Link>
      </div>
    </article>
  );
}
