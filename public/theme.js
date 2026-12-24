// Runs before the page is drawn, so a saved theme never flashes the other one first.
try { const t = localStorage.getItem("cs-theme-v2"); if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t); } catch { /* storage blocked */ }
