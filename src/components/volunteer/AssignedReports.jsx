import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAssignedReports } from '../../hooks/useVolunteer.js';
import { getApiErrorMessage } from '../../hooks/useReports.js';
import ErrorState from '../common/ErrorState.jsx';
import Loading from '../common/Loading.jsx';
import ReportCard from '../reports/ReportCard.jsx';
import ReportActions from './ReportActions.jsx';

export default function AssignedReports() {
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error, refetch } = useAssignedReports(page);

  if (isPending) return <Loading label="Loading your assigned reports" />;
  if (isError) return <ErrorState message={getApiErrorMessage(error)} onRetry={refetch} />;

  const reports = data.items || [];
  const pagination = data.pagination;
  return (
    <section className="assigned-reports-section">
      <div className="section-heading volunteer-section-heading">
        <div>
          <p className="eyebrow">Your rescue work</p>
          <h2>Assigned reports</h2>
          <p>Start a response when you’re on your way, then mark the report resolved when help arrives.</p>
        </div>
        <span className="assigned-count">{pagination.total} assigned</span>
      </div>
      {reports.length ? (
        <div className="volunteer-report-list">
          {reports.map((report) => (
            <article className="volunteer-report-item" key={report._id}>
              <ReportCard report={report} />
              <ReportActions report={report} />
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state volunteer-empty">
          <span className="empty-paw" aria-hidden="true">🐾</span>
          <h3>No reports assigned right now</h3>
          <p>Keep your profile available and an administrator can assign new rescue work.</p>
          <Link className="button button-secondary" to="/reports">Browse community reports</Link>
        </div>
      )}
      {pagination.pages > 1 && (
        <nav className="pagination" aria-label="Assigned report pages">
          <button
            className="button button-secondary"
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            ← Previous
          </button>
          <span>Page {page} of {pagination.pages}</span>
          <button
            className="button button-secondary"
            type="button"
            disabled={page >= pagination.pages}
            onClick={() => setPage((current) => current + 1)}
          >
            Next →
          </button>
        </nav>
      )}
    </section>
  );
}
