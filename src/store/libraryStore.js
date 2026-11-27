import { create } from "zustand";
import api, { getApiErrorMessage } from "../utils/api";
import { toast } from "./toastStore";

// ── Local Persistence ────────────────────────────────────────
const saveLibraryLocal = (state) => {
  try {
    localStorage.setItem("local_liked", JSON.stringify(state.likedSongs));
    localStorage.setItem("local_playlists", JSON.stringify(state.playlists));
  } catch {}
};
const loadLibraryLocal = () => {
  try {
    return {
      likedSongs: JSON.parse(localStorage.getItem("local_liked") || "[]"),
      playlists: JSON.parse(localStorage.getItem("local_playlists") || "[]"),
    };
  } catch { return { likedSongs: [], playlists: [] }; }
};

const localData = loadLibraryLocal();

export const useLibraryStore = create((set, get) => ({
  likedSongs: localData.likedSongs,
  playlists: localData.playlists,
  playlistSongs: {}, // { playlistId: [songs] }
  loaded: false,

  // ── Load everything once on login ──────────────────────────
  loadLibrary: async () => {
    if (get().loaded) return; // already loaded
    try {
      const [likedRes, playlistsRes] = await Promise.all([
        api.get("/api/library/liked"),
        api.get("/api/library/playlists"),
      ]);
      set({
        likedSongs: likedRes.data.songs.map(s => ({
          id: s.saavn_id,
          title: s.title,
          artist: s.artist,
          thumbnail: s.thumbnail_url,
          duration: s.duration_seconds,
          source: "saavn",
          liked_at: s.liked_at,
        })),
        playlists: playlistsRes.data.playlists,
        loaded: true,
      });
      saveLibraryLocal(get());
    } catch (err) {
      console.error("Failed to load library:", err);
      toast.error(getApiErrorMessage(err, "Failed to load your library"));
    }
  },

  // ── Clear on logout ────────────────────────────────────────
  clearLibrary: () => set({ likedSongs: [], playlists: [], playlistSongs: {}, loaded: false }),

  // ── Liked Songs ────────────────────────────────────────────
  isLiked: (id) => get().likedSongs.some(s => s.id === id),

  likeSong: async (song) => {
    // Standardize before adding to state
    const standardized = {
      id: song.id,
      title: song.title,
      artist: song.artist,
      thumbnail: song.thumbnail,
      duration: song.duration,
      source: "saavn",
      liked_at: new Date().toISOString(),
    };
    
    set(s => ({ likedSongs: [standardized, ...s.likedSongs] }));
    saveLibraryLocal(get());

    try {
      await api.post("/api/library/liked", {
        saavn_id: song.id,
        title: song.title,
        artist: song.artist,
        thumbnail_url: song.thumbnail,
        duration_seconds: song.duration,
      });
      toast.success(`Liked "${song.title}"`);
    } catch (err) {
      set(s => ({ likedSongs: s.likedSongs.filter(s => s.id !== song.id) }));
      saveLibraryLocal(get());
      console.error("Failed to like song:", err);
      toast.error(getApiErrorMessage(err, "Failed to like song"));
    }
  },

  unlikeSong: async (id) => {
    const prev = get().likedSongs;
    const target = prev.find(s => s.id === id);
    set(s => ({ likedSongs: s.likedSongs.filter(s => s.id !== id) }));
    saveLibraryLocal(get());

    try {
      await api.delete(`/api/library/liked/${id}`);
      toast.info(target?.title ? `Removed "${target.title}" from Liked` : "Removed from Liked Songs");
    } catch (err) {
      set({ likedSongs: prev });
      saveLibraryLocal(get());
      console.error("Failed to unlike song:", err);
      toast.error(getApiErrorMessage(err, "Failed to unlike song"));
    }
  },

  toggleLike: async (song) => {
    const isLiked = get().likedSongs.some(s => s.id === song.id);
    if (isLiked) {
      await get().unlikeSong(song.id);
    } else {
      await get().likeSong(song);
    }
  },

  // ── Playlists ──────────────────────────────────────────────
  createPlaylist: async (name, description = "", options = {}) => {
    const { silent = false } = options;
    try {
      const { data } = await api.post("/api/library/playlists", { name, description });
      set(s => ({ playlists: [data.playlist, ...s.playlists] }));
      saveLibraryLocal(get());
      if (!silent) toast.success(`Created "${data.playlist.name}"`);
      return data.playlist;
    } catch (err) {
      if (!silent) toast.error(getApiErrorMessage(err, "Failed to create collection"));
      throw err;
    }
  },

  deletePlaylist: async (id) => {
    const prev = get().playlists;
    const prevSongs = get().playlistSongs;
    const target = prev.find(p => p.id === id);
    const nextSongs = { ...prevSongs };
    delete nextSongs[id];
    set({ playlists: prev.filter(p => p.id !== id), playlistSongs: nextSongs });
    saveLibraryLocal(get());
    try {
      await api.delete(`/api/library/playlists/${id}`);
      toast.success(target?.name ? `Deleted "${target.name}"` : "Collection deleted");
    } catch (err) {
      set({ playlists: prev, playlistSongs: prevSongs });
      saveLibraryLocal(get());
      console.error("Failed to delete playlist:", err);
      toast.error(getApiErrorMessage(err, "Failed to delete collection"));
      throw err;
    }
  },

  // ── Playlist Songs ─────────────────────────────────────────
  loadPlaylistSongs: async (playlistId) => {
    try {
      const { data } = await api.get(`/api/library/playlists/${playlistId}/songs`);
      const standardized = data.songs.map(s => ({
        id: s.saavn_id,
        title: s.title,
        artist: s.artist,
        thumbnail: s.thumbnail_url,
        duration: s.duration_seconds,
        source: "saavn",
      }));
      set(s => ({ playlistSongs: { ...s.playlistSongs, [playlistId]: standardized } }));
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load collection tracks"));
      throw err;
    }
  },

  addSongToPlaylist: async (playlistId, song, options = {}) => {
    const { silent = false } = options;
    const standardized = {
      id: song.id,
      title: song.title,
      artist: song.artist,
      thumbnail: song.thumbnail,
      duration: song.duration,
      source: "saavn",
    };
    const prev = get().playlistSongs[playlistId] || [];
    set(s => ({
      playlistSongs: {
        ...s.playlistSongs,
        [playlistId]: [...prev, standardized],
      }
    }));

    try {
      await api.post(`/api/library/playlists/${playlistId}/songs`, {
        saavn_id: song.id,
        title: song.title,
        artist: song.artist,
        thumbnail_url: song.thumbnail,
        duration_seconds: song.duration,
      });
      if (!silent) {
        const pl = get().playlists.find(p => p.id === playlistId);
        toast.success(pl?.name ? `Added to "${pl.name}"` : "Added to collection");
      }
    } catch (err) {
      set(s => ({
        playlistSongs: {
          ...s.playlistSongs,
          [playlistId]: prev,
        }
      }));
      console.error("Failed to add song to playlist:", err);
      if (!silent) toast.error(getApiErrorMessage(err, "Failed to add song to collection"));
      throw err;
    }
  },

  removeSongFromPlaylist: async (playlistId, id) => {
    const prev = get().playlistSongs[playlistId] || [];
    const target = prev.find(s => s.id === id);
    set(s => ({
      playlistSongs: {
        ...s.playlistSongs,
        [playlistId]: prev.filter(s => s.id !== id),
      }
    }));
    try {
      await api.delete(`/api/library/playlists/${playlistId}/songs/${id}`);
      toast.info(target?.title ? `Removed "${target.title}" from collection` : "Removed from collection");
    } catch (err) {
      set(s => ({
        playlistSongs: {
          ...s.playlistSongs,
          [playlistId]: prev,
        }
      }));
      console.error("Failed to remove song:", err);
      toast.error(getApiErrorMessage(err, "Failed to remove song"));
    }
  },
}));