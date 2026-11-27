import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useLibraryStore } from "../store/libraryStore";
import { usePlayerStore } from "../store/playerStore";
import SongCard from "../components/SongCard";
import EmptyState from "../components/EmptyState";
import AlertBanner from "../components/AlertBanner";
import { getApiErrorMessage } from "../utils/api";
import { useDocumentMeta } from "../hooks/useDocumentMeta";

export default function LibraryPage() {
  const navigate = useNavigate();
  const { playlists, playlistSongs, createPlaylist, deletePlaylist, loadPlaylistSongs, removeSongFromPlaylist } = useLibraryStore();
  const { playSong } = usePlayerStore();
  const [selectedPlaylist, setSelectedPlaylist] = useState(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useDocumentMeta(
    selectedPlaylist ? `${selectedPlaylist.name} – Library – Song` : "Library – Song",
    "Browse and organize your private playlists and collections on Song."
  );

  useEffect(() => {
    if (selectedPlaylist) {
      setError("");
      loadPlaylistSongs(selectedPlaylist.id).catch((err) => {
        setError(getApiErrorMessage(err, "Failed to load collection tracks."));
      });
      const updated = playlists.find(p => p.id === selectedPlaylist.id);
      if (updated) setSelectedPlaylist(updated);
    }
  }, [selectedPlaylist?.id, playlists]);

  const handleCreate = async () => {
    if (!newName.trim()) {
      setError("Please enter a collection name.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await createPlaylist(newName.trim());
      setNewName("");
      setCreating(false);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to create collection."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    setError("");
    try {
      await deletePlaylist(id);
      setSelectedPlaylist(null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to delete collection."));
    }
  };

  const playAll = (playlistSongs) => {
    if (!playlistSongs.length) return;
    const [first, ...rest] = playlistSongs;
    playSong(first, { fromQueue: true, updatedQueue: rest });
  };

  const songs = selectedPlaylist ? (playlistSongs[selectedPlaylist.id] || []) : [];

  if (selectedPlaylist) {
    return (
      <div className="page-container">
        <button onClick={() => { setSelectedPlaylist(null); setError(""); }} className="section-eyebrow" style={{ background: "none", border: "none", cursor: "pointer", marginBottom: "var(--header-gap)", display: "flex", alignItems: "center", gap: "8px" }}>← RETURN TO LIBRARY</button>

        <AlertBanner
          type="error"
          message={error}
          onDismiss={() => setError("")}
          style={{ marginBottom: "20px" }}
        />

        <div style={{ display: "flex", alignItems: "flex-end", flexWrap: "wrap", gap: "clamp(16px, 4vw, 32px)", marginBottom: "var(--header-gap)" }}>
          <div className="glass" style={{ width: "clamp(112px, 28vw, 180px)", height: "clamp(112px, 28vw, 180px)", borderRadius: "24px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "clamp(40px, 10vw, 64px)", border: "1px solid var(--border-thin)", boxShadow: "0 20px 40px rgba(0,0,0,0.4)", flexShrink: 0 }}>♫</div>
          <div style={{ flex: "1 1 240px", minWidth: 0, paddingBottom: "4px" }}>
            <h1 className="heading-hero">{selectedPlaylist.name}</h1>
            <p className="text-meta" style={{ color: "var(--text-secondary)", marginTop: "8px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em" }}>
              COLLECTION · {songs.length || selectedPlaylist.playlist_songs?.[0]?.count || 0} TRACKS
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "20px" }}>
              {songs.length > 0 && (
                <button onClick={() => playAll(songs)} className="text-body-sm" style={{ padding: "12px 28px", background: "white", color: "black", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: 800, textTransform: "uppercase" }}>
                  PLAY ALL
                </button>
              )}
              <button onClick={() => handleDelete(selectedPlaylist.id)} className="text-body-sm" style={{ padding: "12px 22px", background: "rgba(255,255,255,0.05)", color: "white", border: "1px solid var(--border-thin)", borderRadius: "12px", cursor: "pointer", fontWeight: 800, textTransform: "uppercase" }}>
                DELETE
              </button>
            </div>
          </div>
        </div>

        <div className="stitch-top" style={{ paddingTop: "20px", display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 }}>
          {songs.length === 0 ? (
            <EmptyState
              watermark="EMPTY"
              title="This collection is empty."
              description="Search for tracks and add them to this collection."
              actionLabel="Browse Search"
              onAction={() => navigate("/search")}
            />
          ) : (
            songs.map((song, i) => (
              <SongCard key={song.id} song={song} index={i} onRemove={(id) => removeSongFromPlaylist(selectedPlaylist.id, id)} />
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <header className="page-header">
        <h1 className="heading-page">Library</h1>
        <button onClick={() => { setCreating(true); setError(""); }} className="text-meta" style={{ padding: "10px 20px", background: "white", color: "black", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", flexShrink: 0 }}>+ NEW COLLECTION</button>
      </header>

      <AlertBanner
        type="error"
        message={error}
        onDismiss={() => setError("")}
        style={{ marginBottom: "20px" }}
      />

      {creating && (
        <div className="glass" style={{ borderRadius: "20px", padding: "var(--card-pad)", marginBottom: "var(--section-gap)", display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center", border: "1px solid var(--border-thin)" }}>
          <input autoFocus value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key === "Enter" && handleCreate()} placeholder="Collection name..."
            className="text-body" style={{ flex: "1 1 200px", minWidth: 0, width: "100%", padding: "12px 16px", background: "rgba(255,255,255,0.03)", border: "1px solid var(--border-thin)", borderRadius: "12px", color: "white", outline: "none", fontFamily: "var(--font-sans)" }} />
          <div style={{ display: "flex", gap: "10px", flexShrink: 0 }}>
            <button onClick={handleCreate} disabled={submitting} className="text-meta" style={{ padding: "12px 22px", background: "white", color: "black", border: "none", borderRadius: "12px", cursor: submitting ? "wait" : "pointer", fontWeight: 800, opacity: submitting ? 0.7 : 1 }}>
              {submitting ? "CREATING..." : "CREATE"}
            </button>
            <button onClick={() => { setCreating(false); setNewName(""); setError(""); }} className="text-meta" style={{ padding: "12px 16px", background: "none", color: "var(--text-muted)", border: "none", cursor: "pointer", fontWeight: 800 }}>CANCEL</button>
          </div>
        </div>
      )}

      {playlists.length === 0 && !creating && (
        <EmptyState
          watermark="EMPTY"
          title="No collections yet."
          description="Create a playlist to organize your sound."
          actionLabel="Create Collection"
          onAction={() => { setError(""); setCreating(true); }}
        />
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(260px, 100%), 1fr))", gap: "clamp(14px, 3vw, 24px)" }}>
        {playlists.map(playlist => (
          <div key={playlist.id}
            className="glass"
            style={{ display: "flex", flexDirection: "column", padding: "20px", borderRadius: "24px", cursor: "pointer", border: "1px solid var(--border-thin)", transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)", position: "relative", overflow: "hidden", minWidth: 0 }}
            onClick={() => setSelectedPlaylist(playlist)}
            onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.3)"; }}
            onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.borderColor = "var(--border-thin)"; }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "24px", minWidth: 0 }}>
              <div style={{ width: "60px", height: "60px", background: "rgba(255,255,255,0.05)", borderRadius: "16px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "24px", border: "1px solid var(--border-thin)", flexShrink: 0 }}>♫</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="heading-section truncate-line" style={{ fontSize: "18px" }}>{playlist.name}</div>
                <div className="text-meta truncate-line" style={{ color: "var(--text-secondary)", marginTop: "4px", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600 }}>PRIVATE COLLECTION</div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
              <span className="text-meta" style={{ color: "var(--text-muted)", fontWeight: 700 }}>
                {(playlistSongs[playlist.id]?.length ?? playlist.playlist_songs?.[0]?.count ?? 0)} TRACKS
              </span>
              <button onClick={async (e) => {
                e.stopPropagation();
                try {
                  await loadPlaylistSongs(playlist.id);
                  const list = useLibraryStore.getState().playlistSongs[playlist.id] || [];
                  playAll(list);
                } catch {}
              }} style={{ background: "white", border: "none", borderRadius: "50%", width: "40px", height: "40px", cursor: "pointer", color: "black", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 8px 16px rgba(0,0,0,0.4)", flexShrink: 0 }}>▶</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
