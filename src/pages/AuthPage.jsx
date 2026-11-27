import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { useDocumentMeta } from "../hooks/useDocumentMeta";
import AlertBanner from "../components/AlertBanner";
import { toast } from "../store/toastStore";
import { getApiErrorMessage } from "../utils/api";

export default function AuthPage() {
  const [mode, setMode] = useState("login"); // login | signup
  useDocumentMeta(
    mode === "signup" ? "Sign Up – Song" : "Log In – Song",
    "Sign in or create a private Song account — no ads, no tracking."
  );
  const [form, setForm] = useState({ email: "", password: "", username: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const { login, signup } = useAuthStore();
  const navigate = useNavigate();

  const handle = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");
    setLoading(true);
    try {
      if (mode === "login") {
        await login(form.email, form.password);
        toast.success("Signed in");
        navigate("/");
      } else {
        await signup(form.email, form.password, form.username);
        const msg = "Account created! Please check your email to confirm, then log in.";
        setSuccess(msg);
        toast.success("Account created! Check your email to confirm.");
        setMode("login");
      }
    } catch (err) {
      const msg = getApiErrorMessage(err, "Something went wrong");
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      height: "100%",
      width: "100%",
      overflowY: "auto",
      overflowX: "hidden",
      background: "var(--bg-void)",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      padding: "calc(20px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom))",
      position: "relative",
    }}>
      {/* Background glow */}
      <div style={{
        position: "fixed", top: "20%", left: "50%", transform: "translateX(-50%)",
        width: "min(600px, 100vw)", height: "min(600px, 100vw)",
        background: "radial-gradient(circle, rgba(255,77,77,0.08) 0%, transparent 70%)",
        pointerEvents: "none",
        zIndex: 0,
      }} />

      <div style={{
        width: "100%",
        maxWidth: "400px",
        margin: "auto 0",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        position: "relative",
        zIndex: 1,
      }}>
        <div className="fade-in glass" style={{
          width: "100%",
          border: "1px solid var(--border-thin)",
          borderRadius: "16px",
          padding: "clamp(24px, 5vw, 36px)",
          minWidth: 0,
        }}>
          {/* Logo */}
          <div style={{ textAlign: "center", marginBottom: "28px" }}>
            <div style={{
              width: "48px", height: "48px",
              background: "var(--text-primary)",
              color: "var(--bg-void)",
              borderRadius: "12px",
              display: "flex", alignItems: "center", justifyContent: "center",
              margin: "0 auto 12px",
              fontSize: "24px",
            }}>♪</div>
            <h1 className="heading-page">Song</h1>
            <p className="text-body-sm" style={{ color: "var(--text-secondary)", marginTop: "4px" }}>
              {mode === "login" ? "Welcome back" : "Create your account"}
            </p>
          </div>

          {/* Toggle */}
          <div style={{
            display: "flex", background: "rgba(255,255,255,0.03)",
            border: "1px solid var(--border-thin)",
            borderRadius: "10px", padding: "4px", marginBottom: "24px",
          }}>
            {["login", "signup"].map((m) => (
              <button key={m} onClick={() => { setMode(m); setError(""); setSuccess(""); }}
                className="text-body-sm"
                style={{
                  flex: 1, padding: "8px", border: "none", cursor: "pointer",
                  borderRadius: "8px", fontWeight: 800,
                  background: mode === m ? "var(--text-primary)" : "transparent",
                  color: mode === m ? "var(--bg-void)" : "var(--text-secondary)",
                  textTransform: "uppercase",
                  transition: "all 0.2s",
                }}>
                {m === "login" ? "Log in" : "Sign up"}
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handle} style={{ display: "flex", flexDirection: "column", gap: "16px", minWidth: 0 }}>
            {mode === "signup" && (
              <input
                placeholder="Username"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                required
                style={inputStyle}
              />
            )}
            <input
              type="email" placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required style={inputStyle}
            />
            <input
              type="password" placeholder="Password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required style={inputStyle}
            />

            <AlertBanner type="error" message={error} onDismiss={() => setError("")} />
            <AlertBanner type="success" message={success} onDismiss={() => setSuccess("")} />

            <button type="submit" disabled={loading} className="text-body" style={{
              padding: "12px", background: "var(--text-primary)", color: "var(--bg-void)",
              border: "none", borderRadius: "10px",
              fontWeight: 800, cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.7 : 1, transition: "all 0.2s",
              fontFamily: "var(--font-display)", textTransform: "uppercase",
            }}>
              {loading ? "..." : mode === "login" ? "Log in" : "Create account"}
            </button>
          </form>
        </div>

        {/* Footer – Privacy Policy link for compliance scanners */}
        <footer className="text-meta" style={{
          marginTop: "24px",
          textAlign: "center",
          color: "#666",
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
          justifyContent: "center",
          alignItems: "center",
        }}>
          <Link
            to="/privacy"
            style={{ color: "#888", textDecoration: "underline" }}
            onMouseEnter={(e) => (e.target.style.color = "#ccc")}
            onMouseLeave={(e) => (e.target.style.color = "#888")}
          >
            Privacy Policy
          </Link>
          <span>•</span>
          <span>© {new Date().getFullYear()} Song</span>
        </footer>
      </div>
    </div>
  );
}

const inputStyle = {
  padding: "12px 14px",
  background: "rgba(255,255,255,0.03)",
  border: "1px solid var(--border-thin)",
  borderRadius: "10px",
  color: "var(--text-primary)",
  fontSize: "var(--text-body)",
  lineHeight: "var(--leading-body)",
  outline: "none",
  width: "100%",
  minWidth: 0,
  fontFamily: "var(--font-sans)",
};
