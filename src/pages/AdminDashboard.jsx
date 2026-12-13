import { useState } from 'react';
import AdminAuditLog from '../components/admin/AdminAuditLog.jsx';
import AdminReports from '../components/admin/AdminReports.jsx';
import AdminSummary from '../components/admin/AdminSummary.jsx';
import AdminUsers from '../components/admin/AdminUsers.jsx';
import useAuth from '../hooks/useAuth.js';

const sections = [
  { id: 'reports', label: 'Reports' },
  { id: 'users', label: 'People' },
  { id: 'audit', label: 'Audit log' },
];

export default function AdminDashboard() {
  const [activeSection, setActiveSection] = useState('reports');
  const { user } = useAuth();

  return (
    <div className="page-section admin-dashboard">
      <header className="page-heading">
        <p className="eyebrow">Administration</p>
        <h1>Rescue operations</h1>
        <p>Welcome, {user.name}. Monitor reports, coordinate volunteers, and manage platform access.</p>
      </header>
      <AdminSummary />
      <nav className="admin-tabs" aria-label="Admin dashboard sections">
        {sections.map((section) => (
          <button
            key={section.id}
            type="button"
            className={activeSection === section.id ? 'admin-tab active' : 'admin-tab'}
            aria-current={activeSection === section.id ? 'page' : undefined}
            onClick={() => setActiveSection(section.id)}
          >
            {section.label}
          </button>
        ))}
      </nav>
      <div className="admin-section-heading">
        <div>
          <p className="eyebrow">
            {activeSection === 'reports' ? 'Review and coordinate' : activeSection === 'users' ? 'Account access' : 'Change history'}
          </p>
          <h2>{activeSection === 'reports' ? 'Incident reports' : activeSection === 'users' ? 'People and roles' : 'Administrator activity'}</h2>
        </div>
      </div>
      {activeSection === 'reports' && <AdminReports />}
      {activeSection === 'users' && <AdminUsers />}
      {activeSection === 'audit' && <AdminAuditLog />}
    </div>
  );
}
