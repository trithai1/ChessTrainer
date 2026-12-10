import { useState } from "react";
import { NavLink } from "react-router";
import { login, loginWithGoogle } from "../services/auth";


export function Login() {
  const [error, setError] = useState("");

  async function handleLogin(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const email = formData.get("email")?.toString() ?? "";
    const password = formData.get("password")?.toString() ?? "";
    const rememberMe = formData.get("rememberMe")?.toString() ?? "";

    console.log(email, password, rememberMe);

    const { error } = await login(email, password);
    setError(error?.message ?? "");
  }

  async function handleGoogleLogin() {
    const { error } = await loginWithGoogle();
    setError(error?.message ?? "");
  }
  
  return (
    <div className="game h-screen">
      {error !== "" && <div>{error}</div>}
      <div className="
        flex flex-col
        w-[90vw] max-w-lg
        bg-black/15 backdrop-blur-[2px]
        border-3 border-white/20
        rounded-xl shadow-2xl
        p-5 sm:p-8 md:p-12
        gap-4 md:gap-6
      ">
        <p className="self-center font-bold text-3xl md:text-4xl mb-4 text-gray-100">
          Login
        </p>

        <form onSubmit={handleLogin} className="flex flex-col gap-4 md:gap-6">
          <input
            className="w-full min-w-0 border border-white/60 px-4 md:px-6 py-3 md:py-4 rounded-full text-base md:text-lg placeholder:text-white/80 bg-black/20"
            type="text"
            name="username"
            placeholder="Username"
            required
          />

          <input
            className="w-full min-w-0 border border-white/60 px-4 md:px-6 py-3 md:py-4 rounded-full text-base md:text-lg placeholder:text-white/80 bg-black/20"
            type="password"
            name="password"
            placeholder="Password"
            required
          />

          <button type="submit" className="rounded-full py-3 md:py-4 text-base md:text-lg bg-gray-100">
            Login
          </button>

          <div className="flex flex-wrap justify-between items-center gap-4 text-sm md:text-base bg-black/20 p-2 rounded-xl">
            <label className="flex items-center gap-2 text-gray-100 text-lg">
              <input type="checkbox" />
              Remember me
            </label>

            <NavLink className="text-gray-100 text-lg" to="/reset-password">
              Reset password
            </NavLink>
          </div>
        </form>

        <button type="button" onClick={handleGoogleLogin} className="py-3 md:py-4 text-base md:text-lg text-gray-100 bg-black/20 p-2 rounded-xl font-bold text-outline-[.5px]">
          Continue with Google
        </button>
      </div>
    </div>
  );
}