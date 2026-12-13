import { useState } from 'react';
import { useUpdateAssignedReportStatus } from '../../hooks/useVolunteer.js';

export default function ReportActions({ report }) {
  const mutation = useUpdateAssignedReportStatus();
  const [errorMessage, setErrorMessage] = useState('');
  const nextStatus = report.status === 'assigned'
    ? 'in_progress'
    : report.status === 'in_progress'
      ? 'resolved'
      : null;
  const actionLabel = nextStatus === 'in_progress' ? 'Start responding' : 'Mark resolved';

  if (!nextStatus) return null;

  async function handleAction() {
    setErrorMessage('');
    try {
      await mutation.mutateAsync({ reportId: report._id, status: nextStatus });
    } catch (error) {
      setErrorMessage(error.response?.data?.error?.message || 'Could not update this report.');
    }
  }

  return (
    <div className="volunteer-report-action">
      {errorMessage && <p className="form-alert" role="alert">{errorMessage}</p>}
      <button
        className={`button ${nextStatus === 'resolved' ? 'button-secondary' : 'button-primary'}`}
        type="button"
        disabled={mutation.isPending}
        onClick={handleAction}
      >
        {mutation.isPending ? 'Updating…' : actionLabel}
      </button>
    </div>
  );
}
