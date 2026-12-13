import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useReports, getApiErrorMessage } from './hooks/useReports.js';
import ErrorState from './components/common/ErrorState.jsx';
import Loading from './components/common/Loading.jsx';
import ReportCard from './components/reports/ReportCard.jsx';
import ReportFilters from './components/reports/ReportFilters.jsx';

export default function ReportsList({ mine = false }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const params = useMemo(() => {
    const result = {
      page: Number(searchParams.get('page')) || 1,
      limit: 9,
    };
    for (const key of ['search', 'status', 'category', 'urgency', 'latitude', 'longitude', 'radiusKm']) {
      const value = searchParams.get(key);
      if (value) result[key] = value;
    }
    return result;
  }, [searchParams]);
  const filters = useMemo(
    () => ({
      search: searchParams.get('search') || '',
      status: searchParams.get('status') || '',
      category: searchParams.get('category') || '',
      urgency: searchParams.get('urgency') || '',
      latitude: searchParams.get('latitude') || '',
      longitude: searchParams.get('longitude') || '',
      radiusKm: searchParams.get('radiusKm') || '',
    }),
    [searchParams],
  );
  const { data, isPending, isError, error, refetch } = useReports(params, { mine });
  const pagination = data?.pagination;

  function updateFilters(nextFilters) {
    const next = new URLSearchParams();
    for (const key of ['search', 'status', 'category', 'urgency', 'latitude', 'longitude', 'radiusKm']) {
      if (nextFilters[key]) next.set(key, nextFilters[key]);
    }
    if (nextFilters.page && nextFilters.page > 1) next.set('page', String(nextFilters.page));
    setSearchParams(next);
  }

  function changePage(page) {
    updateFilters({ ...filters, page });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (isPending) return <Loading label={mine ? 'Loading your reports' : 'Loading community reports'} />;
  if (isError) {
    return <ErrorState message={getApiErrorMessage(error)} onRetry={refetch} />;
  }

  const reports = data?.items || [];
  return (
    <section className="page-section reports-page">
      <header className="page-heading reports-heading">
        <div>
          <p className="eyebrow">{mine ? 'Your activity' : 'Community reports'}</p>
          <h1>{mine ? 'Reports you’ve shared.' : 'Dogs who need a helping hand.'}</h1>
          <p>
            {mine
              ? 'Follow status updates for the incidents you reported.'
              : 'Browse local reports and follow the progress as volunteers respond.'}
          </p>
        </div>
        <Link className="button button-primary" to="/report">＋ Report a dog</Link>
      </header>

      <ReportFilters
        filters={filters}
        onChange={updateFilters}
        onClear={() => setSearchParams({})}
      />

      {reports.length ? (
        <div className="report-grid">
          {reports.map((report) => <ReportCard key={report._id} report={report} />)}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-paw" aria-hidden="true">🐾</span>
          <h2>{mine ? 'No reports from you yet' : 'No reports match those filters'}</h2>
          <p>{mine ? 'When you submit a report, you can follow it here.' : 'Try a different search or clear the filters.'}</p>
          {mine ? (
            <Link className="button button-primary" to="/report">Submit a report</Link>
          ) : (
            <button type="button" className="button button-secondary" onClick={() => setSearchParams({})}>
              Clear filters
            </button>
          )}
        </div>
      )}

      {pagination && pagination.pages > 1 && (
        <nav className="pagination" aria-label="Report pages">
          <button
            className="button button-secondary"
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => changePage(pagination.page - 1)}
          >
            ← Previous
          </button>
          <span>Page {pagination.page} of {pagination.pages}</span>
          <button
            className="button button-secondary"
            type="button"
            disabled={pagination.page >= pagination.pages}
            onClick={() => changePage(pagination.page + 1)}
          >
            Next →
          </button>
        </nav>
      )}
    </section>
  );
}
