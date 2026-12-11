import { NavLink } from "react-router";


export function NavBar() {
  const navLinkStyle = "text-gray-300 p-3 font-bold transition-colors duration-300 ease-in hover:text-black";

  return (
    <nav className="bg-blue-900/80 backdrop-blur-md flex items-center sticky box-border px-7 py-4 m-0 rounded-b-md">
      <div className="flex justify-between w-full">
        <div>
          <NavLink className={navLinkStyle} to="/">Home</NavLink> |
          <NavLink className={navLinkStyle} to="/challenge">Challenge</NavLink> |
          <NavLink className={navLinkStyle} to="/about">About</NavLink>
        </div>
        <div>
          <NavLink className={navLinkStyle} to="/login">Login</NavLink>
        </div>
      </div>
    </nav>
  );
}
