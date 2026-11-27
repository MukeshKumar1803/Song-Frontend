import { createPortal } from "react-dom";
import { useToastStore } from "../store/toastStore";
import { useViewport } from "../hooks/useViewport";

const VARIANT_STYLES = {
  success: {
    dot: "#22c55e",
    border: "rgba(34, 197, 94, 0.35)",
  },
  error: {
    dot: "var(--accent)",
    border: "rgba(255, 77, 77, 0.45)",
  },
  info: {
    dot: "var(--text-primary)",
    border: "var(--border-thin)",
  },
};

export default function ToastContainer() {
  const { toasts, removeToast } = useToastStore();
  const { isMobile } = useViewport();

  if (!toasts.length) return null;

  return createPortal(
    <div
      style={{
        position: "fixed",
        top: isMobile ? "calc(12px + env(safe-area-inset-top))" : "24px",
        right: isMobile ? "12px" : "24px",
        left: isMobile ? "12px" : "auto",
        width: isMobile ? "auto" : "min(360px, calc(100vw - 48px))",
        zIndex: 10100,
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        pointerEvents: "none",
      }}
    >
      {toasts.map((t) => {
        const variant = VARIANT_STYLES[t.type] || VARIANT_STYLES.info;
        const isError = t.type === "error";
        return (
          <div
            key={t.id}
            role={isError ? "alert" : "status"}
            aria-live={isError ? "assertive" : "polite"}
            className="glass fade-in"
            style={{
              pointerEvents: "auto",
              background: "var(--bg-surface)",
              border: `1px solid ${variant.border}`,
              borderRadius: "14px",
              padding: "12px 14px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
              boxShadow: "0 12px 32px rgba(0, 0, 0, 0.45)",
              minWidth: 0,
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                background: variant.dot,
                flexShrink: 0,
              }}
            />
            <span
              className="text-body-sm wrap-anywhere"
              style={{
                flex: 1,
                color: "var(--text-primary)",
                fontWeight: 500,
              }}
            >
              {t.message}
            </span>
            <button
              type="button"
              onClick={() => removeToast(t.id)}
              aria-label="Dismiss notification"
              style={{
                background: "none",
                border: "none",
                color: "var(--text-muted)",
                cursor: "pointer",
                padding: "4px",
                fontSize: "13px",
                lineHeight: 1,
                flexShrink: 0,
              }}
            >
              ✕
            </button>
          </div>
        );
      })}
    </div>,
    document.body
  );
}
