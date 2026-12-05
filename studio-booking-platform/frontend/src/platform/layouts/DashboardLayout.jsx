import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';

/** Used inside PublicLayout for the owner and admin areas: a side menu next to the page. */
export default function DashboardLayout({ title, menu }) {
  return (
    <div className="dashboard">
      <Sidebar title={title} items={menu} />
      <div className="dashboard-content">
        <Outlet />
      </div>
    </div>
  );
}
