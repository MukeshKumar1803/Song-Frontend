import { useState } from "react";
import { createPortal } from "react-dom";
import { usePlayerStore } from "../store/playerStore";
import LikeButton from "./LikeButton";
import { useLibraryStore } from "../store/libraryStore";
import { useViewport } from "../hooks/useViewport";
import { getSmallThumbnail } from "../utils/saavn";

function formatDuration(s) {
  if (!s) return "";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

// -- Bottom Sheet --
export function BottomSheet({ song, onClose }) {
  const { playSong, addToQueue } = usePlayerStore();
  const { playlists, addSongToPlaylist, likedSongs, toggleLike } = useLibraryStore();
  const isLiked = likedSongs.some(s => s.id === song.id);

  const addToPlaylist = async (playlistId) => {
    try {
      await addSongToPlaylist(playlistId, song);
      onClose();
    } catch (err) {
      console.error("Add to playlist error:", err);
    }
  };

  const playNext = () => {
    usePlayerStore.getState().playNext(song);
    onClose();
  };

  const addToEnd = () => {
    addToQueue(song);
    onClose();
  };

  const getBottomOffset = () => {
    // Measure the actual mini player so the sheet always clears it
    const miniPlayer = document.querySelector('[data-mini-player="true"]');
    if (miniPlayer) {
      const rect = miniPlayer.getBoundingClientRect();
      return window.innerHeight - rect.top + 8;
    }
    return window.innerWidth <= 768 ? 90 : 24;
  };

  return createPortal(
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 10000, backdropFilter: "blur(4px)" }} />
      <div className="glass" style={{
        position: "fixed",
        bottom: `${getBottomOffset()}px`,
        left: "12px", right: "12px",
        maxWidth: "520px",
        margin: "0 auto",
        borderRadius: "24px",
        zIndex: 10001,
        maxHeight: "70vh",
        display: "flex", flexDirection: "column",
        animation: "slideUp 0.3s cubic-bezier(0.32, 0.72, 0, 1)",
        padding: "var(--card-pad)",
        background: "var(--bg-surface)",
      }}>
        <div style={{ display: "flex", justifyContent: "center", paddingBottom: "16px" }}>
          <div style={{ width: "36px", height: "4px", background: "rgba(255,255,255,0.2)", borderRadius: "2px" }} />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "20px", minWidth: 0 }}>
          <img src={song.thumbnail} alt="" style={{ width: "56px", height: "56px", borderRadius: "12px", objectFit: "cover", border: "1px solid var(--border-thin)", flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="text-body wrap-anywhere" style={{ fontWeight: 700, color: "white" }}>{song.title}</div>
            <div className="text-meta wrap-anywhere" style={{ color: "var(--text-secondary)", marginTop: "2px" }}>{song.artist}</div>
          </div>
        </div>

        <div className="stitch-top" style={{ overflowY: "auto", paddingTop: "12px" }}>
          <SheetItem icon={isLiked ? "♥" : "♡"} label={isLiked ? "Unlike" : "Like"} onClick={() => { toggleLike(song); onClose(); }} />
          <SheetItem icon=">" label="Play now" onClick={() => { playSong(song); onClose(); }} />
          <SheetItem icon=">>" label="Play next" onClick={playNext} />
          <SheetItem icon="+" label="Add to queue" onClick={addToEnd} />

          <div className="stitch-top" style={{ margin: "16px 0", opacity: 0.5 }} />
          <div className="section-eyebrow" style={{ padding: "0 12px 12px" }}>ADD TO PLAYLIST</div>

          {playlists.length === 0 ? (
            <div className="text-meta" style={{ padding: "8px 12px", color: "var(--text-muted)" }}>
              No collections yet — create one in Library.
            </div>
          ) : (
            playlists.map(p => (
              <SheetItem key={p.id} icon="#" label={p.name} onClick={() => addToPlaylist(p.id)} />
            ))
          )}
        </div>
      </div>
      <style>{`@keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }`}</style>
    </>,
    document.body
  );
}

