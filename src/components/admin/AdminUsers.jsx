import { useState } from 'react';
import { useAdminUsers, useUpdateAdminUser } from '../../hooks/useAdmin.js';
import { getApiErrorMessage } from '../../hooks/useReports.js';
import useAuth from '../../hooks/useAuth.js';
import ErrorState from '../common/ErrorState.jsx';
import Loading from '../common/Loading.jsx';

function UserRow({ user, currentUserId }) {
  const [draft, setDraft] = useState({});
  const [saved, setSaved] = useState(false);
  const updateUser = useUpdateAdminUser();
  const isSelf = user._id === currentUserId;
  const role = draft.role ?? user.role;
  const isActive = draft.isActive ?? user.isActive;

  return (
    <article className="admin-user-row">
      <div className="admin-user-identity">
        <strong>{user.name}</strong>
        <span>{user.email}</span>
        <small>{user.isEmailVerified ? 'Email verified' : 'Email not verified'}</small>
      </div>
      <label>
        Role
        <select
          value={role}
          disabled={isSelf}
          onChange={(event) => { setDraft((current) => ({ ...current, role: event.target.value })); setSaved(false); }}
        >
          <option value="user">User</option>
          <option value="volunteer">Volunteer</option>
          <option value="admin">Admin</option>
        </select>
      </label>
      <label className="admin-user-active">
        <input
          type="checkbox"
          checked={isActive}
          disabled={isSelf}
          onChange={(event) => { setDraft((current) => ({ ...current, isActive: event.target.checked })); setSaved(false); }}
        />
        Active
      </label>
      <button
        className="button button-secondary"
        type="button"
        disabled={isSelf || updateUser.isPending || (role === user.role && isActive === user.isActive)}
        onClick={() => updateUser.mutate(
          { userId: user._id, role, isActive },
          { onSuccess: () => { setDraft({}); setSaved(true); } },
        )}
      >
        {updateUser.isPending ? 'Saving...' : 'Save'}
      </button>
      {updateUser.isError && <small className="admin-inline-error" role="alert">{getApiErrorMessage(updateUser.error)}</small>}
      {saved && (
        <small className="admin-save-success" role="status">Changes saved.</small>
      )}
      {isSelf && <small className="admin-self-note">You cannot change your own account.</small>}
    </article>
  );
}

export default function AdminUsers() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const { user: currentUser } = useAuth();
  const params = { page, limit: 12, ...(search ? { search } : {}), ...(role ? { role } : {}) };
  const { data, isPending, isError, error, refetch } = useAdminUsers(params);

  if (isPending) return <Loading label="Loading user management" />;
  if (isError) return <ErrorState message={getApiErrorMessage(error)} onRetry={refetch} />;

  return (
    <section className="admin-panel">
      <div className="admin-toolbar">
        <label>
          Search people
          <input
            type="search"
            value={search}
            maxLength={100}
            placeholder="Name or email"
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
          />
        </label>
        <label>
          Role
          <select value={role} onChange={(event) => { setRole(event.target.value); setPage(1); }}>
            <option value="">All roles</option>
            <option value="user">User</option>
            <option value="volunteer">Volunteer</option>
            <option value="admin">Admin</option>
          </select>
        </label>
      </div>
      {data.items.length ? (
        <div className="admin-user-list">
          {data.items.map((person) => (
            <UserRow key={person._id} user={person} currentUserId={currentUser._id} />
          ))}
        </div>
      ) : (
        <div className="empty-state"><h3>No matching users</h3><p>Try changing the search or role filter.</p></div>
      )}
      {data.pagination.pages > 1 && (
        <nav className="pagination" aria-label="Admin user pages">
          <button className="button button-secondary" type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
          <span>Page {page} of {data.pagination.pages}</span>
          <button className="button button-secondary" type="button" disabled={page >= data.pagination.pages} onClick={() => setPage((value) => value + 1)}>Next</button>
        </nav>
      )}
    </section>
  );
}
