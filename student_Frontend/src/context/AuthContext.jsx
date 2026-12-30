import { useState, useEffect, useCallback } from "react";
import api, { setAuthToken } from "../services/api";
import { AuthContext } from "./authContextInstance";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  const checkSession = useCallback(async () => {
    try {
      const res = await api.get("/auth/me");
      const u = res.data?.user;
      if (u && u.role === "STUDENT") {
        setUser(u);
      } else {
        setAuthToken(null);
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsCheckingSession(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    api.get("/auth/me")
      .then((res) => {
        if (cancelled) return;
        const u = res.data?.user;
        if (u && u.role === "STUDENT") {
          setUser(u);
        } else {
          setAuthToken(null);
          setUser(null);
        }
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setIsCheckingSession(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = async (identifier, password) => {
    const res = await api.post("/auth/login", {
      identifier,
      password,
      role: "STUDENT"
    });
    const loggedUser = res.data?.user;
    if (!loggedUser || loggedUser.role !== "STUDENT") {
      throw new Error("Access restricted to Student accounts only. Please use the CAMS Staff portal.");
    }
    if (res.data?.token) {
      setAuthToken(res.data.token);
    }
    setUser(loggedUser);
    return loggedUser;
  };

  const changePassword = async (currentPassword, newPassword) => {
    const res = await api.post("/auth/change-password", {
      currentPassword,
      newPassword
    });
    if (res.data?.token) {
      setAuthToken(res.data.token);
    }
    // Re-fetch /me to preserve full student profile
    const meRes = await api.get("/auth/me");
    if (meRes.data?.user?.role === "STUDENT") {
      setUser(meRes.data.user);
    }
    return res.data;
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Ignore network errors on logout
    } finally {
      setAuthToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isCheckingSession,
        login,
        changePassword,
        logout,
        refreshSession: checkSession
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