function SheetItem({ icon, label, onClick }) {
  return (
    <div onClick={onClick} style={{
      display: "flex", alignItems: "center", gap: "16px",
      padding: "12px", borderRadius: "12px", cursor: "pointer", transition: "0.2s", minWidth: 0,
    }}
      onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.05)"}
      onMouseLeave={e => e.currentTarget.style.background = "transparent"}
    >
      <span style={{ fontSize: "10px", width: "36px", textAlign: "center", fontWeight: 800, flexShrink: 0 }}>{icon}</span>
      <span className="text-body-sm wrap-anywhere" style={{ fontWeight: 500 }}>{label}</span>
    </div>
  );
}

// -- Song Card --
export default function SongCard({ song, index, onRemove }) {
  const { playSong, currentSong, isPlaying } = usePlayerStore();
  const { isCompact } = useViewport();
  const isActive = currentSong?.id === song.id;
  const [showSheet, setShowSheet] = useState(false);

  return (
    <>
      <div
        onClick={() => playSong(song)}
        style={{
          display: "flex", alignItems: "center",
          gap: isCompact ? "8px" : "14px",
          padding: isCompact ? "10px 8px" : "12px 16px",
          borderRadius: "16px", cursor: "pointer",
          width: "100%", minWidth: 0,
          background: isActive ? "rgba(255,255,255,0.05)" : "transparent",
          border: isActive ? "1px solid var(--border-thin)" : "1px solid transparent",
          transition: "0.2s cubic-bezier(0.4, 0, 0.2, 1)",
        }}
        onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = "rgba(255,255,255,0.03)"; }}
        onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = "transparent"; }}
      >
        <div style={{ width: isCompact ? "20px" : "24px", textAlign: "center", fontSize: "12px", lineHeight: 1.2, fontWeight: 800, color: isActive ? "white" : "var(--text-muted)", flexShrink: 0 }}>
          {isActive && isPlaying ? ">" : (index != null ? index + 1 : "#")}
        </div>

        <img src={getSmallThumbnail(song)} alt="" loading="lazy" decoding="async" style={{ width: isCompact ? "44px" : "48px", height: isCompact ? "44px" : "48px", borderRadius: "10px", objectFit: "cover", border: "1px solid var(--border-thin)", flexShrink: 0 }} />

        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="text-body-sm truncate-line" style={{ fontWeight: 700, color: isActive ? "white" : "var(--text-primary)" }}>
            {song.title}
          </div>
          <div className="text-meta truncate-line" style={{ color: "var(--text-secondary)", marginTop: "2px", textTransform: "uppercase", letterSpacing: "0.02em" }}>
            {song.artist}
          </div>
        </div>

        {!(isCompact && onRemove) && (
          <div className="text-meta" style={{ color: "var(--text-muted)", fontFamily: "var(--font-mono)", flexShrink: 0 }}>
            {formatDuration(song.duration)}
          </div>
        )}

        <div style={{ flexShrink: 0 }}>
          <LikeButton song={song} />
        </div>

        {onRemove && (
          <button onClick={(e) => { e.stopPropagation(); onRemove(song.id); }} aria-label={`Remove ${song.title}`}
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", fontSize: "16px", lineHeight: 1, padding: isCompact ? "4px" : "8px", flexShrink: 0 }}>✕</button>
        )}

        <button
          onClick={(e) => { e.stopPropagation(); setShowSheet(true); }}
          aria-label={`More options for ${song.title}`}
          style={{ background: "none", border: "none", color: "var(--text-muted)", fontSize: "18px", lineHeight: 1, padding: isCompact ? "4px" : "8px", cursor: "pointer", flexShrink: 0 }}
        >...</button>
      </div>

      {showSheet && <BottomSheet song={song} onClose={() => setShowSheet(false)} />}
    </>
  );
}
