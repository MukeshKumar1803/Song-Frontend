export default function EmptyState({
  watermark,
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
  compact = false,
  style = {},
}) {
  return (
    <div
      style={{
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: compact ? "24px 12px" : "48px 16px",
        marginTop: compact ? "0" : "32px",
        minWidth: 0,
        ...style,
      }}
    >
      {watermark && (
        <div
          aria-hidden="true"
          className="empty-watermark"
          style={{
            fontSize: compact ? "clamp(1.75rem, 5vw, 2.5rem)" : undefined,
            marginBottom: compact ? "12px" : "18px",
            opacity: 0.1,
            color: "var(--text-primary)",
          }}
        >
          {watermark}
        </div>
      )}

      {title && (
        <p
          className={compact ? "text-body-sm" : "heading-section"}
          style={{
            fontWeight: 700,
            color: "var(--text-primary)",
            marginBottom: description ? "8px" : actionLabel ? "18px" : "0",
          }}
        >
          {title}
        </p>
      )}

      {description && (
        <p
          className={compact ? "text-meta" : "text-body-sm"}
          style={{
            color: "var(--text-secondary)",
            maxWidth: "360px",
            marginBottom: actionLabel || secondaryLabel ? "20px" : "0",
          }}
        >
          {description}
        </p>
      )}

      {(actionLabel || secondaryLabel) && (
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "10px" }}>
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="text-meta"
              style={{
                padding: compact ? "10px 18px" : "12px 24px",
                background: "var(--text-primary)",
                color: "var(--bg-void)",
                border: "none",
                borderRadius: "12px",
                cursor: "pointer",
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
              }}
            >
              {actionLabel}
            </button>
          )}
          {secondaryLabel && onSecondary && (
            <button
              type="button"
              onClick={onSecondary}
              className="text-meta"
              style={{
                padding: compact ? "10px 18px" : "12px 24px",
                background: "transparent",
                color: "var(--text-primary)",
                border: "1px solid var(--border-thin)",
                borderRadius: "12px",
                cursor: "pointer",
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
              }}
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
