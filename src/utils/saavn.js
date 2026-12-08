// Map a Saavn Worker SongModel to our internal song object
export const saavnToSong = (s) => {
  const thumbnail =
    s.image?.find((i) => i.quality === "500x500")?.url ||
    s.image?.[s.image.length - 1]?.url ||
    "";
  const thumbnailSmall =
    s.image?.find((i) => i.quality === "150x150")?.url ||
    s.image?.find((i) => i.quality === "50x50")?.url ||
    thumbnail;

  return {
    id: s.id,
    title: s.name,
    artist: s.artists?.primary?.map((a) => a.name).join(", ") || "Unknown Artist",
    duration: parseInt(s.duration) || 0,
    thumbnail,
    thumbnailSmall,
    downloadUrl: s.downloadUrl || [],
    source: "saavn",
  };
};

// Return a 150x150 thumbnail URL for compact list views without altering non-Saavn URLs
export const getSmallThumbnail = (song) => {
  if (!song) return "";
  if (song.thumbnailSmall) return song.thumbnailSmall;
  const url = song.thumbnail || "";
  if (url.includes("saavncdn.com")) {
    return url.replace(/-500x500(\.\w+)$/, "-150x150$1");
  }
  return url;
};