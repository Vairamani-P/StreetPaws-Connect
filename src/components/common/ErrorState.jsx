export default function ErrorState({ title = 'Something went wrong', message, onRetry }) {
  return (
    <section className="feedback-panel" role="alert">
      <h2>{title}</h2>
      <p>{message || 'Please try again in a moment.'}</p>
      {onRetry && (
        <button className="button button-secondary" type="button" onClick={onRetry}>
          Try again
        </button>
      )}
    </section>
  );
}
