import { useState, useRef } from "react";
import SongCard from "../components/SongCard";
import EmptyState from "../components/EmptyState";
import AlertBanner from "../components/AlertBanner";
import { usePlayerStore } from "../store/playerStore";
import { useLibraryStore } from "../store/libraryStore";
import { toast } from "../store/toastStore";
import { saavnToSong } from "../utils/saavn";
import api, { getApiErrorMessage } from "../utils/api";
import { useViewport } from "../hooks/useViewport";
import { useDocumentMeta } from "../hooks/useDocumentMeta";

const TABS = ["Songs", "Artists", "Playlists"];

const getImage = (images, quality = "500x500") =>
  images?.find(i => i.quality === quality)?.url || images?.[images.length - 1]?.url || "";

// -- Playlist Card --
const PlaylistCard = ({ playlist }) => {
  const [expanded, setExpanded] = useState(false);
  const [songs, setSongs] = useState([]);
  const [loadingSongs, setLoadingSongs] = useState(false);
  const [playlistError, setPlaylistError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const { playSong } = usePlayerStore();
  const { createPlaylist, addSongToPlaylist } = useLibraryStore();
  const { isCompact } = useViewport();

  const loadSongs = async () => {
    if (songs.length > 0) { setExpanded(!expanded); return; }
    setExpanded(true);
    setLoadingSongs(true);
    setPlaylistError("");
    try {
      const { data } = await api.get(`/api/saavn/playlists/${playlist.id}`);
      setSongs((data?.data?.songs || []).map(saavnToSong));
    } catch (err) {
      const msg = getApiErrorMessage(err, "Failed to load playlist tracks");
      setPlaylistError(msg);
      toast.error(msg);
      setSongs([]);
    }
    finally { setLoadingSongs(false); }
  };

  const playAll = async (e) => {
    e.stopPropagation();
    let songList = songs;
    if (!songList.length) {
      try {
        const { data } = await api.get(`/api/saavn/playlists/${playlist.id}`);
        songList = (data?.data?.songs || []).map(saavnToSong);
        setSongs(songList);
      } catch (err) {
        toast.error(getApiErrorMessage(err, "Failed to load playlist"));
        return;
      }
    }
    if (!songList.length) {
      toast.info("This playlist has no tracks yet");
      return;
    }
    const [first, ...rest] = songList;
    playSong(first, { fromQueue: true, updatedQueue: rest });
  };

  const saveToLibrary = async (e) => {
    e.stopPropagation();
    if (saved || saving) return;
    setSaving(true);
    try {
      let songList = songs;
      if (!songList.length) {
        const { data } = await api.get(`/api/saavn/playlists/${playlist.id}`);
        songList = (data?.data?.songs || []).map(saavnToSong);
        setSongs(songList);
      }
      const newPlaylist = await createPlaylist(playlist.title, "Imported from JioSaavn", { silent: true });
      await Promise.all(songList.map(s => addSongToPlaylist(newPlaylist.id, s, { silent: true })));
      setSaved(true);
      toast.success(`Saved "${playlist.title}" (${songList.length} tracks) to Library`);
    } catch (err) {
      console.error("Save failed:", err);
      toast.error(getApiErrorMessage(err, "Failed to save playlist to Library"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="glass" style={{ borderRadius: "16px", overflow: "hidden", border: "1px solid var(--border-thin)", marginBottom: "12px", minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: isCompact ? "10px" : "16px", padding: isCompact ? "12px" : "16px", cursor: "pointer", minWidth: 0 }}
        onClick={loadSongs}>
        <img src={playlist.thumbnail} alt="" style={{ width: isCompact ? "48px" : "60px", height: isCompact ? "48px" : "60px", borderRadius: "12px", objectFit: "cover", border: "1px solid var(--border-thin)", flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="heading-section truncate-line" style={{ fontSize: "16px", color: "white" }}>{playlist.title}</div>
          <div className="text-meta truncate-line" style={{ color: "var(--text-secondary)", marginTop: "2px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            {playlist.songCount} TRACKS{playlist.language ? ` · ${playlist.language}` : ""}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }} onClick={e => e.stopPropagation()}>
          <button onClick={saveToLibrary} className="text-meta" style={{
            padding: isCompact ? "6px 10px" : "8px 14px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.15)",
            background: saved ? "white" : "transparent",
            color: saved ? "black" : "white",
            fontWeight: 800, cursor: saving ? "wait" : "pointer",
            textTransform: "uppercase", letterSpacing: "0.05em",
          }}>
            {saving ? "..." : saved ? "SAVED" : "+ LIB"}
          </button>
          <button onClick={playAll} title="Play playlist" style={{
            width: "36px", height: "36px", borderRadius: "50%",
            background: "white", border: "none", color: "black",
            fontSize: "12px", lineHeight: 1,
            cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
          }}>▶</button>
        </div>
      </div>

      {expanded && (
        <div className="stitch-top" style={{ padding: "8px 0" }}>
          {loadingSongs ? (
            <div className="section-eyebrow" style={{ padding: "24px", textAlign: "center" }}>LOADING...</div>
          ) : playlistError ? (
            <AlertBanner type="error" message={playlistError} onDismiss={() => setPlaylistError("")} style={{ margin: "8px 12px" }} />
          ) : songs.length === 0 ? (
            <EmptyState compact title="No tracks found" description="This playlist does not contain playable tracks." />
          ) : (
            songs.map((song, i) => (
              <SongCard key={song.id} song={song} index={i} />
            ))
          )}
        </div>
      )}
    </div>
  );
};

// -- Search Page --
export default function SearchPage() {
  useDocumentMeta(
    "Search – Song",
    "Search tracks, artists, and playlists on Song without ads or tracking."
  );
  const [query, setQuery] = useState("");
  const [results, setResults] = useState({ songs: [], artists: [], playlists: [] });
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [activeTab, setActiveTab] = useState("Songs");
  const [artistSongs, setArtistSongs] = useState(null);
  const debounceRef = useRef(null);
  const inputRef = useRef(null);
  const { searchHistory, addSearchHistory, removeSearchHistory, clearSearchHistory } = usePlayerStore();
  const { isCompact } = useViewport();

  const clearSearch = () => {
    clearTimeout(debounceRef.current);
    setQuery("");
    setResults({ songs: [], artists: [], playlists: [] });
    setSearched(false);
    setArtistSongs(null);
    setSearchError("");
    inputRef.current?.focus();
  };

  const search = async (q, tab = activeTab, saveHistory = false) => {
    if (!q.trim()) { setResults({ songs: [], artists: [], playlists: [] }); setSearched(false); setArtistSongs(null); setSearchError(""); return; }
    setLoading(true);
    setArtistSongs(null);
    setSearchError("");
    if (saveHistory) addSearchHistory(q.trim());
    try {
      if (tab === "Songs") {
        const { data } = await api.get(`/api/saavn/search/songs?query=${encodeURIComponent(q)}&limit=20`);
        const songs = (data?.data?.results || []).map(saavnToSong);
        setResults(r => ({ ...r, songs }));
      } else if (tab === "Artists") {
        const { data } = await api.get(`/api/saavn/search/artists?query=${encodeURIComponent(q)}&limit=20`);
        setResults(r => ({ ...r, artists: data?.data?.results || [] }));
      } else if (tab === "Playlists") {
        const { data } = await api.get(`/api/saavn/search/playlists?query=${encodeURIComponent(q)}&limit=10`);
        const playlists = (data?.data?.results || []).map(p => ({
          id: p.id,
          title: p.name,
          thumbnail: getImage(p.image),
          songCount: p.songCount ?? "?",
          language: p.language || "",
        }));
        setResults(r => ({ ...r, playlists }));
      }
      setSearched(true);
    } catch (err) {
      console.error("Search failed:", err);
      const msg = getApiErrorMessage(err, "Search failed. Please try again.");
      setSearchError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const loadArtistSongs = async (artist) => {
    setLoading(true);
    setSearchError("");
    try {
      const { data } = await api.get(`/api/saavn/artists/${artist.id}/songs?limit=20`);
      const songs = (data?.data?.results || []).map(saavnToSong);
      setArtistSongs({ artist, songs });
    } catch (err) {
      const msg = getApiErrorMessage(err, "Failed to load artist tracks.");
      setSearchError(msg);
      toast.error(msg);
      setArtistSongs({ artist, songs: [] });
    }
    finally { setLoading(false); }
  };

  const handleInput = (e) => {
    const val = e.target.value;
    setQuery(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(val, activeTab, false), 500);
  };

  const switchTab = (tab) => {
    setActiveTab(tab);
    setArtistSongs(null);
    if (query.trim()) search(query, tab, false);
  };

  const isEmptyResults = searched && !loading && !searchError && (
    (activeTab === "Songs" && results.songs.length === 0) ||
    (activeTab === "Playlists" && results.playlists.length === 0) ||
    (activeTab === "Artists" && !artistSongs && results.artists.length === 0)
  );

  return (
    <div className="page-container">
      <header className="page-header">
        <h1 className="heading-page">Search</h1>
      </header>

      {/* Search bar */}
      <form onSubmit={e => { e.preventDefault(); search(query, activeTab, true); }} style={{ marginBottom: "24px" }}>
        <div className="glass" style={{ position: "relative", width: "100%", maxWidth: "600px", borderRadius: "16px", border: "1px solid var(--border-thin)" }}>
          <span style={{ position: "absolute", left: "16px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", fontSize: "18px", fontWeight: 800 }}>⌕</span>
          <input ref={inputRef} value={query} onChange={handleInput} placeholder="Search tracks, artists, collections..."
            autoFocus className="text-body" style={{ width: "100%", minWidth: 0, padding: "14px 16px 14px 46px", background: "transparent", border: "none", color: "var(--text-primary)", outline: "none", fontFamily: "var(--font-sans)" }} />
        </div>
      </form>

      {/* Tabs */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "var(--section-gap)" }}>
        {TABS.map(tab => (
          <button key={tab} onClick={() => switchTab(tab)} className="text-meta" style={{
            padding: isCompact ? "8px 14px" : "10px 22px", borderRadius: "12px", border: "1px solid var(--border-thin)", cursor: "pointer",
            fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em",
            background: activeTab === tab ? "var(--text-primary)" : "var(--bg-glass)",
            color: activeTab === tab ? "var(--bg-void)" : "var(--text-primary)",
            transition: "0.2s cubic-bezier(0.4, 0, 0.2, 1)",
          }}>{tab}</button>
        ))}
      </div>

      <AlertBanner
        type="error"
        message={searchError}
        onDismiss={() => setSearchError("")}
        style={{ marginBottom: "16px" }}
      />

      {loading && <div className="section-eyebrow" style={{ marginBottom: "16px" }}>SEARCHING...</div>}

      <div style={{ display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 }}>
        {activeTab === "Songs" && results.songs.map((song, i) => <SongCard key={song.id} song={song} index={i} />)}
        {activeTab === "Playlists" && results.playlists.map(p => <PlaylistCard key={p.id} playlist={p} />)}

        {activeTab === "Artists" && !artistSongs && (
          <div style={{ display: "grid", gridTemplateColumns: isCompact ? "repeat(2, minmax(0, 1fr))" : "repeat(auto-fill, minmax(160px, 1fr))", gap: isCompact ? "12px" : "20px" }}>
            {results.artists.map(artist => (
              <div key={artist.id} onClick={() => loadArtistSongs(artist)} className="glass" style={{ cursor: "pointer", textAlign: "center", padding: isCompact ? "16px 12px" : "20px", borderRadius: "24px", border: "1px solid var(--border-thin)", minWidth: 0 }}>
                <img src={getImage(artist.image)} alt="" style={{ width: "100%", aspectRatio: "1", borderRadius: "50%", objectFit: "cover", marginBottom: "14px", border: "1px solid var(--border-thin)" }} />
                <div className="text-body-sm wrap-anywhere" style={{ fontWeight: 700 }}>{artist.name}</div>
                <div className="text-meta wrap-anywhere" style={{ color: "var(--text-muted)", marginTop: "4px", textTransform: "uppercase" }}>{artist.role}</div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "Artists" && artistSongs && (
          <div className="fade-in" style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "20px", minWidth: 0 }}>
              <button onClick={() => setArtistSongs(null)} className="section-eyebrow" style={{ background: "none", border: "none", color: "var(--text-primary)", cursor: "pointer", flexShrink: 0 }}>← BACK</button>
              <img src={getImage(artistSongs.artist.image)} alt="" style={{ width: "44px", height: "44px", borderRadius: "50%", objectFit: "cover", flexShrink: 0 }} />
              <span className="heading-section wrap-anywhere" style={{ flex: 1, minWidth: 0 }}>{artistSongs.artist.name}</span>
            </div>
            {!loading && artistSongs.songs.length === 0 ? (
              <EmptyState
                watermark="EMPTY"
                title="No tracks found"
                description={`No playable tracks were found for ${artistSongs.artist.name}.`}
                actionLabel="Back to Artists"
                onAction={() => setArtistSongs(null)}
              />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 }}>
                {artistSongs.songs.map((song, i) => <SongCard key={song.id} song={song} index={i} />)}
              </div>
            )}
          </div>
        )}
      </div>

      {isEmptyResults && (
        <EmptyState
          watermark="0"
          title={`No ${activeTab.toLowerCase()} found`}
          description={`No ${activeTab.toLowerCase()} matched "${query.trim()}". Try another keyword or switch tabs.`}
          actionLabel="Clear Search"
          onAction={clearSearch}
        />
      )}

      {!searched && !loading && (
        <div style={{ marginTop: "16px" }}>
          {searchHistory.length > 0 ? (
            <div className="stitch-top" style={{ paddingTop: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", marginBottom: "16px" }}>
                <span className="section-eyebrow">RECENT SEARCHES</span>
                <button onClick={clearSearchHistory} className="section-eyebrow" style={{ background: "none", border: "none", cursor: "pointer" }}>Clear all</button>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", minWidth: 0 }}>
                {searchHistory.map(h => (
                  <div key={h} className="glass" style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px 14px", borderRadius: "12px", border: "1px solid var(--border-thin)", cursor: "pointer", maxWidth: "100%", minWidth: 0 }}
                    onClick={() => { setQuery(h); search(h, activeTab, false); }}>
                    <span className="text-body-sm truncate-line">{h}</span>
                    <button onClick={(e) => { e.stopPropagation(); removeSearchHistory(h); }} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", flexShrink: 0 }}>✕</button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState
              watermark="SEARCH"
              title="Find your next track"
              description="Search songs, artists, and playlists without ads or tracking."
              actionLabel="Start Typing"
              onAction={() => inputRef.current?.focus()}
            />
          )}
        </div>
      )}
    </div>
  );
}
