import { useRef, useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router";
import { login, loginWithGoogle } from "../services/auth";
import googleLogo from "../assets/img/google_icon.png";


export function Login() {
  const [error, setError] = useState("");
  const [showError, setShowError] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function displayError(message: string) {
    if (message === "") return;
    if (timerRef.current) clearTimeout(timerRef.current);

    setError(message);
    setShowError(true);

    timerRef.current = setTimeout(() => {
      setShowError(false);
    }, 3000);
  }

  async function handleLogin(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const email = formData.get("email")?.toString() ?? "";
    const password = formData.get("password")?.toString() ?? "";
    const rememberMe = Boolean(formData.get("rememberMe")?.toString());

    console.log(`remember me: ${rememberMe}`);

    const { error } = await login(email, password);
    if (error) displayError(error.message);
    else navigate("/");
  }

  async function handleGoogleLogin() {
    const { error } = await loginWithGoogle();
    displayError(error?.message ?? "");
  }
  
  return (
    <div className="relative game h-screen flex flex-col">
      <p className={`bg-red-300/50 py-2 px-4 rounded-md border-2 border-red-600/50 font-bold absolute top-0 mt-4 ${
        showError ? "opacity-100" : "opacity-0 transition-opacity duration-1000"
      }`}>{error}</p>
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
            name="email"
            placeholder="Email"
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

          <div className="flex justify-between items-center gap-4 text-sm md:text-lg bg-black/20 p-2 rounded-xl text-gray-100">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="rememberMe"/>
              Remember me
            </label>

            <NavLink to="/reset-password">
              Reset password
            </NavLink>
          </div>
        </form>

        <NavLink className="text-center bg-black/20 p-2 rounded-xl text-gray-100 text-base md:text-lg" to="/register">Register an account</NavLink>

        <button type="button" onClick={handleGoogleLogin} className="py-3 md:py-4 text-base md:text-lg text-gray-100/95 bg-black/20 p-2 rounded-xl flex justify-center items-center gap-4">
          <img src={googleLogo} alt="" className="size-10 object-contain" />
          <p className="leading-none">Signin with Google</p>
        </button>
      </div>
    </div>
  );
}