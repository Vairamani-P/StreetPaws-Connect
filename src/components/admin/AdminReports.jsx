import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  useAdminReports,
  useAdminReportAssignment,
  useAvailableVolunteers,
  useSetAdminReportStatus,
} from '../../hooks/useAdmin.js';
import { getApiErrorMessage } from '../../hooks/useReports.js';
import ErrorState from '../common/ErrorState.jsx';
import Loading from '../common/Loading.jsx';

const transitions = {
  new: ['verified', 'rejected'],
  verified: ['rejected'],
  assigned: ['in_progress', 'rejected'],
  in_progress: ['resolved', 'rejected'],
  resolved: ['closed', 'in_progress'],
  closed: ['in_progress'],
  rejected: [],
};
const statusNames = {
  new: 'New',
  verified: 'Verified',
  assigned: 'Assigned',
  in_progress: 'In progress',
  resolved: 'Resolved',
  closed: 'Closed',
  rejected: 'Rejected',
};
const dateLabel = (date) => new Date(date).toLocaleDateString();

export default function AdminReports() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const params = { page, limit: 10, ...(status ? { status } : {}), ...(search ? { search } : {}) };
  const reportsQuery = useAdminReports(params);
  const volunteersQuery = useAvailableVolunteers();
  const statusMutation = useSetAdminReportStatus();
  const assignmentMutation = useAdminReportAssignment();
  const mutationError = statusMutation.error || assignmentMutation.error;

  if (reportsQuery.isPending || volunteersQuery.isPending) {
    return <Loading label="Loading report management" />;
  }
  if (reportsQuery.isError) {
    return <ErrorState message={getApiErrorMessage(reportsQuery.error)} onRetry={reportsQuery.refetch} />;
  }
  if (volunteersQuery.isError) {
    return <ErrorState message={getApiErrorMessage(volunteersQuery.error)} onRetry={volunteersQuery.refetch} />;
  }

  const { items, pagination } = reportsQuery.data;
  const volunteers = volunteersQuery.data;

  return (
    <section className="admin-panel">
      <div className="admin-toolbar">
        <label>
          Search reports
          <input
            type="search"
            value={search}
            maxLength={100}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Title, description, or address"
          />
        </label>
        <label>
          Status
          <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            {Object.entries(statusNames).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
      </div>
      {mutationError && <p className="admin-inline-error" role="alert">{getApiErrorMessage(mutationError)}</p>}
      {items.length ? (
        <div className="admin-report-list">
          {items.map((report) => (
            <article className="admin-report-card" key={report._id}>
              <div className="admin-report-main">
                <div className="admin-report-title">
                  <div>
                    <p className="eyebrow">{report.category} · {report.urgency} urgency · {dateLabel(report.createdAt)}</p>
                    <h3>{report.title}</h3>
                  </div>
                  <span className={`status-badge status-${report.status}`}>{statusNames[report.status]}</span>
                </div>
                <p>{report.description}</p>
                {report.assignedVolunteer && (
                  <p className="admin-assignment-note">
                    Assigned to: {report.assignedVolunteer.name || 'Volunteer'}
                  </p>
                )}
                <Link to={`/reports/${report._id}`}>View report and status history</Link>
              </div>
              <div className="admin-report-controls">
                <label>
                  Update status
                  <select
                    value=""
                    disabled={statusMutation.isPending || !transitions[report.status]?.length}
                    onChange={(event) => {
                      if (event.target.value) {
                        statusMutation.mutate({ reportId: report._id, status: event.target.value });
                      }
                    }}
                  >
                    <option value="">{transitions[report.status]?.length ? 'Choose next status' : 'No further changes'}</option>
                    {(transitions[report.status] || []).map((nextStatus) => (
                      <option key={nextStatus} value={nextStatus}>{statusNames[nextStatus]}</option>
                    ))}
                  </select>
                </label>
                {report.status === 'verified' || report.status === 'assigned' ? (
                  <label>
                    Volunteer assignment
                    {report.status === 'assigned' ? (
                      <button
                        className="button button-secondary"
                        type="button"
                        disabled={assignmentMutation.isPending}
                        onClick={() => assignmentMutation.mutate({ reportId: report._id })}
                      >
                        Remove assignment
                      </button>
                    ) : (
                      <select
                        value=""
                        disabled={assignmentMutation.isPending || !volunteers.length}
                        onChange={(event) => {
                          if (event.target.value) {
                            assignmentMutation.mutate({
                              reportId: report._id,
                              volunteerId: event.target.value,
                            });
                          }
                        }}
                      >
                        <option value="">{volunteers.length ? 'Assign available volunteer' : 'No volunteers available'}</option>
                        {volunteers.map((volunteer) => (
                          <option key={volunteer._id} value={volunteer._id}>{volunteer.name}</option>
                        ))}
                      </select>
                    )}
                  </label>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state"><h3>No matching reports</h3><p>Try changing the status filter or search terms.</p></div>
      )}
      {pagination.pages > 1 && (
        <nav className="pagination" aria-label="Admin report pages">
          <button className="button button-secondary" type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
          <span>Page {page} of {pagination.pages}</span>
          <button className="button button-secondary" type="button" disabled={page >= pagination.pages} onClick={() => setPage((value) => value + 1)}>Next</button>
        </nav>
      )}
    </section>
  );
}
