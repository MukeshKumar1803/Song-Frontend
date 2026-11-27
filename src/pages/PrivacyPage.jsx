import { Link } from "react-router-dom";
import { useDocumentMeta } from "../hooks/useDocumentMeta";

export default function PrivacyPage() {
  useDocumentMeta(
    "Privacy Policy – Song",
    "Song Privacy Policy – how we handle your data, audio streaming, and account information."
  );
  return (
    <div
      style={{
        height: "100%",
        width: "100%",
        background: "var(--bg-void, #000000)",
        color: "#e5e5e5",
        overflowY: "auto",
        overflowX: "hidden",
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "calc(32px + env(safe-area-inset-bottom))",
        fontFamily: "var(--font-sans)",
      }}
    >
      <div className="page-container page-container--narrow">
        {/* Back link */}
        <Link
          to="/"
          className="text-body-sm"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            color: "#888",
            textDecoration: "none",
            marginBottom: "28px",
            transition: "color 0.2s",
          }}
          onMouseEnter={(e) => (e.target.style.color = "#fff")}
          onMouseLeave={(e) => (e.target.style.color = "#888")}
        >
          ← Back to Song
        </Link>

        <h1 className="heading-page" style={{ color: "#ffffff", marginBottom: "8px" }}>
          Privacy Policy
        </h1>
        <p className="text-meta" style={{ color: "#888", marginBottom: "var(--header-gap)" }}>
          Last updated: October 2026 &nbsp;|&nbsp; Effective: October 2026
        </p>

        <Section title="1. Who We Are">
          <p>
            Song is a private music player application. We are committed to protecting your
            privacy and handling your personal data transparently.
          </p>
        </Section>

        <Section title="2. Data We Collect">
          <p>We collect only the minimum data necessary to provide the service:</p>
          <ul style={{ listStyleType: "disc", paddingLeft: "20px", display: "flex", flexDirection: "column", gap: "8px" }}>
            <li>
              <strong style={{ color: "#fff" }}>Account information</strong>: Email address and
              username (used for authentication via Supabase).
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Library data</strong>: Your playlists, liked
              songs, and listening preferences stored in our database.
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Session tokens</strong>: Short-lived
              authentication tokens stored in your browser's memory — never in third-party
              advertising cookies.
            </li>
          </ul>
        </Section>

        <Section title="3. Data We Do NOT Collect">
          <ul style={{ listStyleType: "disc", paddingLeft: "20px", display: "flex", flexDirection: "column", gap: "8px" }}>
            <li>We do NOT use Google Analytics, Facebook Pixel, or advertising trackers.</li>
            <li>We do NOT sell, rent, or share your data with advertisers.</li>
            <li>We do NOT track your listening habits for advertising profiling.</li>
            <li>We do NOT access your camera, microphone, or location.</li>
          </ul>
        </Section>

        <Section title="4. Audio Streaming">
          <p>
            Song fetches audio stream URLs on-demand from JioSaavn's public CDN (
            <code className="wrap-anywhere" style={{ color: "#aaa", fontSize: "13px", fontFamily: "var(--font-mono)" }}>*.saavncdn.com</code>). These
            requests are proxied through our backend API. No audio content is stored on our
            servers. Your IP address may be visible to CDN nodes during playback, as with any
            web-based audio player.
          </p>
        </Section>

        <Section title="5. Third-Party Services">
          <p>We use the following third-party services:</p>
          <ul style={{ listStyleType: "disc", paddingLeft: "20px", display: "flex", flexDirection: "column", gap: "8px" }}>
            <li>
              <strong style={{ color: "#fff" }}>Supabase</strong>: Authentication and database
              storage.
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Google Fonts</strong>: Font delivery via
              stylesheet.
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Render.com</strong>: Backend API hosting.
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Cloudflare Pages</strong>: Frontend hosting and
              CDN.
            </li>
          </ul>
        </Section>

        <Section title="6. Data Security">
          <p>
            All communications are encrypted via TLS (HTTPS). We enforce HTTP security headers
            (Content-Security-Policy, HSTS, X-Frame-Options) and use short-lived session tokens
            to protect your account.
          </p>
        </Section>

        <Section title="7. Your Rights">
          <ul style={{ listStyleType: "disc", paddingLeft: "20px", display: "flex", flexDirection: "column", gap: "8px" }}>
            <li>Access, correct, or delete your personal data.</li>
            <li>Withdraw consent at any time by deleting your account.</li>
            <li>Lodge a complaint with a data protection authority.</li>
          </ul>
        </Section>

        <Section title="8. Cookies">
          <p>
            Song does not use advertising or tracking cookies. Only functional session tokens
            required for authentication are stored. No third-party cookies are placed on your
            device.
          </p>
        </Section>

        <Section title="9. Changes to This Policy">
          <p>
            We may update this Privacy Policy from time to time. Material changes will be
            communicated through the app. The "Last updated" date above will reflect the most
            recent revision.
          </p>
        </Section>

        <Section title="10. Contact">
          <p>
            For any privacy-related questions, contact us through the Settings page in the app.
          </p>
        </Section>

        <p
          className="text-meta"
          style={{
            marginTop: "48px",
            color: "#666",
            textAlign: "center",
          }}
        >
          &copy; {new Date().getFullYear()} Song. All rights reserved.
        </p>
      </div>
    </div>
  );
}

/* ── Section helper ──────────────────────────────────────────────────────── */
function Section({ title, children }) {
  return (
    <section style={{ marginBottom: "var(--section-gap)" }}>
      <h2
        className="heading-section"
        style={{
          color: "var(--accent)",
          marginBottom: "12px",
        }}
      >
        {title}
      </h2>
      <div
        className="text-body wrap-anywhere"
        style={{
          color: "#bbb",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        }}
      >
        {children}
      </div>
    </section>
  );
}
