import type { Entry } from "../types";

export const SAMPLE_ENTRIES: Entry[] = [
  { id: "s1", title: "Inception", type: "Movie", status: "Watched", year: 2010, genres: ["Sci-Fi", "Action"], posterUrl: "https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg", dateWatched: "2024-01-12", rating: 4.5, review: "A mind-bending masterpiece.", favorite: true, rewatchCount: 2, addedAt: Date.now() - 100000 },
  { id: "s2", title: "Breaking Bad", type: "TV Show", status: "Watched", year: 2008, genres: ["Crime", "Drama"], posterUrl: "https://image.tmdb.org/t/p/w500/ggFHVNu6YYI5L9pCfOacjizRGt.jpg", dateWatched: "2024-02-03", rating: 5, review: "Best TV ever.", favorite: true, rewatchCount: 1, addedAt: Date.now() - 90000 },
  { id: "s3", title: "Dune: Part Two", type: "Movie", status: "Watching", year: 2024, genres: ["Sci-Fi"], posterUrl: "https://image.tmdb.org/t/p/w500/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg", addedAt: Date.now() - 80000 },
  { id: "s4", title: "Severance", type: "TV Show", status: "Watching", year: 2022, genres: ["Sci-Fi", "Thriller"], posterUrl: "https://image.tmdb.org/t/p/w500/lFf6LLrQyg4LADoSoR2kxB4zdp.jpg", addedAt: Date.now() - 70000 },
  { id: "s5", title: "The Godfather", type: "Movie", status: "Watchlist", year: 1972, genres: ["Crime", "Drama"], posterUrl: "https://image.tmdb.org/t/p/w500/3bhkrj58Vtu7enYsRolD1fZdja1.jpg", addedAt: Date.now() - 60000 },
  { id: "s6", title: "Stranger Things", type: "TV Show", status: "Watchlist", year: 2016, genres: ["Sci-Fi", "Horror"], posterUrl: "https://image.tmdb.org/t/p/w500/49WJfeN0moxb9IPfGn8AIqMGskD.jpg", addedAt: Date.now() - 50000 },
];