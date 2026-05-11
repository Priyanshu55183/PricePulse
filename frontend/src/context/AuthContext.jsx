import { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState("signin");

  useEffect(() => {
    const savedUser = localStorage.getItem("pricepulse_user");
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem("pricepulse_user");
      }
    }
    setLoading(false);
  }, []);

  const signin = async (email, password) => {
    try {
      const mockUser = {
        id: Date.now().toString(),
        email,
        name: email.split("@")[0],
        avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${email}`,
        createdAt: new Date().toISOString(),
      };
      setUser(mockUser);
      localStorage.setItem("pricepulse_user", JSON.stringify(mockUser));
      setShowAuthModal(false);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const signup = async (email, password, name) => {
    try {
      const mockUser = {
        id: Date.now().toString(),
        email,
        name: name || email.split("@")[0],
        avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${email}`,
        createdAt: new Date().toISOString(),
      };
      setUser(mockUser);
      localStorage.setItem("pricepulse_user", JSON.stringify(mockUser));
      setShowAuthModal(false);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const signout = () => {
    setUser(null);
    localStorage.removeItem("pricepulse_user");
  };

  const openAuth = (mode = "signin") => {
    setAuthMode(mode);
    setShowAuthModal(true);
  };

  const closeAuth = () => {
    setShowAuthModal(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        showAuthModal,
        authMode,
        setAuthMode,
        signin,
        signup,
        signout,
        openAuth,
        closeAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}