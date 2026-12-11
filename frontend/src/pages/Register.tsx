import { useRef, useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { register } from "../services/auth";


export function Register() {
  const [message, setMessage] = useState("");
  const [showMessage, setShowMessage] = useState(false);
  const [msgType, setMsgType] = useState("info");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const msgTypeStyle: Record<string, string> = {
    error: "bg-red-300/50 border-2 border-red-600/50",
    success: "bg-green-300/50 border-2 border-green-600/50",
    warning: "bg-orange-300/50 border-2 border-orange-600/50",
    info: "bg-gray-300/50 border-2 border-gray-600/50",
  };

  const navigate = useNavigate();

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function displayMessage(msg: string, type="info") {
    if (msg === "") return;
    if (timerRef.current) clearTimeout(timerRef.current);

    setMessage(msg);
    setShowMessage(true);
    setMsgType(type);

    timerRef.current = setTimeout(() => {
      setShowMessage(false);
    }, 3000);
  }

  async function handleRegister(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const username = formData.get("username")?.toString() ?? "";
    const email = formData.get("email")?.toString() ?? "";
    const password = formData.get("password")?.toString() ?? "";
    const repeatPassword = formData.get("repeatPassword")?.toString() ?? "";

    if (password !== repeatPassword) {
      displayMessage("Both passwords needs to match!", "error");
      return;
    }

    const { error } = await register(email, password);
    if (error) displayMessage(error.message, "error");
    else navigate("/register-confirmation");
  }
  
  return (
    <div className="relative game h-screen flex flex-col">
      <p className={`${msgTypeStyle[msgType]} py-2 px-4 rounded-md font-bold absolute top-0 mt-4 ${
        showMessage ? "opacity-100" : "opacity-0 transition-opacity duration-1000"
      }`}>{message}</p>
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
          Register
        </p>

        <form onSubmit={handleRegister} className="flex flex-col gap-4 md:gap-6">
          <input
            className="w-full min-w-0 border border-white/60 px-4 md:px-6 py-3 md:py-4 rounded-full text-base md:text-lg placeholder:text-white/80 bg-black/20"
            type="text"
            name="username"
            placeholder="Username"
            required
          />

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

          <input
            className="w-full min-w-0 border border-white/60 px-4 md:px-6 py-3 md:py-4 rounded-full text-base md:text-lg placeholder:text-white/80 bg-black/20"
            type="password"
            name="repeatPassword"
            placeholder="Repeat Password"
            required
          />

          <button type="submit" className="rounded-full py-3 md:py-4 text-base md:text-lg bg-gray-100">
            Register
          </button>
        </form>
      </div>
    </div>
  );
}