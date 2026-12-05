import { NavLink } from 'react-router-dom';

/** Side menu of a dashboard. `items` is a list of { to, label } (see navigation.js). */
export default function Sidebar({ title, items }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-title">{title}</div>
      <nav className="sidebar-nav">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            // "end" stops "/admin/studios" from also lighting up on "/admin/studios/pending".
            end
            className={({ isActive }) => (isActive ? 'sidebar-link active' : 'sidebar-link')}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
