import { NavLink, Link } from "react-router-dom";

export default function NavBar() {
  return (
    <nav className="nav">
      <Link to="/home" className="wordmark">impresso</Link>
      <div className="nav-links">
        <NavLink to="/home" className={({ isActive }) => (isActive ? "active" : "")}>
          today
        </NavLink>
        <NavLink to="/library" className={({ isActive }) => (isActive ? "active" : "")}>
          your rooms
        </NavLink>
        <NavLink to="/timeline" className={({ isActive }) => (isActive ? "active" : "")}>
          timeline
        </NavLink>
        <NavLink to="/stayed" className={({ isActive }) => (isActive ? "active" : "")}>
          stayed
        </NavLink>
        <NavLink to="/settings" className={({ isActive }) => (isActive ? "active" : "")} aria-label="Settings" title="settings">
          ⚙
        </NavLink>
      </div>
    </nav>
  );
}
