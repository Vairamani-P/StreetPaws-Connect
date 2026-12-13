import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdminAudit } from '../../hooks/useAdmin.js';
import { getApiErrorMessage } from '../../hooks/useReports.js';
import ErrorState from '../common/ErrorState.jsx';
import Loading from '../common/Loading.jsx';

const actionLabels = {
  'report.status_changed': 'Report status changed',
  'report.assigned': 'Volunteer assigned',
  'report.unassigned': 'Volunteer unassigned',
  'user.updated': 'User account updated',
};

export default function AdminAuditLog() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const params = { page, limit: 20, ...(action ? { action } : {}) };
  const { data, isPending, isError, error, refetch } = useAdminAudit(params);

  if (isPending) return <Loading label="Loading audit log" />;
  if (isError) return <ErrorState message={getApiErrorMessage(error)} onRetry={refetch} />;

  return (
    <section className="admin-panel">
      <div className="admin-toolbar">
        <label>
          Event type
          <select value={action} onChange={(event) => { setAction(event.target.value); setPage(1); }}>
            <option value="">All events</option>
            {Object.entries(actionLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
      </div>
      {data.items.length ? (
        <ol className="admin-audit-list">
          {data.items.map((event) => (
            <li className="admin-audit-event" key={event._id}>
              <span className="admin-audit-dot" aria-hidden="true" />
              <div>
                <strong>{actionLabels[event.action] || event.action}</strong>
                <p>{event.summary}</p>
                {event.targetType === 'report' && (
                  <Link to={`/reports/${event.targetId}`}>Open report</Link>
                )}
                <small>
                  {event.actor?.name || 'Unknown account'} · {event.actor?.role || 'user'} ·{' '}
                  {new Date(event.createdAt).toLocaleString()}
                </small>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <div className="empty-state"><h3>No audit events yet</h3><p>Administrator activity will appear here as changes are made.</p></div>
      )}
      {data.pagination.pages > 1 && (
        <nav className="pagination" aria-label="Audit log pages">
          <button className="button button-secondary" type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
          <span>Page {page} of {data.pagination.pages}</span>
          <button className="button button-secondary" type="button" disabled={page >= data.pagination.pages} onClick={() => setPage((value) => value + 1)}>Next</button>
        </nav>
      )}
    </section>
  );
}
