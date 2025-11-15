import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function AdminLoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    if (username === "tuba" && password === "tuba") {
      // Set admin authentication in localStorage
      localStorage.setItem('adminToken', 'admin-token-123');
      localStorage.setItem('adminUser', JSON.stringify({ username: 'tuba', role: 'admin' }));
      localStorage.setItem('isAdminLoggedIn', 'true');
      
      console.log('Admin login successful, navigating to dashboard');
      navigate("/admin/dashboard");
    } else {
      alert("Invalid credentials");
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center">
      <form onSubmit={handleLogin} className="bg-neutral-900 p-8 rounded-lg shadow-lg w-96">
        <h2 className="text-2xl text-red-500 font-bold mb-6 text-center">Admin Login</h2>
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="mb-4 w-full p-2 rounded bg-neutral-800 text-white"
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mb-6 w-full p-2 rounded bg-neutral-800 text-white"
        />
        <button type="submit" className="w-full bg-red-500 hover:bg-red-600 py-2 rounded">
          Login
        </button>
      </form>
    </div>
  );
}
