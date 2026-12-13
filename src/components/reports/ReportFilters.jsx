import { useState } from 'react';

const categories = [
  ['stray', 'Stray dog'],
  ['injured', 'Injured dog'],
  ['lost', 'Lost dog'],
  ['abandoned', 'Abandoned'],
  ['aggressive', 'Safety concern'],
  ['other', 'Other concern'],
];

const statuses = [
  ['new', 'New'],
  ['verified', 'Verified'],
  ['assigned', 'Assigned'],
  ['in_progress', 'In progress'],
  ['resolved', 'Resolved'],
  ['closed', 'Closed'],
];

export default function ReportFilters({ filters, onChange, onClear }) {
  const [locationError, setLocationError] = useState('');

  function filterNearby() {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Location access is not available in this browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => onChange({
        ...filters,
        latitude: String(coords.latitude),
        longitude: String(coords.longitude),
        radiusKm: '10',
        page: 1,
      }),
      () => setLocationError('Could not access your location. Check browser permissions and try again.'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }

  return (
    <form
      className="report-filters"
      onSubmit={(event) => {
        event.preventDefault();
        onChange({ ...filters, page: 1 });
      }}
    >
      <label className="filter-search">
        <span className="visually-hidden">Search reports</span>
        <input
          type="search"
          value={filters.search || ''}
          placeholder="Search reports…"
          onChange={(event) => onChange({ ...filters, search: event.target.value, page: 1 })}
        />
      </label>
      <label>
        <span className="visually-hidden">Filter by category</span>
        <select
          value={filters.category || ''}
          onChange={(event) => onChange({ ...filters, category: event.target.value, page: 1 })}
        >
          <option value="">All concerns</option>
          {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label>
        <span className="visually-hidden">Filter by status</span>
        <select
          value={filters.status || ''}
          onChange={(event) => onChange({ ...filters, status: event.target.value, page: 1 })}
        >
          <option value="">All statuses</option>
          {statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label>
        <span className="visually-hidden">Filter by urgency</span>
        <select
          value={filters.urgency || ''}
          onChange={(event) => onChange({ ...filters, urgency: event.target.value, page: 1 })}
        >
          <option value="">All urgency levels</option>
          <option value="low">Low urgency</option>
          <option value="medium">Medium urgency</option>
          <option value="high">High urgency</option>
          <option value="critical">Critical</option>
        </select>
      </label>
      <button className="button button-secondary filter-nearby" type="button" onClick={filterNearby}>
        {filters.latitude ? 'Within 10 km' : 'Near me'}
      </button>
      {filters.latitude && (
        <button
          className="button button-secondary filter-clear"
          type="button"
          onClick={() => onChange({
            ...filters,
            latitude: '',
            longitude: '',
            radiusKm: '',
            page: 1,
          })}
        >
          Clear location
        </button>
      )}
      <button className="button button-secondary filter-clear" type="button" onClick={onClear}>
        Clear filters
      </button>
      {locationError && <p className="filter-location-error" role="alert">{locationError}</p>}
    </form>
  );
}

