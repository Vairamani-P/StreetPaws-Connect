import { useAdminSummary } from '../../hooks/useAdmin.js';
import { getApiErrorMessage } from '../../hooks/useReports.js';
import ErrorState from '../common/ErrorState.jsx';
import Loading from '../common/Loading.jsx';

const reportStatuses = [
  ['new', 'New'],
  ['verified', 'Verified'],
  ['assigned', 'Assigned'],
  ['in_progress', 'In progress'],
  ['resolved', 'Resolved'],
  ['closed', 'Closed'],
  ['rejected', 'Rejected'],
];

export default function AdminSummary() {
  const { data, isPending, isError, error, refetch } = useAdminSummary();
  if (isPending) return <Loading label="Loading dashboard summary" />;
  if (isError) return <ErrorState message={getApiErrorMessage(error)} onRetry={refetch} />;

  return (
    <section className="admin-summary" aria-label="Platform summary">
      <article className="admin-metric-card">
        <span>Total reports</span>
        <strong>{data.reports.total}</strong>
        <small>{data.reports.byUrgency.critical || 0} critical reports</small>
      </article>
      <article className="admin-metric-card">
        <span>Registered users</span>
        <strong>{data.users.total}</strong>
        <small>{data.users.byRole.volunteer || 0} volunteers</small>
      </article>
      <article className="admin-metric-card">
        <span>Available volunteers</span>
        <strong>{data.users.availableVolunteers}</strong>
        <small>Verified and accepting assignments</small>
      </article>
      <article className="admin-metric-card admin-status-card">
        <span>Reports by status</span>
        <div className="admin-status-counts">
          {reportStatuses.map(([status, label]) => (
            <span key={status}>{label}: <strong>{data.reports.byStatus[status] || 0}</strong></span>
          ))}
        </div>
      </article>
    </section>
  );
}
