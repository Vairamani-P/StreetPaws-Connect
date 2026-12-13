import StatusBadge from './StatusBadge.jsx';

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export default function StatusTimeline({ history = [] }) {
  if (!history.length) {
    return <p className="muted-copy">No status updates are available yet.</p>;
  }

  return (
    <ol className="status-timeline">
      {history.map((entry, index) => (
        <li key={`${entry.newStatus}-${entry.createdAt}-${index}`} className="timeline-entry">
          <span className="timeline-dot" aria-hidden="true" />
          <div className="timeline-content">
            <div className="timeline-title">
              <StatusBadge status={entry.newStatus} />
              <time dateTime={entry.createdAt}>{formatDate(entry.createdAt)}</time>
            </div>
            {entry.note && <p>{entry.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
