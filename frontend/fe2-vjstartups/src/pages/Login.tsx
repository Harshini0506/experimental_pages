import { GoogleLogin } from "@react-oauth/google";
import { useNavigate } from "react-router-dom";
import { useUser } from "./UserContext";
import { useState, useEffect } from "react";
import axios from "axios";

const Login = () => {
  const navigate = useNavigate();
  const { setUser } = useUser();
  const [demoUsers, setDemoUsers] = useState<any[]>([]);
  const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true';

  useEffect(() => {
    if (isDemoMode) {
      // Fetch demo users from backend or use local mock if backend is not reachable
      const fetchDemoUsers = async () => {
        try {
          const res = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/auth/demo-users`);
          setDemoUsers(res.data);
        } catch (err) {
          console.error("Failed to fetch demo users:", err);
          // Fallback demo users with nice background images
          setDemoUsers([
            {
              name: 'Student One',
              email: 'student1.demo@vjstartup.com',
              role: 'student1',
              picture: 'https://images.unsplash.com/photo-1523240715639-93f8687f807b?auto=format&fit=crop&q=80&w=400&h=400'
            },
            {
              name: 'Student Two',
              email: 'student2.demo@vjstartup.com',
              role: 'student 2',
              picture: 'https://images.unsplash.com/photo-1543269865-cbf427effbad?auto=format&fit=crop&q=80&w=400&h=400'
            }
          ]);
        }
      };
      fetchDemoUsers();
    }
  }, [isDemoMode]);

  const handleGoogleLogin = async (credentialResponse: any) => {
    if (credentialResponse.credential) {
      const token = credentialResponse.credential;

      const res = await fetch(`${import.meta.env.VITE_AUTH_URL}/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
        credentials: "include",
      });

      const data = await res.json();
      console.log("Logged in user:", data.user);

      setUser(data.user);
      localStorage.setItem("user", JSON.stringify(data.user));
      navigate("/");
    }
  };

  const handleDemoLogin = (user: any) => {
    console.log("Demo login as:", user);
    setUser(user);
    localStorage.setItem("user", JSON.stringify(user));
    navigate("/");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <div className="w-full max-w-4xl p-8 text-center">
        {/* Logo / Title */}
        <div className="mb-12">
          <h1 className="text-4xl font-extrabold text-gray-900 mb-2 relative inline-block">
            {isDemoMode ? "Student Selection" : "Welcome Back 👋"}
            <span className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-24 h-1 bg-yellow-400"></span>
          </h1>
          <p className="text-gray-600 mt-6 text-lg">
            {isDemoMode ? "Select a student profile to continue" : "Sign in to continue to your account"}
          </p>
        </div>

        {isDemoMode ? (
          <div className="flex flex-wrap justify-center gap-12 mt-12">
            {demoUsers.map((user) => (
              <div key={user.email} className="flex flex-col items-center">
                <button
                  onClick={() => handleDemoLogin(user)}
                  className="relative w-64 h-64 rounded-full overflow-hidden group transition-all duration-500 shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 border-4 border-white"
                >
                  {/* Background Image */}
                  <img
                    src={user.picture}
                    alt={user.name}
                    className="w-full h-full object-cover transition-all duration-500"
                  />
                  {/* Overlay */}
                  <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-all duration-500 flex items-center justify-center">
                    <h3 className="text-white text-2xl font-bold tracking-wide">
                      {user.name}
                    </h3>
                  </div>
                </button>
              </div>
            ))}
          </div>
        ) : (
          /* Google Login */
          <div className="flex justify-center my-12">
            <GoogleLogin
              onSuccess={handleGoogleLogin}
              onError={() => console.log("Login Failed")}
            />
          </div>
        )}

        {/* Footer text */}
        <p className="mt-16 text-sm text-gray-400">
          By continuing, you agree to our{" "}
          <a href="/terms" className="text-indigo-500 hover:underline transition-colors">
            Terms
          </a>{" "}
          &{" "}
          <a href="/privacy" className="text-indigo-500 hover:underline transition-colors">
            Privacy Policy
          </a>
        </p>
      </div>
    </div>
  );
};

export default Login;
