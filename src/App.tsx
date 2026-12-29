import { useEffect, useMemo, useState } from "react";
import { Film, Tv, Star, Heart, Plus, Search, Settings as SettingsIcon, X, Copy, Download, Upload, Eye, EyeOff } from "lucide-react";
import type { Entry, EntryType, Status } from "./types";
import { loadEntries, saveEntries, loadSettings, saveSettings } from "./utils/storage";
import { searchTmdb, tmdbToEntry } from "./utils/tmdb";
import { SAMPLE_ENTRIES } from "./utils/sample";

const STATUSES: Status[] = ["Watched", "Watching", "Watchlist"];

function uid() { return Math.random().toString(36).slice(2) + Date.now().toString(36); }

function StarRating({ value, onChange, size = 16 }: { value?: number; onChange?: (v: number) => void; size?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  // render 5 stars with half
  const display = hover ?? value ?? 0;
  return (
    <div className="flex items-center gap-0.5 cursor-pointer">
      {[1, 2, 3, 4, 5].map((i) => {
        const full = display >= i;
        const half = !full && display >= i - 0.5;
        return (
          <span key={i} className="relative" style={{ width: size, height: size }}
            onMouseMove={(e) => {
              if (!onChange) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = e.clientX - rect.left;
              setHover(x < rect.width / 2 ? i - 0.5 : i);
            }}
            onMouseLeave={() => setHover(null)}
            onClick={() => { if (onChange && hover != null) onChange(hover); }}>
            {full ? <Star size={size} className="fill-amber-400 text-amber-400" /> :
             half ? <Star size={size} className="text-amber-400" style={{ clipPath: "inset(0 50% 0 0)" }} /> :
             <Star size={size} className="text-gray-600" />}
          </span>
        );
      })}
    </div>
  );
}

function Poster({ entry, onClick }: { entry: Entry; onClick: () => void }) {
  return (
    <div onClick={onClick} className="group relative rounded-xl overflow-hidden bg-cinema-card cursor-pointer hover:scale-[1.02] transition-transform">
      {entry.posterUrl ? (
        <img src={entry.posterUrl} alt={entry.title} className="w-full aspect-[2/3] object-cover" />
      ) : (
        <div className="w-full aspect-[2/3] bg-gradient-to-br from-amber-900 to-zinc-900 flex items-center justify-center">
          <Film size={48} className="text-amber-400/40" />
        </div>
      )}
      <div className="absolute top-2 right-2 bg-black/70 rounded-full px-2 py-0.5 text-xs flex items-center gap-1">
        {entry.type === "Movie" ? <Film size={12} /> : <Tv size={12} />}
        {entry.rating ? <span className="text-amber-400 font-bold">{entry.rating}</span> : null}
      </div>
      {entry.favorite && <Heart size={16} className="absolute top-2 left-2 fill-red-500 text-red-500" />}
      <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/90 to-transparent">
        <p className="text-sm font-semibold truncate">{entry.title}</p>
        <p className="text-xs text-gray-400">{entry.year} · {entry.status}</p>
      </div>
    </div>
  );
}

export default function App() {
  const [entries, setEntries] = useState<Entry[]>(() => {
    const loaded = loadEntries();
    if (loaded) return loaded;
    saveEntries(SAMPLE_ENTRIES);
    return SAMPLE_ENTRIES;
  });
  const [settings, setSettings] = useState(loadSettings());
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | Status | "Favorites">("All");
  const [typeFilter, setTypeFilter] = useState<"All" | EntryType>("All");
  const [genreFilter, setGenreFilter] = useState("All");
  const [sort, setSort] = useState("added");
  const [selected, setSelected] = useState<Entry | null>(null);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [reveal, setReveal] = useState<Record<string, boolean>>({});
  const [tmdbResults, setTmdbResults] = useState<any[]>([]);
  const [tmdbQuery, setTmdbQuery] = useState("");
  const [formRating, setFormRating] = useState<number | undefined>(undefined);

  useEffect(() => { saveEntries(entries); }, [entries]);

  const genres = useMemo(() => {
    const s = new Set<string>();
    entries.forEach((e) => e.genres.forEach((g) => s.add(g)));
    return ["All", ...Array.from(s).sort()];
  }, [entries]);

  const filtered = useMemo(() => {
    let list = entries.filter((e) => {
      if (statusFilter === "Favorites") { if (!e.favorite) return false; }
      else if (statusFilter !== "All" && e.status !== statusFilter) return false;
      if (typeFilter !== "All" && e.type !== typeFilter) return false;
      if (genreFilter !== "All" && !e.genres.includes(genreFilter)) return false;
      if (query && !e.title.toLowerCase().includes(query.toLowerCase())) return false;
      return true;
    });
    list = [...list].sort((a, b) => {
      if (sort === "rating") return (b.rating || 0) - (a.rating || 0);
      if (sort === "year") return (b.year || 0) - (a.year || 0);
      if (sort === "title") return a.title.localeCompare(b.title);
      return b.addedAt - a.addedAt;
    });
    return list;
  }, [entries, statusFilter, typeFilter, genreFilter, query, sort]);

  // stats
  const stats = useMemo(() => {
    const watched = entries.filter((e) => e.status === "Watched");
    const movies = watched.filter((e) => e.type === "Movie").length;
    const shows = watched.filter((e) => e.type === "TV Show").length;
    const rated = watched.filter((e) => e.rating);
    const avg = rated.length ? (rated.reduce((s, e) => s + (e.rating || 0), 0) / rated.length).toFixed(1) : "0";
    // top genre
    const gcount: Record<string, number> = {};
    watched.forEach((e) => e.genres.forEach((g) => { gcount[g] = (gcount[g] || 0) + 1; }));
    const topGenre = Object.entries(gcount).sort((a, b) => b[1] - a[1])[0]?.[0] || "-";
    // rating distribution
    const dist: number[] = [0, 0, 0, 0, 0];
    watched.forEach((e) => { if (e.rating) dist[Math.ceil(e.rating) - 1]++; });
    return { movies, shows, avg, topGenre, dist, total: watched.length };
  }, [entries]);

  function upsertEntry(e: Entry) {
    setEntries((prev) => {
      const idx = prev.findIndex((x) => x.id === e.id);
      if (idx >= 0) { const c = [...prev]; c[idx] = e; return c; }
      return [e, ...prev];
    });
    setShowAdd(false);
    setEditing(null);
  }

  function deleteEntry(id: string) {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    setSelected(null);
  }

  async function doTmdbSearch(q: string) {
    if (!settings.tmdbKey) return;
    try {
      const r = await searchTmdb(settings.tmdbKey, q);
      setTmdbResults(r);
    } catch {
      setTmdbResults([]);
    }
  }

  function applyTmdb(r: any) {
    const d = tmdbToEntry(r);
    setEditing({
      id: uid(), title: d.title, type: d.type as EntryType, status: "Watchlist",
      year: d.year, genres: d.genres, posterUrl: d.posterUrl, addedAt: Date.now(),
    });
    setTmdbResults([]);
    setTmdbQuery("");
  }

  function copyReview(e: Entry) {
    const text = `${e.title} (${e.year || "?"}) — ${e.rating || "?"}★\n\n${e.review || ""}`;
    navigator.clipboard.writeText(text);
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "reellog.json"; a.click();
    URL.revokeObjectURL(url);
  }

  function importJson(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string) as Entry[];
        setEntries(data);
      } catch {}
    };
    reader.readAsText(file);
  }

  const editForm = editing || (showAdd ? { id: uid(), title: "", type: "Movie" as EntryType, status: "Watchlist" as Status, genres: [], addedAt: Date.now() } : null);

  return (
    <div className="min-h-screen bg-cinema-bg text-gray-100">
      <header className="sticky top-0 z-10 backdrop-blur bg-cinema-bg/80 border-b border-white/5 px-4 py-3 flex items-center gap-3">
        <Film className="text-amber-400" />
        <h1 className="text-xl font-bold">ReelLog</h1>
        <div className="flex-1" />
        <button onClick={() => setShowSettings(true)} className="p-2 rounded-lg hover:bg-white/5"><SettingsIcon size={20} /></button>
        <button onClick={() => { setEditing(null); setShowAdd(true); setFormRating(undefined); }} className="flex items-center gap-1 bg-amber-500 text-black px-3 py-1.5 rounded-lg font-semibold"><Plus size={16} /> Add</button>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {/* Stats bar */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          <div className="bg-cinema-card rounded-xl p-3"><p className="text-xs text-gray-400">Movies watched</p><p className="text-2xl font-bold">{stats.movies}</p></div>
          <div className="bg-cinema-card rounded-xl p-3"><p className="text-xs text-gray-400">Shows watched</p><p className="text-2xl font-bold">{stats.shows}</p></div>
          <div className="bg-cinema-card rounded-xl p-3"><p className="text-xs text-gray-400">Avg rating</p><p className="text-2xl font-bold text-amber-400">{stats.avg}</p></div>
          <div className="bg-cinema-card rounded-xl p-3"><p className="text-xs text-gray-400">Top genre</p><p className="text-lg font-bold">{stats.topGenre}</p></div>
          <div className="bg-cinema-card rounded-xl p-3">
            <p className="text-xs text-gray-400 mb-1">Rating dist</p>
            <div className="flex items-end gap-1 h-10">
              {stats.dist.map((v, i) => {
                const max = Math.max(...stats.dist, 1);
                return <div key={i} className="flex-1 bg-amber-500/80 rounded-t" style={{ height: `${(v / max) * 100}%`, minHeight: v ? 4 : 0 }} />;
              })}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 text-gray-500" size={16} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search..." className="w-full bg-cinema-card rounded-lg pl-9 pr-3 py-2 outline-none" />
          </div>
          <div className="flex gap-2 flex-wrap">
            {(["All", "Watched", "Watching", "Watchlist", "Favorites"] as const).map((s) => (
              <button key={s} onClick={() => setStatusFilter(s as any)} className={`px-3 py-1.5 rounded-lg text-sm ${statusFilter === s ? "bg-amber-500 text-black" : "bg-cinema-card"}`}>{s}</button>
            ))}
          </div>
        </div>
        <div className="flex gap-2 flex-wrap mb-6">
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as any)} className="bg-cinema-card rounded-lg px-3 py-1.5 text-sm">
            <option>All</option><option>Movie</option><option>TV Show</option>
          </select>
          <select value={genreFilter} onChange={(e) => setGenreFilter(e.target.value)} className="bg-cinema-card rounded-lg px-3 py-1.5 text-sm">
            {genres.map((g) => <option key={g}>{g}</option>)}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="bg-cinema-card rounded-lg px-3 py-1.5 text-sm">
            <option value="added">Date Added</option>
            <option value="rating">Rating</option>
            <option value="year">Release Year</option>
            <option value="title">Title</option>
          </select>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filtered.map((e) => <Poster key={e.id} entry={e} onClick={() => setSelected(e)} />)}
        </div>
        {filtered.length === 0 && <p className="text-center text-gray-500 mt-10">No entries.</p>}
      </main>

      {/* Detail modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50" onClick={() => setSelected(null)}>
          <div className="bg-cinema-card rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            {selected.posterUrl && <img src={selected.posterUrl} className="w-full aspect-video object-cover rounded-t-2xl" />}
            <div className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-xl font-bold">{selected.title}</h2>
                  <p className="text-sm text-gray-400">{selected.type} · {selected.year} · {selected.status}</p>
                </div>
                <button onClick={() => setSelected(null)}><X /></button>
              </div>
              <div className="flex gap-2 mt-2 flex-wrap">
                {selected.genres.map((g) => <span key={g} className="text-xs bg-white/10 px-2 py-0.5 rounded">{g}</span>)}
              </div>
              {selected.rating && <div className="mt-3"><StarRating value={selected.rating} size={18} /></div>}
              {selected.review && (
                <div className="mt-3">
                  <p className={`text-sm ${selected.spoiler && !reveal[selected.id] ? "blur-sm select-none" : ""}`}>{selected.review}</p>
                  {selected.spoiler && !reveal[selected.id] && (
                    <button onClick={() => setReveal((r) => ({ ...r, [selected.id]: true }))} className="mt-2 text-xs text-amber-400 flex items-center gap-1"><Eye size={12} /> Reveal Spoiler</button>
                  )}
                  {selected.spoiler && reveal[selected.id] && (
                    <button onClick={() => setReveal((r) => ({ ...r, [selected.id]: false }))} className="mt-2 text-xs text-gray-400 flex items-center gap-1"><EyeOff size={12} /> Hide</button>
                  )}
                </div>
              )}
              <div className="flex gap-2 mt-4 flex-wrap">
                <button onClick={() => { setEditing(selected); setShowAdd(true); setSelected(null); setFormRating(selected.rating); }} className="px-3 py-1.5 bg-white/10 rounded-lg text-sm">Edit</button>
                <button onClick={() => deleteEntry(selected.id)} className="px-3 py-1.5 bg-red-500/20 text-red-400 rounded-lg text-sm">Delete</button>
                {selected.review && <button onClick={() => copyReview(selected)} className="px-3 py-1.5 bg-white/10 rounded-lg text-sm flex items-center gap-1"><Copy size={14} /> Copy Review</button>}
                <button onClick={() => {
                  setEntries((prev) => prev.map((e) => e.id === selected.id ? { ...e, favorite: !e.favorite } : e));
                  setSelected((s) => s ? { ...s, favorite: !s.favorite } : s);
                }} className="px-3 py-1.5 bg-white/10 rounded-lg text-sm flex items-center gap-1"><Heart size={14} /> {selected.favorite ? "Unfavorite" : "Favorite"}</button>
                <button onClick={() => {
                  setEntries((prev) => prev.map((e) => e.id === selected.id ? { ...e, rewatchCount: (e.rewatchCount || 0) + 1 } : e));
                  setSelected((s) => s ? { ...s, rewatchCount: (s.rewatchCount || 0) + 1 } : s);
                }} className="px-3 py-1.5 bg-white/10 rounded-lg text-sm">Rewatch +1 ({selected.rewatchCount || 0})</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit modal */}
      {editForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-cinema-card rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5">
            <div className="flex justify-between mb-3"><h2 className="text-lg font-bold">{editing ? "Edit" : "Add Entry"}</h2><button onClick={() => { setShowAdd(false); setEditing(null); }}><X /></button></div>
            {settings.tmdbKey && !editing && (
              <div className="mb-3">
                <input value={tmdbQuery} onChange={(e) => { setTmdbQuery(e.target.value); doTmdbSearch(e.target.value); }} placeholder="Search TMDB..." className="w-full bg-black/30 rounded-lg px-3 py-2" />
                {tmdbResults.length > 0 && (
                  <div className="mt-2 max-h-40 overflow-y-auto border border-white/10 rounded">
                    {tmdbResults.map((r) => (
                      <button key={r.id} onClick={() => applyTmdb(r)} className="block w-full text-left px-3 py-2 hover:bg-white/5 text-sm">{r.title || r.name} ({(r.release_date || r.first_air_date || "").slice(0, 4)})</button>
                    ))}
                  </div>
                )}
              </div>
            )}
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const entry: Entry = {
                id: editForm.id,
                title: String(fd.get("title")),
                type: fd.get("type") as EntryType,
                status: fd.get("status") as Status,
                year: fd.get("year") ? Number(fd.get("year")) : undefined,
                genres: String(fd.get("genres") || "").split(",").map((g) => g.trim()).filter(Boolean),
                posterUrl: String(fd.get("posterUrl") || "") || undefined,
                dateWatched: String(fd.get("dateWatched") || "") || undefined,
                rating: fd.get("rating") ? Number(fd.get("rating")) : undefined,
                review: String(fd.get("review") || "") || undefined,
                spoiler: fd.get("spoiler") === "on",
                favorite: editForm.favorite,
                rewatchCount: editForm.rewatchCount,
                addedAt: editForm.addedAt,
              };
              upsertEntry(entry);
            }} className="space-y-3">
              <input name="title" defaultValue={editForm.title} placeholder="Title" required className="w-full bg-black/30 rounded-lg px-3 py-2" />
              <div className="flex gap-2">
                <select name="type" defaultValue={editForm.type} className="flex-1 bg-black/30 rounded-lg px-3 py-2"><option>Movie</option><option>TV Show</option></select>
                <select name="status" defaultValue={editForm.status} className="flex-1 bg-black/30 rounded-lg px-3 py-2">{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
              </div>
              <input name="year" type="number" defaultValue={editForm.year} placeholder="Release year" className="w-full bg-black/30 rounded-lg px-3 py-2" />
              <input name="genres" defaultValue={editForm.genres.join(", ")} placeholder="Genres (comma separated)" className="w-full bg-black/30 rounded-lg px-3 py-2" />
              <input name="posterUrl" defaultValue={editForm.posterUrl} placeholder="Poster URL" className="w-full bg-black/30 rounded-lg px-3 py-2" />
              <input name="dateWatched" type="date" defaultValue={editForm.dateWatched} className="w-full bg-black/30 rounded-lg px-3 py-2" />
              <div>
                <label className="text-xs text-gray-400">Rating</label>
                <StarRating value={formRating ?? editForm.rating} onChange={setFormRating} size={20} />
                <input type="hidden" name="rating" value={formRating ?? editForm.rating ?? ""} />
              </div>
              <textarea name="review" defaultValue={editForm.review} placeholder="Review" className="w-full bg-black/30 rounded-lg px-3 py-2" rows={3} />
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="spoiler" defaultChecked={editForm.spoiler} /> Contains spoilers</label>
              <button type="submit" className="w-full bg-amber-500 text-black font-semibold py-2 rounded-lg">Save</button>
            </form>
          </div>
        </div>
      )}

      {/* Settings modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-cinema-card rounded-2xl max-w-md w-full p-5 space-y-3">
            <div className="flex justify-between"><h2 className="text-lg font-bold">Settings</h2><button onClick={() => setShowSettings(false)}><X /></button></div>
            <label className="text-sm">TMDB API Key (optional)</label>
            <input defaultValue={settings.tmdbKey} onBlur={(e) => { const s = { ...settings, tmdbKey: e.target.value }; setSettings(s); saveSettings(s); }} className="w-full bg-black/30 rounded-lg px-3 py-2" placeholder="Paste key..." />
            <div className="flex gap-2">
              <button onClick={exportJson} className="flex-1 bg-white/10 py-2 rounded-lg text-sm flex items-center justify-center gap-1"><Download size={14} /> Export JSON</button>
              <label className="flex-1 bg-white/10 py-2 rounded-lg text-sm flex items-center justify-center gap-1 cursor-pointer"><Upload size={14} /> Import JSON<input type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) importJson(f); }} /></label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}