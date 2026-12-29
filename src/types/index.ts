export type EntryType = "Movie" | "TV Show";
export type Status = "Watched" | "Watching" | "Watchlist";

export interface Entry {
  id: string;
  title: string;
  type: EntryType;
  status: Status;
  year?: number;
  genres: string[];
  posterUrl?: string;
  dateWatched?: string;
  rating?: number; // 0.5 - 5
  review?: string;
  spoiler?: boolean;
  favorite?: boolean;
  rewatchCount?: number;
  addedAt: number;
}