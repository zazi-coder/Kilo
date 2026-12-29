export interface TmdbResult {
  id: number;
  title: string;
  name?: string;
  poster_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
  media_type?: "movie" | "tv";
}

const GENRE_MAP: Record<number, string> = {
  28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime",
  99: "Documentary", 18: "Drama", 10751: "Family", 14: "Fantasy", 36: "History",
  27: "Horror", 10402: "Music", 9648: "Mystery", 10749: "Romance", 878: "Sci-Fi",
  10770: "TV Movie", 53: "Thriller", 10752: "War", 37: "Western",
  10759: "Action & Adventure", 10762: "Kids", 10763: "News", 10764: "Reality",
  10765: "Sci-Fi & Fantasy", 10766: "Soap", 10767: "Talk", 10768: "War & Politics",
};

export async function searchTmdb(key: string, query: string): Promise<TmdbResult[]> {
  if (!key || !query.trim()) return [];
  const url = `https://api.themoviedb.org/3/search/multi?api_key=${encodeURIComponent(key)}&query=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("TMDB request failed");
  const data = await res.json();
  return (data.results || []).filter((r: any) => r.media_type === "movie" || r.media_type === "tv");
}

export function tmdbToEntry(r: TmdbResult) {
  const title = r.title || r.name || "";
  const type = r.media_type === "tv" ? "TV Show" : "Movie";
  const date = r.release_date || r.first_air_date || "";
  const year = date ? parseInt(date.slice(0, 4)) : undefined;
  const posterUrl = r.poster_path ? `https://image.tmdb.org/t/p/w500${r.poster_path}` : undefined;
  const genres = (r.genre_ids || []).map((id) => GENRE_MAP[id]).filter(Boolean);
  return { title, type, year, posterUrl, genres };
}