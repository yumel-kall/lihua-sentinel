import { useState, useEffect } from "react";

const NAV_ITEMS = [
  { id: "top", label: "Home", href: "#top" },
  { id: "features", label: "Tentang Lihua", href: "#features" },
  { id: "stack", label: "Kemampuan", href: "#case-studies" },
  { id: "footer", label: "Kontak", href: "#footer" },
];

export default function Navbar({ onOpenLogin }) {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("top");

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const vh = window.innerHeight;
      setScrolled(y > 32);

      const track = document.querySelector(".hero-scroll-track");
      const cases = document.getElementById("case-studies");
      const footer = document.getElementById("footer");

      const footerTop = footer ? footer.getBoundingClientRect().top : Infinity;
      const casesTop = cases ? cases.getBoundingClientRect().top : Infinity;
      const trackEnd = track ? track.offsetHeight : vh * 2.2;

      // Prioritas paling atas: jika masih dekat puncak halaman, selalu Home
      if (y < trackEnd * 0.28) {
        setActive("top");
      } else if (footerTop <= vh * 0.72) {
        setActive("footer");
      } else if (casesTop <= vh * 0.45) {
        setActive("stack");
      } else {
        setActive("features");
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const handleNavClick = (e, id) => {
    e.preventDefault();
    setActive(id);

    const track = document.querySelector(".hero-scroll-track");
    const cases = document.getElementById("case-studies");
    const footer = document.getElementById("footer");

    if (id === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (id === "features" && track) {
      window.scrollTo({ top: track.offsetHeight * 0.55, behavior: "smooth" });
    } else if (id === "stack" && cases) {
      cases.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (id === "footer" && footer) {
      footer.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <header className={`sentinel-bar ${scrolled ? "is-scrolled" : ""}`}>
      <div className="sentinel-bar-inner">
        <a
          href="#top"
          className="sentinel-bar-brand"
          onClick={(e) => handleNavClick(e, "top")}
        >
          <span className="sentinel-brand-lihua">Lihua</span>{" "}
          <span className="sentinel-brand-gradient">Sentinel</span>
        </a>

        <nav className="sentinel-bar-links" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              className={active === item.id ? "is-active" : ""}
              onClick={(e) => handleNavClick(e, item.id)}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="sentinel-bar-right">
          <button className="sentinel-bar-login" onClick={onOpenLogin}>
            Log in
          </button>
        </div>
      </div>
    </header>
  );
}
