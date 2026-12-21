import { useState, useRef } from "react";
import AsciiPortal from "../components/AsciiPortal";

const USERS_KEY = "lihua_sentinel_users";

function loadUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
  } catch {
    return [];
  }
}

export default function LoginPage({ onBack, onAuthSuccess }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [status, setStatus] = useState({ type: "", text: "" });
  const [glow, setGlow] = useState({ x: 50, y: 20, active: false });
  const panelRef = useRef(null);

  const handleMouseMove = (e) => {
    const rect = panelRef.current?.getBoundingClientRect();
    if (!rect) return;
    setGlow({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setStatus({ type: "", text: "" });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    if (!cleanEmail || !password.trim()) {
      setStatus({ type: "error", text: "Masukkan email dan password terlebih dahulu." });
      return;
    }

    if (mode === "register") {
      if (!cleanName) {
        setStatus({ type: "error", text: "Masukkan nama lengkap untuk membuat akun." });
        return;
      }
      if (password.length < 6) {
        setStatus({ type: "error", text: "Password minimal 6 karakter." });
        return;
      }

      const users = loadUsers();
      if (users.some((u) => u.email === cleanEmail)) {
        setStatus({ type: "error", text: "Email sudah terdaftar. Silakan Masuk." });
        return;
      }

      const newUser = { name: cleanName, email: cleanEmail, password };
      localStorage.setItem(USERS_KEY, JSON.stringify([...users, newUser]));
      onAuthSuccess({ name: cleanName, email: cleanEmail });
      return;
    }

    // Mode Masuk
    const users = loadUsers();
    const found = users.find(
      (u) => u.email === cleanEmail && u.password === password
    );

    if (!found) {
      setStatus({
        type: "error",
        text: "Akun belum ditemukan atau password salah. Coba Daftar dulu.",
      });
      return;
    }

    onAuthSuccess({ name: found.name, email: found.email });
  };

  return (
    <div className="login-split-page">
      <div className="login-bg-shift">
        <AsciiPortal scrollProgress={0} offsetX={-0.34} />
      </div>

      <header className="login-minimal-bar">
        <button
          className="login-home-trigger"
          onClick={onBack}
          aria-label="Back to landing page"
        >
          <span className="login-home-arrow">←</span>
          <span className="sentinel-brand-lihua">Lihua</span>
          <span className="sentinel-brand-gradient">Sentinel</span>
        </button>

        <span className="login-env-badge">AKSES PENGGUNA</span>
      </header>

      <main className="login-split-grid">
        <section className="login-showcase">
          <p className="login-showcase-eyebrow">LIHUA SENTINEL</p>
          <h2>
            Ruang diskusi<br /><span className="sentinel-brand-gradient">yang nyambung.</span>
          </h2>
          <p className="login-showcase-desc">
            Workspace terisolasi untuk memantau agen, log eksekusi, dan kontrol
            penuh di atas arsitektur Rust &amp; Axum.
          </p>
        </section>

        <section
          ref={panelRef}
          className="login-panel-dock"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setGlow((g) => ({ ...g, active: false }))}
          style={{
            "--mx": `${glow.x}%`,
            "--my": `${glow.y}%`,
            "--spot-opacity": glow.active ? 1 : 0,
          }}
        >
          <div className="login-panel-inner">
            <div className="login-mode-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                className={mode === "login" ? "is-active" : ""}
                onClick={() => switchMode("login")}
              >
                Masuk
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "register"}
                className={mode === "register" ? "is-active" : ""}
                onClick={() => switchMode("register")}
              >
                Daftar
              </button>
            </div>

            <div className="login-anim-item" style={{ "--d": "0.06s" }}>
              <div className="login-eyebrow">
                {mode === "register" ? "NEW OPERATOR" : "MASUK AKUN"}
              </div>
              <h1>{mode === "register" ? "Daftar" : "Selamat datang kembali"}</h1>
              <p className="login-sub">
                {mode === "register"
                  ? "Daftar dulu untuk masuk ke ruang chat Lihua Sentinel."
                  : "Masuk untuk melanjutkan percakapanmu bersama Lihua Sentinel."}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="login-form">
              {mode === "register" && (
                <label className="login-anim-item" style={{ "--d": "0.1s" }}>
                  <span>Nama</span>
                  <input
                    type="text"
                    placeholder="Nama kamu"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                  />
                </label>
              )}

              <label className="login-anim-item" style={{ "--d": "0.16s" }}>
                <span>Email</span>
                <input
                  type="email"
                  placeholder="you@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </label>

              <label className="login-anim-item" style={{ "--d": "0.22s" }}>
                <span>Password</span>
                <div className="login-pass-wrap">
                  <input
                    type={showPass ? "text" : "password"}
                    placeholder="Minimal 6 karakter"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={
                      mode === "register" ? "new-password" : "current-password"
                    }
                  />
                  <button
                    type="button"
                    className="login-pass-toggle"
                    onClick={() => setShowPass((p) => !p)}
                    aria-label={showPass ? "Hide password" : "Show password"}
                  >
                    {showPass ? "Hide" : "Show"}
                  </button>
                </div>
              </label>

              <button
                type="submit"
                className="login-submit-shimmer login-anim-item"
                style={{ "--d": "0.28s" }}
              >
                <span>
                  {mode === "register" ? "Daftar & enter chat" : "Masuk"}
                </span>
              </button>

              {status.text && (
                <div
                  className={`login-status ${
                    status.type === "error" ? "is-error" : ""
                  }`}
                >
                  {status.text}
                </div>
              )}
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
