import { useState, useEffect, useRef } from "react";
import Navbar from "../components/Navbar";
import AsciiPortal from "../components/AsciiPortal";
import ScrambleText from "../components/ScrambleText";
import FooterWordmark from "../components/FooterWordmark";
import lihuaLogo from "../assets/lihua-logo.png";

const WORDS = ["engineering", "security", "finance", "legal", "operations"];

export default function LandingPage({ onOpenLogin }) {
  const [idx, setIdx] = useState(0);
  const [scrollP, setScrollP] = useState(0);
  const [count, setCount] = useState(819742);
  const trackRef = useRef(null);

  useEffect(() => {
    const wt = setInterval(() => setIdx((p) => (p + 1) % WORDS.length), 2800);
    const ct = setInterval(() => setCount((p) => p + Math.floor(Math.random() * 2) + 1), 2400);
    return () => {
      clearInterval(wt);
      clearInterval(ct);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const track = trackRef.current;
      if (!track) return;
      const totalScrollable = Math.max(1, track.offsetHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, window.scrollY / totalScrollable));
      setScrollP(progress);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Fase 1: teks hero memudar cepat (0 -> 0.42)
  const heroOpacity = Math.max(0, 1 - scrollP / 0.42);
  const heroScale = 1 + scrollP * 0.14;

  // Fase 2: slide "Governed by default" muncul dari dalam black hole (0.48 -> 0.90)
  const slideProgress = Math.max(0, Math.min(1, (scrollP - 0.48) / 0.42));
  const slideEase = slideProgress * slideProgress * (3 - 2 * slideProgress);

  return (
    <div id="top" className="akai-page">
      <Navbar onOpenLogin={onOpenLogin} />

      <div className="global-portal-bg" aria-hidden="true">
        <AsciiPortal scrollProgress={scrollP} />
      </div>

      {/* TRACK STICKY: Black hole membesar -> hero memudar -> ganti ke slide berikutnya */}
      <div ref={trackRef} className="hero-scroll-track">
        <div className="hero-sticky-viewport">


          {/* Slide 1: Hero */}
          <div
            className="hero-center"
            style={{
              opacity: heroOpacity,
              transform: `scale(${heroScale})`,
              pointerEvents: heroOpacity > 0.15 ? "auto" : "none",
            }}
          >
            <h1 className="hero-heading">
              Agentic intelligence for
              <br />
              <span className="hero-word-slot">
                <ScrambleText text={WORDS[idx]} />
              </span>{" "}
              teams
            </h1>
            <p className="hero-desc">
              Build calm, reliable agents that automate repetitive workflows while keeping every action transparent and reversible.
            </p>
            <div className="hero-counter">
              TASKS COMPLETED THIS MONTH: <span>{count.toLocaleString("en-US")}</span>
            </div>
          </div>

          {/* Slide 2: Governed by default (muncul menggantikan hero) */}
          <section
            id="features"
            className={`gov-slide ${slideEase > 0.25 ? "is-active" : ""}`}
            style={{
              opacity: slideEase,
              transform: `scale(${0.92 + slideEase * 0.08}) translateY(${(1 - slideEase) * 28}px)`,
              pointerEvents: slideEase > 0.25 ? "auto" : "none",
            }}
          >
            <div className="gov-icons">
              <div className="mono-card" title="Obrolan Berkonteks">
                <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 18h36a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H26l-12 8V22a4 4 0 0 1 4-4z" strokeOpacity="0.85" />
                  <path d="M22 29h20M22 37h12" strokeOpacity="0.6" />
                </svg>
              </div>
              <div className="mono-card" title="Web Modern & 3D">
                <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="32 10 52 21 52 43 32 54 12 43 12 21 32 10" strokeOpacity="0.85" />
                  <polyline points="12 21 32 32 52 21" strokeOpacity="0.6" />
                  <line x1="32" y1="32" x2="32" y2="54" strokeOpacity="0.6" />
                </svg>
              </div>
              <div className="mono-card" title="Keamanan Defensif">
                <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M32 10l18 8v14c0 11-7.5 18.5-18 22-10.5-3.5-18-11-18-22V18l18-8z" strokeOpacity="0.85" />
                  <path d="M24 32l5 5 11-11" strokeOpacity="0.9" />
                </svg>
              </div>
            </div>
            <div className="gov-copy">
              <h2>Tentang Lihua Sentinel</h2>
              <p>
                Lihua Sentinel adalah asisten AI yang dirancang untuk diskusi teknis yang santai, cepat, dan tetap nyambung. Percakapanmu memiliki memori konteks sehingga kamu bisa bertanya bolak-balik dengan bahasa sehari-hari tanpa harus mengulang penjelasan dari awal.
              </p>
              <p style={{ marginTop: 12 }}>
                Fokus utamanya adalah membantu pengerjaan web 3D, pemrograman web modern, dan keamanan siber defensif. Setiap balasan ditampilkan dengan format rapi dan bisa langsung disalin, sementara kunci API tetap dijaga aman di sisi server.
              </p>
            </div>
          </section>
        </div>
      </div>

      <section id="case-studies" className="cases-section">
        <div className="eyebrow">KEMAMPUAN</div>
        <h2>Sederhana dan langsung pakai</h2>
        <button className="text-link" onClick={onOpenLogin}>
          Masuk ke console →
        </button>

        <div id="stack" className="cases-grid">
          <article className="case-card">
            <h3>Minimalis &amp; Nyaman</h3>
            <p>Tampilan gelap yang bersih dengan respons cepat, format Markdown, dan tombol salin pesan yang langsung berfungsi.</p>
          </article>
          <article className="case-card">
            <h3>Obrolan Nyambung</h3>
            <p>Mendukung riwayat percakapan sehingga kamu bisa berdiskusi bolak-balik dengan bahasa santai tanpa harus mengulang topik.</p>
          </article>
          <article className="case-card">
            <h3>Kunci API Terlindungi</h3>
            <p>Kredensial disimpan aman di konfigurasi server melalui environment variable dan tidak pernah dikirim ke browser pengguna.</p>
          </article>
        </div>
      </section>

      <footer id="footer" className="akai-footer">
        <div className="footer-top">
          <div className="footer-brand">
            <img src={lihuaLogo} alt="Lihua Sentinel" style={{ width: 34, height: 34, borderRadius: 8, objectFit: "cover", marginBottom: 14, display: "block" }} />
            <p>Asisten AI untuk web 3D, pemrograman web modern, dan keamanan siber defensif.</p>
          </div>
          <div className="footer-cols">
            <div>
              <h4>Menu</h4>
              <a href="#features">Overview</a>
              <a href="#login" onClick={(e) => { e.preventDefault(); onOpenLogin(); }}>Mulai Chat</a>
            </div>
            <div>
              <h4>Contact Us</h4>
              <a href="https://github.com/yumel-kall" target="_blank" rel="noopener noreferrer">GitHub</a>
              <a href="https://www.tiktok.com/@leosusumilo" target="_blank" rel="noopener noreferrer">TikTok</a>
              <a href="https://www.instagram.com/miel_liyuri" target="_blank" rel="noopener noreferrer">Instagram</a>
            </div>
          </div>
        </div>

        <FooterWordmark text="lihua" />

        <div className="footer-bottom">
          <span>Lihua Sentinel © 2026</span>
        </div>
      </footer>
    </div>
  );
}
