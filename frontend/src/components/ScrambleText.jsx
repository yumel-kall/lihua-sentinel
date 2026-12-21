import { useState, useEffect } from "react";

const CHARS = "abcdefghijklmnopqrstuvwxyz";

export default function ScrambleText({ text, className = "" }) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    let frame = 0;
    const total = text.length * 4;
    const id = setInterval(() => {
      frame += 1;
      const locked = Math.floor(frame / 4);
      setDisplay(
        text
          .split("")
          .map((ch, idx) => {
            if (ch === " ") return " ";
            if (idx < locked) return text[idx];
            return CHARS[Math.floor(Math.random() * CHARS.length)];
          })
          .join("")
      );
      if (frame >= total) {
        clearInterval(id);
        setDisplay(text);
      }
    }, 28);
    return () => clearInterval(id);
  }, [text]);

  return <span className={className}>{display}</span>;
}
