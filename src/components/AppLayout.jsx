import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Player from "./Player";
import { applyTheme } from "../utils/theme";
import { useViewport } from "../hooks/useViewport";

export default function AppLayout() {
  const { isMobile } = useViewport();

  // Initialize and Sync Theme
  useEffect(() => {
    applyTheme();
    const handleThemeChange = () => applyTheme();
    window.addEventListener("themechange", handleThemeChange);
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemChange = () => {
      if (localStorage.getItem("theme") === "system") applyTheme();
    };
    mediaQuery.addEventListener("change", handleSystemChange);
    return () => {
      window.removeEventListener("themechange", handleThemeChange);
      mediaQuery.removeEventListener("change", handleSystemChange);
    };
  }, []);

  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      height: "100dvh",
      width: "100%",
      overflow: "hidden",
      background: "var(--bg-void)",
      color: "var(--text-primary)",
      fontFamily: "var(--font-sans)",
      paddingTop: "env(safe-area-inset-top)",
    }}>
      <div style={{ display: "flex", flex: 1, minHeight: 0, minWidth: 0, overflow: "hidden" }}>
        {!isMobile && <Sidebar />}
        <main style={{
          flex: 1,
          minWidth: 0,
          overflowY: "auto",
          overflowX: "hidden",
          /* Extra bottom padding to clear the floating mini player + bottom nav on mobile */
          paddingBottom: isMobile ? "calc(180px + env(safe-area-inset-bottom))" : "120px",
          position: "relative",
          zIndex: 1
        }}>
          <div className="fade-in">
            <Outlet />
          </div>
        </main>
      </div>
      <Player />
      {isMobile && <Sidebar />}
    </div>
  );
}
