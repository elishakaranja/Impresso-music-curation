import { NavLink, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function NavBar() {
  const { logout } = useAuth();
  return (
    <nav className="nav">
      <Link to="/home" className="wordmark">impresso</Link>
      <div className="nav-links">
        <NavLink to="/home" className={({ isActive }) => (isActive ? "active" : "")}>
          today
        </NavLink>
        <NavLink to="/library" className={({ isActive }) => (isActive ? "active" : "")}>
          your library
        </NavLink>
        <button className="btn-quiet" onClick={logout} style={{ fontSize: "0.9rem" }}>
          sign out
        </button>
      </div>
    </nav>
  );
}
