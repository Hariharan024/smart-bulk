import { createContext, useContext, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { getToken, request, setToken } from "./api.js";
import { Spinner } from "./ui.jsx";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    // The resident app can hand off an admin session as #token=... so one
    // sign-in opens the console without asking for the password again.
    const url = new URL(window.location.href);
    const hashParams = new URLSearchParams(url.hash.startsWith("#") ? url.hash.slice(1) : "");
    const incomingToken = hashParams.get("token") || url.searchParams.get("token");
    if (incomingToken) {
      setToken(incomingToken);
      hashParams.delete("token");
      url.searchParams.delete("token");
      const nextHash = hashParams.toString() ? `#${hashParams.toString()}` : "";
      window.history.replaceState({}, "", url.pathname + url.search + nextHash);
    }

    if (!getToken()) {
      setLoading(false);
      return () => {
        active = false;
      };
    }
    request("/auth/me")
      .then((data) => {
        if (!active) return;
        if (data.user.role !== "ADMIN") {
          setToken(null);
          setUser(null);
          return;
        }
        setUser(data.user);
      })
      .catch(() => {
        setToken(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener("smartbulk:unauthorized", onUnauthorized);
    return () => window.removeEventListener("smartbulk:unauthorized", onUnauthorized);
  }, []);

  async function login(email, password) {
    const data = await request("/auth/login", {
      method: "POST",
      body: { email, password },
      token: null,
    });
    if (data.user.role !== "ADMIN") {
      throw new Error("This account is a resident account. Use the resident app instead.");
    }
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}

export function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="boot-screen">
        <Spinner label="Checking your session" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
