import { NavLink } from "react-router";


export function NavBar() {
  return (
    <nav className="nav-header">
      <div className="flex justify-between w-full">
        <div>
          <NavLink to="/">Home</NavLink> |
          <NavLink to="/challenge">Challenge</NavLink> |
          <NavLink to="/about">About</NavLink>
        </div>
        <div>
          <NavLink to="/login">Login</NavLink>
        </div>
      </div>
    </nav>
  );
}
