import { useNavigate } from "react-router-dom";
import { useLibraryStore } from "../store/libraryStore";
import { usePlayerStore } from "../store/playerStore";
import SongCard from "../components/SongCard";
import EmptyState from "../components/EmptyState";
import { useDocumentMeta } from "../hooks/useDocumentMeta";

export default function LikedPage() {
  useDocumentMeta(
    "Liked Songs – Song",
    "Listen to your liked tracks in your private Song collection."
  );
  const navigate = useNavigate();
  const { likedSongs } = useLibraryStore();
  const { playSong } = usePlayerStore();

  const playAll = () => {
    if (!likedSongs.length) return;
    const [first, ...rest] = likedSongs;
    playSong(first, { fromQueue: true, updatedQueue: rest });
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-end", flexWrap: "wrap", gap: "clamp(16px, 4vw, 32px)", marginBottom: "var(--header-gap)" }}>
        <div style={{ width: "clamp(100px, 25vw, 180px)", height: "clamp(100px, 25vw, 180px)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-primary)", flexShrink: 0 }}>
          <div style={{ fontSize: "clamp(72px, 15vw, 140px)", filter: "drop-shadow(0 20px 40px rgba(255,255,255,0.05))", lineHeight: 1 }}>♥</div>
        </div>
        <div style={{ paddingBottom: "4px", flex: "1 1 240px", minWidth: 0 }}>
          <h1 className="heading-hero">Liked Songs</h1>
          <p className="text-meta" style={{ color: "var(--text-secondary)", marginTop: "8px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em" }}>COLLECTION · {likedSongs.length} TRACKS</p>

          <div style={{ display: "flex", gap: "12px", marginTop: "20px" }}>
            {likedSongs.length > 0 && (
              <button onClick={playAll} className="text-body-sm" style={{ padding: "12px 28px", background: "white", color: "black", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: 800, textTransform: "uppercase" }}>
                PLAY ALL
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Empty state */}
      {likedSongs.length === 0 ? (
        <EmptyState
          watermark="SONG"
          title="Your collection is empty."
          description="Tap the heart on any track to save it to your Liked Songs."
          actionLabel="Find Songs"
          onAction={() => navigate("/search")}
        />
      ) : (
        /* Songs list */
        <div className="stitch-top" style={{ paddingTop: "20px", display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 }}>
          {likedSongs.map((song, i) => (
            <SongCard key={song.id} song={song} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
