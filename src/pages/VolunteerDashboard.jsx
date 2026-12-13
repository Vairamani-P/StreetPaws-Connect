import AssignedReports from '../components/volunteer/AssignedReports.jsx';
import VolunteerProfile from '../components/volunteer/VolunteerProfile.jsx';
import useAuth from '../hooks/useAuth.js';

export default function VolunteerDashboard() {
  const { user } = useAuth();
  return (
    <div className="page-section volunteer-dashboard">
      <header className="page-heading">
        <p className="eyebrow">Volunteer workspace</p>
        <h1>Thank you for showing up, {user.name.split(' ')[0]}.</h1>
        <p>Manage your availability and take action on the reports assigned to you.</p>
      </header>
      <VolunteerProfile />
      <AssignedReports />
    </div>
  );
}
