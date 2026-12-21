import ReactMarkdown from "react-markdown";
import { useState, useRef, useEffect } from "react";

const STORAGE_KEY = "lihua_sentinel_threads_v1";
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

const QUICK_PROMPTS = [
  "Tips optimasi performa React Three Fiber",
  "Cara mengamankan API dari serangan umum",
  "Ide desain UI web 3D yang ringan",
  "Bantu review atau debug potongan kode",
];

function createThread(title = "New conversation") {
  return {
    id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title,
    updatedAt: Date.now(),
    messages: [],
  };
}

function loadThreads() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (Array.isArray(raw) && raw.length > 0) return raw;
  } catch {
    // ignore corrupt storage
  }
  return [createThread("Chat baru")];
}

function formatTime() {
  return new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ChatPage({ user, onLogout, onHome }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [threads, setThreads] = useState(loadThreads);
  const [activeId, setActiveId] = useState(() => loadThreads()[0].id);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [backendStatus, setBackendStatus] = useState("checking"); // "online" | "offline" | "checking"
  const [copiedId, setCopiedId] = useState(null);

  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  const activeThread = threads.find((t) => t.id === activeId) || threads[0];

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
  }, [threads]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeThread?.messages?.length, sending]);

  // Cek kesehatan backend Axum secara ringan saat masuk halaman chat
  useEffect(() => {
    let alive = true;
    fetch(`${API_BASE}/health`, { method: "GET" })
      .then((res) => {
        if (alive) setBackendStatus(res.ok ? "online" : "offline");
      })
      .catch(() => {
        if (alive) setBackendStatus("offline");
      });
    return () => {
      alive = false;
    };
  }, []);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  const updateActiveThread = (updater) => {
    setThreads((prev) =>
      prev.map((t) => (t.id === activeThread.id ? updater(t) : t))
    );
  };

  const handleNewThread = () => {
    const next = createThread("New conversation");
    setThreads((prev) => [next, ...prev]);
    setActiveId(next.id);
    setInput("");
  };

  const handleDeleteThread = (e, id) => {
    e.stopPropagation();
    setThreads((prev) => {
      const filtered = prev.filter((t) => t.id !== id);
      if (filtered.length === 0) {
        const fresh = createThread("Chat baru");
        setActiveId(fresh.id);
        return [fresh];
      }
      if (activeId === id) setActiveId(filtered[0].id);
      return filtered;
    });
  };

  const sendMessage = async (overrideText) => {
    const text = (overrideText ?? input).trim();
    if (!text || sending) return;

    const userMsg = {
      id: `m_${Date.now()}`,
      role: "user",
      text,
      time: formatTime(),
    };

    updateActiveThread((t) => ({
      ...t,
      title:
        t.messages.length === 0
          ? text.slice(0, 32) + (text.length > 32 ? "..." : "")
          : t.title,
      updatedAt: Date.now(),
      messages: [...t.messages, userMsg],
    }));

    setInput("");
    setSending(true);

    try {
      const riwayat = (activeThread.messages || [])
        .filter((m) => !m.isError && m.text && m.text.trim())
        .slice(-20)
        .map((m) => ({
          role: m.role === "user" ? "user" : "model",
          text: m.text,
        }));

      const session = JSON.parse(localStorage.getItem("lihua_sentinel_session") || "null");
      const token = session?.token || "";

      const res = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ pesan: text, riwayat }),
      });

      if (res.status === 401) {
        throw new Error("Sesi login tidak valid atau kedaluwarsa. Silakan masuk ulang.");
      }

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      setBackendStatus("online");

      const replyText =
        data.balasan ||
        data.reply ||
        data.response ||
        data.message ||
        data.content ||
        (typeof data === "string" ? data : JSON.stringify(data, null, 2));

      updateActiveThread((t) => ({
        ...t,
        updatedAt: Date.now(),
        messages: [
          ...t.messages,
          {
            id: `m_${Date.now()}_ai`,
            role: "assistant",
            text: replyText,
            time: formatTime(),
          },
        ],
      }));
    } catch (err) {
      setBackendStatus("offline");
      updateActiveThread((t) => ({
        ...t,
        updatedAt: Date.now(),
        messages: [
          ...t.messages,
          {
            id: `m_${Date.now()}_err`,
            role: "assistant",
            isError: true,
            text: `Gagal terhubung ke backend (${API_BASE}/chat): ${err.message}. Pastikan container backend aktif, CORS mengizinkan localhost:5173, dan path route sudah sesuai.`,
            time: formatTime(),
          },
        ],
      }));
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleCopy = async (id, text) => {
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.left = "-9999px";
      textarea.style.top = "-9999px";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      try {
        copied = document.execCommand("copy");
      } finally {
        document.body.removeChild(textarea);
      }
    }

    if (copied) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    }
  };

  const initials = (user?.name || user?.email || "U")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className={`s-chat-shell ${desktopCollapsed ? "is-desktop-collapsed" : ""}`}>
      <div className="s-chat-ambient" aria-hidden="true" />

      {/* Sidebar */}
      <div className={`s-chat-backdrop ${sidebarOpen ? "is-open" : ""}`} onClick={() => setSidebarOpen(false)} />
      <aside className={`s-chat-sidebar ${sidebarOpen ? "is-open" : ""}`}>
        <div className="s-chat-sidebar-head">
          <button className="s-chat-brand" onClick={onHome}>
            <span className="sentinel-brand-lihua">Lihua</span>{" "}
            <span className="sentinel-brand-gradient">Sentinel</span>
          </button>
          <button className="s-chat-new-btn" onClick={() => { handleNewThread(); setSidebarOpen(false); }}>
            <span>+</span> New session
          </button>
        </div>

        <div className="s-chat-thread-list">
          <div className="s-chat-section-label">CONVERSATIONS</div>
          {threads.map((t) => (
            <button
              key={t.id}
              className={`s-chat-thread ${t.id === activeThread.id ? "is-active" : ""}`}
              onClick={() => setActiveId(t.id)}
            >
              <span className="s-chat-thread-title">{t.title}</span>
              <span
                className="s-chat-thread-del"
                role="button"
                aria-label="Hapus sesi"
                onClick={(e) => handleDeleteThread(e, t.id)}
              >
                ×
              </span>
            </button>
          ))}
        </div>

        <div className="s-chat-user-card">
          <div className="s-chat-avatar">{initials}</div>
          <div className="s-chat-user-meta">
            <strong>{user?.name || "Operator"}</strong>
            <span>{user?.email || "local@sentinel"}</span>
          </div>
          <button className="s-chat-logout" onClick={onLogout} title="Log out">
            Exit
          </button>
        </div>
      </aside>

      {/* Main area */}
      <main className="s-chat-main">
        <header className="s-chat-topbar">
          <div className="s-chat-topbar-left">
            <button className="s-chat-menu-btn" onClick={() => { if (window.innerWidth <= 768) { setSidebarOpen((v) => !v); } else { setDesktopCollapsed((v) => !v); } }} aria-label="Buka riwayat chat">☰</button>
            <h1>{activeThread.title}</h1>
          </div>
        </header>

        <section className="s-chat-scroll">
          <div className="s-chat-stream">
            {activeThread.messages.length === 0 ? (
              <div className="s-chat-empty">
                <div className="s-chat-empty-orb" aria-hidden="true" />
                <h2>
                  Ask <span className="sentinel-brand-gradient">Sentinel</span> anything
                </h2>
                <p>
                  Siap membantu seputar Web 3D, pemrograman modern, dan keamanan siber.
                </p>

                <div className="s-chat-prompts">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      className="s-chat-prompt-chip"
                      onClick={() => sendMessage(q)}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeThread.messages.map((m) => (
                <article
                  key={m.id}
                  className={`s-msg-row ${m.role === "user" ? "is-user" : "is-assistant"}`}
                >
                  {m.role === "assistant" && (
                    <div className="s-msg-avatar-ai" aria-hidden="true" style={{ overflow: "hidden", padding: 0 }}>
                      <img src="/lihua-avatar.jpeg" alt="Lihua" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </div>
                  )}

                  <div className={`s-msg-content ${m.isError ? "is-error" : ""}`}>
                    <div className="s-msg-bubble">
                      <div className="s-msg-md"><ReactMarkdown>{m.text}</ReactMarkdown></div>
                    </div>
                    <div className="s-msg-meta">
                      <span>{m.time}</span>
                      {m.role === "assistant" && !m.isError && (
                        <button
                          className="s-msg-copy"
                          onClick={() => handleCopy(m.id, m.text)}
                        >
                          {copiedId === m.id ? "Copied" : "Copy"}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))
            )}

            {sending && (
              <article className="s-msg-row is-assistant">
                <div className="s-msg-avatar-ai" aria-hidden="true" style={{ overflow: "hidden", padding: 0 }}>
                  <img src="/lihua-avatar.jpeg" alt="Lihua" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </div>
                <div className="s-msg-bubble s-typing-dots">
                  <span />
                  <span />
                  <span />
                </div>
              </article>
            )}

            <div ref={bottomRef} />
          </div>
        </section>

        {/* Floating Composer */}
        <div className="s-chat-composer-wrap">
          <form
            className="s-chat-composer"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <textarea
              ref={textareaRef}
              rows={1}
              placeholder="Tulis pesan untuk Lihua Sentinel... (Enter kirim, Shift+Enter baris baru)"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button
              type="submit"
              className="s-chat-send-btn"
              disabled={!input.trim() || sending}
              aria-label="Kirim pesan"
            >
              ↑
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
