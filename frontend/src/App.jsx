import { useState, useEffect } from "react";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import ChatPage from "./pages/ChatPage";

const SESSION_KEY = "lihua_sentinel_session";

function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
  } catch {
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(loadSession);
  const [page, setPage] = useState(() => {
    const h = window.location.hash;
    if (h === "#chat" && loadSession()) return "chat";
    if (h === "#login") return "login";
    return "landing";
  });

  useEffect(() => {
    const syncHash = () => {
      const h = window.location.hash;
      if (h === "#chat") {
        setPage(loadSession() ? "chat" : "login");
      } else if (h === "#login") {
        setPage("login");
      } else {
        setPage("landing");
      }
    };
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  const goLogin = () => {
    if (user) {
      window.location.hash = "#chat";
      setPage("chat");
      return;
    }
    window.location.hash = "#login";
    window.scrollTo(0, 0);
    setPage("login");
  };

  const goHome = () => {
    window.location.hash = "";
    window.scrollTo(0, 0);
    setPage("landing");
  };

  const handleAuthSuccess = (account) => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(account));
    setUser(account);
    window.location.hash = "#chat";
    setPage("chat");
  };

  const handleLogout = () => {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
    window.location.hash = "#login";
    setPage("login");
  };

  if (page === "chat" && user) {
    return <ChatPage user={user} onLogout={handleLogout} onHome={goHome} />;
  }

  if (page === "login") {
    return <LoginPage onBack={goHome} onAuthSuccess={handleAuthSuccess} />;
  }

  return <LandingPage onOpenLogin={goLogin} />;
}
