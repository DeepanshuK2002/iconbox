"use client";

import { useEffect, useState } from "react";
import UiIcon from "./UiIcon";

/** Light/dark switch; stores the choice in localStorage under the same key
 * the layout's pre-paint script reads. */
export default function ThemeToggle() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  }, []);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("iconbox:theme", next);
    } catch {}
    setTheme(next);
  };

  return (
    <button className="icon-button" onClick={toggle} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} appearance`}>
      <UiIcon name={theme === "dark" ? "moon" : "sunMax"} />
    </button>
  );
}
