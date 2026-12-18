const http = require("node:http");
const { URL } = require("node:url");

const PORT = Number(process.env.PORT || 7000);
const TMDB_TOKEN = process.env.TMDB_API_TOKEN;
const REGION = "FR";
const NETFLIX_PROVIDER_ID = 8;

const manifest = {
  id: "community.netflix.fr.catalogue",
  version: "1.0.0",
  name: "Netflix France",
  description: "Catalogue des films et séries disponibles sur Netflix en France. Les fiches proposent un lien pour ouvrir Netflix.",
  logo: "https://www.netflix.com/favicon.ico",
  resources: ["catalog", "meta"],
  types: ["movie", "series"],
  catalogs: [
    { type: "movie", id: "netflix-fr-movies", name: "Netflix France — Films", extra: [{ name: "skip" }] },
    { type: "series", id: "netflix-fr-series", name: "Netflix France — Séries", extra: [{ name: "skip" }] }
  ],
  idPrefixes: ["tmdb:"]
};

function json(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(data));
}

async function tmdb(path) {
  if (!TMDB_TOKEN) throw new Error("TMDB_API_TOKEN manquant");
  const response = await fetch(`https://api.themoviedb.org/3${path}`, {
    headers: { Authorization: `Bearer ${TMDB_TOKEN}`, accept: "application/json" }
  });
  if (!response.ok) throw new Error(`TMDB a répondu ${response.status}`);
  return response.json();
}

function netflixSearchUrl(title) {
  return `https://www.netflix.com/search?q=${encodeURIComponent(title)}`;
}

function toMeta(item, type) {
  const title = item.title || item.name || "Titre inconnu";
  const date = item.release_date || item.first_air_date || "";
  const year = date ? date.slice(0, 4) : "";
  const poster = item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : undefined;
  const background = item.backdrop_path ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}` : undefined;
  const meta = {
    id: `tmdb:${type}:${item.id}`,
    type: type === "movie" ? "movie" : "series",
    name: title,
    description: item.overview || "Aucun synopsis disponible.",
    releaseInfo: year,
    links: [{ name: "Ouvrir sur Netflix", category: "Watch", url: netflixSearchUrl(title) }]
  };
  if (poster) meta.poster = poster;
  if (background) meta.background = background;
  return meta;
}

async function catalog(type, skip) {
  const mediaType = type === "movie" ? "movie" : "tv";
  const data = await tmdb(
    `/discover/${mediaType}?language=fr-FR&watch_region=${REGION}` +
    `&with_watch_providers=${NETFLIX_PROVIDER_ID}&with_watch_monetization_types=flatrate` +
    `&sort_by=popularity.desc&page=${Math.floor(skip / 20) + 1}`
  );
  return (data.results || []).map(item => toMeta(item, type));
}

async function metadata(id, type) {
  const match = /^tmdb:(movie|series):(\d+)$/.exec(id);
  if (!match) return null;
  const mediaType = match[1] === "movie" ? "movie" : "tv";
  const item = await tmdb(`/${mediaType}/${match[2]}?language=fr-FR`);
  return toMeta(item, match[1]);
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") return json(res, 200, {});
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const parts = url.pathname.split("/").filter(Boolean);

  try {
    if (url.pathname === "/manifest.json") return json(res, 200, manifest);

    if (parts[0] === "catalog" && parts.length >= 3) {
      const type = parts[1];
      const catalogId = parts[2];
      if (!["movie", "series"].includes(type)) return json(res, 404, { metas: [] });
      if (catalogId !== (type === "movie" ? "netflix-fr-movies" : "netflix-fr-series")) {
        return json(res, 404, { metas: [] });
      }
      const extra = parts.slice(3).join("/");
      const skipMatch = /skip=(\d+)/.exec(extra);
      const metas = await catalog(type, skipMatch ? Number(skipMatch[1]) : 0);
      return json(res, 200, { metas });
    }

    if (parts[0] === "meta" && parts.length >= 3) {
      const type = parts[1];
      const id = parts.slice(2).join("/").replace(/\.json$/, "");
      const meta = await metadata(id, type);
      return json(res, meta ? 200 : 404, meta ? { meta } : {});
    }

    return json(res, 404, { error: "Not found" });
  } catch (error) {
    console.error(error);
    return json(res, 500, { error: "Erreur du catalogue. Vérifiez la clé API TMDB et la connexion." });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Netflix France Stremio addon prêt sur http://localhost:${PORT}/manifest.json`);
});