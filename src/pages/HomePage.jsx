import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { usePlayerStore } from "../store/playerStore";
import { useLibraryStore } from "../store/libraryStore";
import SongCard from "../components/SongCard";
import EmptyState from "../components/EmptyState";
import AlertBanner from "../components/AlertBanner";
import api, { getApiErrorMessage } from "../utils/api";
import { saavnToSong } from "../utils/saavn";
import { useViewport } from "../hooks/useViewport";
import { useDocumentMeta } from "../hooks/useDocumentMeta";

export default function HomePage() {
  useDocumentMeta(
    "Home – Song",
    "Your personal music stream — recommendations, recent plays, up next, and collected tracks."
  );
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { history, queue, currentSong } = usePlayerStore();
  const { likedSongs } = useLibraryStore();
  const [recommended, setRecommended] = useState([]);
  const [loadingRec, setLoadingRec] = useState(false);
  const [recError, setRecError] = useState("");
  const { isCompact, isMobile, isWide } = useViewport();

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  // Fetch recommendations based on most recent history
  useEffect(() => {
    const fetchRec = async () => {
      const seed = history[0] || likedSongs[0];
      if (!seed) return;

      setLoadingRec(true);
      setRecError("");
      try {
        const { data } = await api.get(`/api/saavn/songs/${seed.id}/suggestions?limit=15`);
        if (data.success && data.data) {
          setRecommended(data.data.map(saavnToSong).slice(0, 10));
        }
      } catch (e) {
        console.error("Home suggestions failed:", e);
        setRecError(getApiErrorMessage(e, "Could not load recommendations right now."));
      } finally { setLoadingRec(false); }
    };

    // Only fetch if we haven't loaded recommendations for this session yet
    if (recommended.length === 0) {
      fetchRec();
    }
  }, [history[0]?.id, likedSongs[0]?.id]); // Only re-run if the seed changes AND we have no recs

  return (
    <div className="page-container">
      {/* Greeting */}
      <header className="page-header">
        <h1 className="heading-page">
          {greeting}{user?.username ? `, ${user.username}` : ""}
        </h1>
      </header>

      <AlertBanner
        type="error"
        message={recError}
        onDismiss={() => setRecError("")}
        style={{ marginBottom: "20px" }}
      />

      {/* Now Playing Hero */}
      {currentSong && (
        <section style={{ marginBottom: "var(--section-gap)" }}>
          <h2 className="section-eyebrow" style={{ marginBottom: "12px" }}>Current Vibe</h2>
          <div className="glass" style={{
            display: "flex", alignItems: "center", gap: isCompact ? "14px" : "24px",
            borderRadius: "24px", padding: "var(--card-pad)",
            border: "1px solid var(--border-thin)",
            position: "relative",
            overflow: "hidden",
            minWidth: 0,
          }}>
            {/* Background Glow */}
            <div style={{ position: "absolute", top: "-50%", left: "-20%", width: "100%", height: "200%", background: "radial-gradient(circle, rgba(255,255,255,0.05) 0%, transparent 70%)", pointerEvents: "none", zIndex: 0 }} />

            <img src={currentSong.thumbnail} alt="" style={{ width: isMobile ? "80px" : "120px", height: isMobile ? "80px" : "120px", borderRadius: "16px", objectFit: "cover", zIndex: 1, boxShadow: "0 20px 40px rgba(0,0,0,0.4)", border: "1px solid var(--border-thin)", flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0, zIndex: 1 }}>
              <div className="heading-section truncate-line">{currentSong.title}</div>
              <div className={isMobile ? "text-meta truncate-line" : "text-body truncate-line"} style={{ color: "var(--text-secondary)", marginTop: "4px", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600 }}>{currentSong.artist}</div>

              <div style={{ display: "flex", gap: "3px", alignItems: "flex-end", marginTop: "16px", height: "20px" }}>
                {[1,0.6,0.8,0.5,0.9,0.7].map((h, i) => (
                  <div key={i} className="pulse" style={{ width: "3px", background: "white", borderRadius: "2px", height: `${h * 100}%`, animationDelay: `${i * 0.1}s` }} />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <div style={{ display: "grid", gridTemplateColumns: isWide ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)", gap: "var(--section-gap)" }}>
        {/* Left Column */}
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--section-gap)", minWidth: 0 }}>
          {/* Recommended */}
          {recommended.length > 0 && (
            <section style={{ minWidth: 0 }}>
              <h2 className="section-eyebrow" style={{ marginBottom: "12px" }}>Selected For You</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 }}>
                {recommended.slice(0, 6).map((song, i) => <SongCard key={song.id} song={song} index={i} />)}
              </div>
            </section>
          )}

          {/* Recently Played */}
          {history.length > 0 && (
            <section style={{ minWidth: 0 }}>
              <h2 className="section-eyebrow" style={{ marginBottom: "12px" }}>Recent Explorations</h2>
              <div className="stitch-top" style={{ paddingTop: "14px", display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 }}>
                {history.slice(0, 6).map((song, i) => <SongCard key={`${song.id}-${i}`} song={song} index={i} />)}
              </div>
            </section>
          )}
        </div>

        {/* Right Column */}
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--section-gap)", minWidth: 0 }}>
          {/* Up Next */}
          {queue.length > 0 && (
            <section style={{ minWidth: 0 }}>
              <h2 className="section-eyebrow" style={{ marginBottom: "12px" }}>Up Next</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 }}>
                {queue.slice(0, 6).map((song, i) => <SongCard key={song.id} song={song} index={i} />)}
              </div>
            </section>
          )}

          {/* Liked Songs */}
          {likedSongs.length > 0 && (
            <section style={{ minWidth: 0 }}>
              <h2 className="section-eyebrow" style={{ marginBottom: "12px" }}>Collected Works</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 }}>
                {likedSongs.slice(0, 6).map((song, i) => (
                  <SongCard key={song.id} song={song} index={i} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Empty state */}
      {!currentSong && history.length === 0 && likedSongs.length === 0 && recommended.length === 0 && !loadingRec && (
        <EmptyState
          watermark="VOID"
          title="Welcome to the void."
          description="Your stream is quiet. Search for tracks, artists, or playlists to begin your session."
          actionLabel="Explore Search"
          onAction={() => navigate("/search")}
        />
      )}
    </div>
  );
}
