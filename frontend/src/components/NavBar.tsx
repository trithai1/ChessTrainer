import { NavLink, useNavigate } from "react-router";
import { useAuthStore } from "../store/authStore";
import { logout } from "../services/auth";


export function NavBar() {
  const navLinkStyle = "text-gray-300 p-3 font-bold transition-colors duration-300 ease-in hover:text-black";
  const { user, profile, profileLoading } = useAuthStore();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <nav className="bg-blue-900/80 backdrop-blur-md flex items-center sticky box-border px-7 py-4 m-0 rounded-b-md">
      <div className="flex justify-between w-full">
        <div>
          <NavLink className={navLinkStyle} to="/">Home</NavLink> |
          <NavLink className={navLinkStyle} to="/challenge">Challenge</NavLink> |
          <NavLink className={navLinkStyle} to="/about">About</NavLink>
        </div>
        <div>
          { user && <div className="flex gap-3">
            { !profileLoading && (profile ? <p className="text-blue-200 font-bold">{profile.username}</p> : <NavLink className="text-blue-200 font-bold" to="/setup-profile">(Setup Profile)</NavLink>) }
            <button className="text-gray-300 font-bold transition-colors duration-300 ease-in hover:text-red-400" type="button" onClick={handleLogout}>Logout</button>
          </div> }
          
          { !user && <NavLink className={navLinkStyle} to="/login">Login</NavLink> }
        </div>
      </div>
    </nav>
  );
}
