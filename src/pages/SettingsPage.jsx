import { useState } from "react";
import { useAuthStore } from "../store/authStore";
import { useLibraryStore } from "../store/libraryStore";
import { toast } from "../store/toastStore";
import AlertBanner from "../components/AlertBanner";
import api, { getApiErrorMessage } from "../utils/api";
import { saavnToSong } from "../utils/saavn";

import { THEMES, getStoredTheme, applyTheme } from "../utils/theme";
import { useDocumentMeta } from "../hooks/useDocumentMeta";

// -- Spotify Import Section --
function SpotifyImport() {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState("idle");
  const [loadingMsg, setLoadingMsg] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const { createPlaylist, addSongToPlaylist } = useLibraryStore();

  const handleImport = async () => {
    if (!url.trim()) {
      setError("Paste a public Spotify playlist URL to import.");
      return;
    }
    setStatus("loading");
    setLoadingMsg("ESTABLISHING CONNECTION...");
    setError("");
    setSuccessMsg("");
    setSaved(false);
    try {
      const { data } = await api.post("/api/saavn/import-spotify", { url: url.trim() });
      setLoadingMsg(`SYNCING ${data.totalTracks} TRACKS...`);
      const matched = [];
      const tracks = data.matched || [];
      for (let i = 0; i < tracks.length; i += 5) {
        const batch = tracks.slice(i, i + 5);
        const results = await Promise.allSettled(
          batch.map(async (track) => {
            const q = encodeURIComponent(`${track.title} ${track.artist}`.trim());
            const { data: d } = await api.get(`/api/saavn/search/songs?query=${q}&limit=3`);
            if (d?.data?.results?.[0]) return saavnToSong(d.data.results[0]);
            throw new Error();
          })
        );
        results.forEach(r => r.status === "fulfilled" && matched.push(r.value));
        setLoadingMsg(`INDEXING: ${matched.length} / ${tracks.length}`);
      }
      setResult({ playlistName: data.playlistName, matched, totalTracks: data.totalTracks });
      setStatus("done");
      toast.success(`Matched ${matched.length} of ${data.totalTracks} tracks`);
    } catch (err) {
      const msg = getApiErrorMessage(err, "Import failed. Ensure the playlist is public.");
      setError(msg);
      setStatus("error");
      toast.error(msg);
    }
  };

  const saveToLibrary = async () => {
    if (!result?.matched?.length || saving || saved) return;
    setSaving(true);
    setError("");
    try {
      const playlist = await createPlaylist(result.playlistName, "Imported from Spotify", { silent: true });
      await Promise.all(result.matched.map(s => addSongToPlaylist(playlist.id, s, { silent: true })));
      setSaved(true);
      const msg = `Saved "${result.playlistName}" (${result.matched.length} tracks) to Library`;
      setSuccessMsg(msg);
      toast.success(msg);
    } catch (err) {
      const msg = getApiErrorMessage(err, "Failed to save imported playlist");
      setError(msg);
      toast.error(msg);
    }
    finally { setSaving(false); }
  };

  return (
    <div style={{ minWidth: 0 }}>
      <p className="text-meta" style={{ color: "var(--text-secondary)", marginBottom: "16px", letterSpacing: "0.04em" }}>SYNC EXTERNAL PLAYLISTS INTO THE VOID</p>
      {status === "idle" || status === "error" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", minWidth: 0 }}>
          <input value={url} onChange={e => setUrl(e.target.value)} placeholder="SPOTIFY URL"
            className="text-body-sm" style={{ width: "100%", minWidth: 0, padding: "14px", background: "var(--bg-glass)", border: "1px solid var(--border-thin)", borderRadius: "12px", color: "white", outline: "none", fontFamily: "var(--font-sans)" }} />
          <AlertBanner type="error" message={error} onDismiss={() => setError("")} />
          <button onClick={handleImport} className="text-meta" style={{ padding: "14px", background: "white", color: "black", border: "none", borderRadius: "12px", fontWeight: 800, cursor: "pointer", textTransform: "uppercase" }}>BEGIN IMPORT</button>
        </div>
      ) : status === "loading" ? (
        <div style={{ textAlign: "center", padding: "32px 0" }}>
          <div className="section-eyebrow" style={{ letterSpacing: "0.2em" }}>{loadingMsg}</div>
        </div>
      ) : status === "done" && result ? (
        <div className="glass" style={{ padding: "var(--card-pad)", borderRadius: "16px", border: "1px solid var(--border-thin)", minWidth: 0 }}>
          <div className="text-body-sm wrap-anywhere" style={{ fontWeight: 800, marginBottom: "8px" }}>{result.playlistName}</div>
          <div className="text-meta" style={{ color: "var(--text-secondary)", marginBottom: "16px" }}>{result.matched.length} / {result.totalTracks} TRACKS MATCHED</div>
          <AlertBanner type="error" message={error} onDismiss={() => setError("")} style={{ marginBottom: "12px" }} />
          <AlertBanner type="success" message={successMsg} style={{ marginBottom: "12px" }} />
          <button onClick={saveToLibrary} className="text-meta" style={{ width: "100%", padding: "14px", background: saved ? "transparent" : "white", color: saved ? "white" : "black", border: saved ? "1px solid var(--border-thin)" : "none", borderRadius: "12px", fontWeight: 800, cursor: "pointer" }}>
            {saving ? "SAVING..." : saved ? "ADDED TO LIBRARY" : "CONFIRM IMPORT"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

// -- Settings Page --
export default function SettingsPage() {
  useDocumentMeta(
    "Settings – Song",
    "Customize your Song theme, import Spotify playlists, and manage your session."
  );
  const { user, logout } = useAuthStore();
  const [currentTheme, setCurrentTheme] = useState(getStoredTheme());

  const setTheme = (theme) => {
    localStorage.setItem("theme", theme);
    applyTheme(theme);
    setCurrentTheme(theme);
    window.dispatchEvent(new Event("themechange"));
    const label = THEMES.find((t) => t.id === theme)?.label || theme;
    toast.success(`Theme saved: ${label}`);
  };

  return (
    <div className="page-container page-container--narrow">
      <header className="page-header">
        <h1 className="heading-page">Settings</h1>
      </header>

      <Section title="IDENTITY">
        <div style={{ display: "flex", alignItems: "center", gap: "16px", minWidth: 0 }}>
          <div style={{ width: "56px", height: "56px", borderRadius: "50%", background: "white", color: "black", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px", fontWeight: 900, flexShrink: 0 }}>
            {user?.username?.[0]?.toUpperCase() || "?"}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="heading-section wrap-anywhere">{user?.username || "GUEST"}</div>
            <div className="text-meta wrap-anywhere" style={{ color: "var(--text-secondary)", marginTop: "4px", textTransform: "uppercase", letterSpacing: "0.05em" }}>{user?.email || "NOT SIGNED IN"}</div>
          </div>
        </div>
      </Section>

      <Section title="AESTHETIC">
        <div style={{ display: "flex", gap: "10px", minWidth: 0 }}>
          {THEMES.map(t => (
            <button key={t.id} onClick={() => setTheme(t.id)} className="glass" style={{
              flex: 1, minWidth: 0, padding: "18px 8px",
              background: currentTheme === t.id ? "var(--text-primary)" : "transparent",
              border: `1px solid ${currentTheme === t.id ? "var(--text-primary)" : "var(--border-thin)"}`,
              borderRadius: "16px", cursor: "pointer",
              display: "flex", flexDirection: "column", alignItems: "center", gap: "8px",
              transition: "0.2s cubic-bezier(0.4, 0, 0.2, 1)",
            }}>
              <span style={{ fontSize: "18px", lineHeight: 1, color: currentTheme === t.id ? "var(--bg-void)" : "var(--text-primary)", fontWeight: 900 }}>{t.icon}</span>
              <span className="section-eyebrow" style={{ color: currentTheme === t.id ? "var(--bg-void)" : "var(--text-primary)", letterSpacing: "0.1em" }}>{t.label}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="EXTERNAL">
        <SpotifyImport />
      </Section>

      <Section title="SYSTEM">
        <SettingRow label="Session" desc="Terminate current authentication">
          <button onClick={logout} className="text-meta" style={{ padding: "10px 20px", background: "transparent", border: "1px solid var(--accent)", borderRadius: "8px", color: "var(--accent)", cursor: "pointer", fontWeight: 800, textTransform: "uppercase", flexShrink: 0 }}>LOGOUT</button>
        </SettingRow>
      </Section>

      <div className="stitch-top" style={{ paddingTop: "28px", textAlign: "center" }}>
        <div className="heading-section" style={{ opacity: 0.2, letterSpacing: "0.5em", paddingLeft: "0.5em" }}>SONG</div>
        <div className="section-eyebrow" style={{ marginTop: "8px" }}>VERSION 2.0.0</div>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: "var(--section-gap)" }}>
      <h2 className="section-eyebrow" style={{ marginBottom: "12px" }}>{title}</h2>
      <div className="glass" style={{ borderRadius: "var(--radius-card)", padding: "var(--card-pad)", border: "1px solid var(--border-thin)", minWidth: 0 }}>
        {children}
      </div>
    </div>
  );
}

function SettingRow({ label, desc, children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px 20px", minWidth: 0 }}>
      <div style={{ flex: "1 1 180px", minWidth: 0 }}>
        <div className="text-body-sm" style={{ fontWeight: 800 }}>{label}</div>
        {desc && <div className="text-meta" style={{ color: "var(--text-secondary)", marginTop: "4px" }}>{desc}</div>}
      </div>
      {children}
    </div>
  );
}
