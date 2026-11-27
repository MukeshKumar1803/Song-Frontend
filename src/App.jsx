import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useEffect } from "react";
import { useAuthStore } from "./store/authStore";
import AppLayout from "./components/AppLayout";
import ToastContainer from "./components/ToastContainer";
import AuthPage from "./pages/AuthPage";
import PrivacyPage from "./pages/PrivacyPage";
import NotFoundPage from "./pages/NotFoundPage";
import { unlockAudioSession } from "./utils/audioSession";

const PROTECTED_PATHS = ["/", "/search", "/library", "/liked", "/settings"];

export default function App() {
  const { token, loading, fetchMe } = useAuthStore();

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  // Global Audio Session Unlocker (runs once on first interaction)
  useEffect(() => {
    const unlock = () => {
      unlockAudioSession();
      window.removeEventListener("touchstart", unlock);
      window.removeEventListener("mousedown", unlock);
    };
    window.addEventListener("touchstart", unlock);
    window.addEventListener("mousedown", unlock);
    return () => {
      window.removeEventListener("touchstart", unlock);
      window.removeEventListener("mousedown", unlock);
    };
  }, []);

  // Block copying outside form inputs and editable fields
  useEffect(() => {
    const isEditableNode = (node) => {
      const el = node?.nodeType === Node.TEXT_NODE ? node.parentElement : node;
      return Boolean(el?.closest?.('input, textarea, [contenteditable="true"]'));
    };

    const handleCopy = (e) => {
      if (isEditableNode(e.target)) return;
      const sel = window.getSelection?.();
      const hasNonCollapsedSelection = Boolean(sel && sel.rangeCount > 0 && !sel.isCollapsed);
      if (hasNonCollapsedSelection) {
        if (isEditableNode(sel.anchorNode) && isEditableNode(sel.focusNode)) return;
        e.preventDefault();
        return;
      }
      if (isEditableNode(document.activeElement)) return;
      e.preventDefault();
    };

    document.addEventListener("copy", handleCopy);
    return () => document.removeEventListener("copy", handleCopy);
  }, []);

  if (loading) return null;

  return (
    <BrowserRouter>
      <ToastContainer />
      <Routes>
        {/* Public routes – accessible without authentication */}
        <Route path="/login" element={<AuthPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        {/* Protected app routes */}
        {PROTECTED_PATHS.map((path) => (
          <Route key={path} path={path} element={token ? <AppLayout /> : <AuthPage />} />
        ))}
        {/* Fallback 404 (logged-in users get AppLayout shell + NotFoundPage) */}
        <Route path="*" element={token ? <AppLayout /> : <NotFoundPage standalone />} />
      </Routes>
    </BrowserRouter>
  );
}