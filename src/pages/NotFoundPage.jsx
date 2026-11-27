import { useNavigate } from "react-router-dom";
import { useDocumentMeta } from "../hooks/useDocumentMeta";

export default function NotFoundPage({ standalone = false }) {
  useDocumentMeta(
    "404 – Page Not Found – Song",
    "The page you requested could not be found on Song."
  );
  const navigate = useNavigate();

  const card = (
    <div className="page-container page-container--narrow" style={{ margin: "auto 0" }}>
      <div
        className="glass fade-in"
        style={{
          borderRadius: "var(--radius-card)",
          padding: "clamp(28px, 5vw, 48px)",
          border: "1px solid var(--border-thin)",
          textAlign: "center",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "14px",
          minWidth: 0,
        }}
      >
        <div
          aria-hidden="true"
          className="empty-watermark"
          style={{ opacity: 0.14, color: "var(--text-primary)" }}
        >
          404
        </div>
        <span className="section-eyebrow" style={{ color: "var(--accent)" }}>
          Route Not Found
        </span>
        <h1 className="heading-hero">Lost in the void</h1>
        <p className="text-body-sm" style={{ color: "var(--text-secondary)", maxWidth: "400px" }}>
          The page you are looking for does not exist or may have been moved.
        </p>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="text-meta"
          style={{
            marginTop: "8px",
            padding: "12px 28px",
            background: "var(--text-primary)",
            color: "var(--bg-void)",
            border: "none",
            borderRadius: "12px",
            cursor: "pointer",
            fontFamily: "var(--font-display)",
            fontWeight: 800,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
          }}
        >
          Back to Home
        </button>
      </div>
    </div>
  );

  if (!standalone) return card;

  return (
    <div
      style={{
        height: "100%",
        width: "100%",
        overflowY: "auto",
        overflowX: "hidden",
        background: "var(--bg-void)",
        color: "var(--text-primary)",
        fontFamily: "var(--font-sans)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "calc(20px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom))",
      }}
    >
      {card}
    </div>
  );
}
