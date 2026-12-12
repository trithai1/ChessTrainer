import { NavLink } from "react-router";

export function RegisterConfirmation() {
  return (
    <div className="relative game h-screen flex flex-col">
      <div className="
        flex flex-col
        items-center
        bg-black/15 backdrop-blur-[2px]
        border-3 border-white/20
        rounded-xl shadow-2xl
        p-5 sm:p-8 md:p-12
        gap-2 md:gap-4
        font-bold text-black
      ">
        <p>A confirmation has been sent to your email.</p>
        <p>Confirm your registration to complete your account.</p>
        <NavLink className="text-center bg-blue-700/60 backdrop-blur-[2px] py-2 px-4 rounded-xl text-gray-100 text-base md:text-lg" to="/">Home</NavLink>
      </div>
    </div>
  );
}
