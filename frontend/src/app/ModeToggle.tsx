"use client";

import { useEffect, useState } from "react";

const storageKey = "waktunya-ui-mode";

export default function ModeToggle() {
  const [nightMode, setNightMode] = useState(false);

  useEffect(() => {
    const savedMode = window.localStorage.getItem(storageKey);
    const enabled = savedMode === "night";
    setNightMode(enabled);
    document.documentElement.dataset.uiMode = enabled ? "night" : "day";
  }, []);

  function toggleMode() {
    const nextMode = !nightMode;
    setNightMode(nextMode);
    document.documentElement.dataset.uiMode = nextMode ? "night" : "day";
    window.localStorage.setItem(storageKey, nextMode ? "night" : "day");
  }

  return (
    <button
      className="mode-toggle"
      type="button"
      aria-label={nightMode ? "Aktifkan mode siang" : "Aktifkan mode malam"}
      aria-pressed={nightMode}
      onClick={toggleMode}
    >
      {nightMode ? "Mode siang" : "Mode malam"}
    </button>
  );
}
