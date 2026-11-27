const VARIANTS = {
  error: {
    background: "rgba(255, 77, 77, 0.1)",
    border: "1px solid rgba(255, 77, 77, 0.35)",
    color: "var(--accent)",
  },
  success: {
    background: "rgba(34, 197, 94, 0.1)",
    border: "1px solid rgba(34, 197, 94, 0.35)",
    color: "#22c55e",
  },
  info: {
    background: "var(--bg-glass)",
    border: "1px solid var(--border-thin)",
    color: "var(--text-secondary)",
  },
};

export default function AlertBanner({ type = "error", message, onDismiss, style = {} }) {
  if (!message) return null;
  const variant = VARIANTS[type] || VARIANTS.error;

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className="text-meta wrap-anywhere"
      style={{
        ...variant,
        borderRadius: "10px",
        padding: "10px 14px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "10px",
        fontWeight: 600,
        ...style,
      }}
    >
      <span style={{ flex: 1, minWidth: 0 }}>{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss alert"
          style={{
            background: "none",
            border: "none",
            color: "inherit",
            cursor: "pointer",
            padding: "2px 4px",
            fontSize: "12px",
            lineHeight: 1,
            opacity: 0.75,
            flexShrink: 0,
          }}
        >
          ✕
        </button>
      )}
    </div>
  );
}
