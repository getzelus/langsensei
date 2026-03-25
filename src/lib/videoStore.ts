export interface SavedVideo {
  id: string; // The youtube ID or local path
  type: 'youtube' | 'local';
  title: string;
  addedAt: number;
}

export function getSavedVideos(): SavedVideo[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem("langsensei_videos");
    // Seed with defaults if empty
    if (!raw) {
      const defaults: SavedVideo[] = [
        { id: "iN3IdUJhPyY", type: 'youtube', title: "🎵 Lucky Kilimanjaro - またね [Official Music Video]", addedAt: Date.now() }
      ];
      localStorage.setItem("langsensei_videos", JSON.stringify(defaults));
      return defaults;
    }
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

export function saveVideo(id: string, type: 'youtube' | 'local', title: string) {
  const videos = getSavedVideos();
  if (!videos.find(v => v.id === id)) {
    videos.push({ id, type, title, addedAt: Date.now() });
    localStorage.setItem("langsensei_videos", JSON.stringify(videos));
  }
}

export function updateVideoTitle(id: string, title: string) {
  const videos = getSavedVideos();
  const video = videos.find(v => v.id === id);
  if (video && video.title !== title && !video.title.includes(title)) {
    video.title = title;
    localStorage.setItem("langsensei_videos", JSON.stringify(videos));
  } else if (!video) {
    saveVideo(id, 'youtube', title);
  }
}

export function removeVideo(id: string) {
  const videos = getSavedVideos();
  const filtered = videos.filter(v => v.id !== id);
  localStorage.setItem("langsensei_videos", JSON.stringify(filtered));
}
