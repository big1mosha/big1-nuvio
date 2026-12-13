var __defProp = Object.defineProperty;
var __getOwnPropSymbols = Object.getOwnPropertySymbols;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __propIsEnum = Object.prototype.propertyIsEnumerable;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __spreadValues = (a, b) => {
  for (var prop in b || (b = {}))
    if (__hasOwnProp.call(b, prop))
      __defNormalProp(a, prop, b[prop]);
  if (__getOwnPropSymbols)
    for (var prop of __getOwnPropSymbols(b)) {
      if (__propIsEnum.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    }
  return a;
};
var __async = (__this, __arguments, generator) => {
  return new Promise((resolve, reject) => {
    var fulfilled = (value) => {
      try {
        step(generator.next(value));
      } catch (e) {
        reject(e);
      }
    };
    var rejected = (value) => {
      try {
        step(generator.throw(value));
      } catch (e) {
        reject(e);
      }
    };
    var step = (x) => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
    step((generator = generator.apply(__this, __arguments)).next());
  });
};

// src/ctghall/http.js
var HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36"
};
function fetchJson(_0) {
  return __async(this, arguments, function* (url, options = {}) {
    const response = yield fetch(url, __spreadValues({
      headers: __spreadValues(__spreadValues({}, HEADERS), options.headers)
    }, options));
    if (!response.ok) {
      throw new Error(`HTTP error ${response.status} for ${url}`);
    }
    return yield response.json();
  });
}

// src/_shared/cache.js
var TTL = {
  tmdb: 24 * 60 * 60 * 1e3,
  listing: 10 * 60 * 1e3,
  streams: 5 * 60 * 1e3
};
var store = /* @__PURE__ */ new Map();
var writes = 0;
function cached(key, ttlMs, producer) {
  return __async(this, null, function* () {
    const now = Date.now();
    const hit = store.get(key);
    if (hit && hit.expires > now) return hit.value;
    const value = yield producer();
    if (value !== null && value !== void 0) {
      store.set(key, { value, expires: now + ttlMs });
      if (++writes % 100 === 0) sweep(now);
    }
    return value;
  });
}
function sweep(now) {
  for (const [key, entry] of store) {
    if (entry.expires <= now) store.delete(key);
  }
}

// src/_shared/match.js
function extractYears(text) {
  return [...String(text).matchAll(/(19|20)\d{2}/g)].map(
    (m) => parseInt(m[0], 10)
  );
}
function streamTitle({
  provider,
  quality,
  fileName,
  language,
  size,
  fallback = ""
}) {
  const name = String(fileName || "");
  const lines = [`\u{1F3AC} ${provider} \u2022 ${quality}`];
  let ft = fileTitleLine(name);
  if (fallback) {
    if (!ft) {
      ft = fallback;
    } else {
      const fbWords = fallback.replace(/\s*s\d{1,2}e\d{1,2}\s*$/i, "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 1);
      const allMissing = fbWords.length > 0 && fbWords.every(
        (w) => !new RegExp(`\\b${w}\\b`, "i").test(ft)
      );
      if (allMissing) {
        const prefix = fallback.replace(/\s*s\d{1,2}e\d{1,2}\s*$/i, "").trim();
        if (prefix) ft = `${prefix} ${ft}`;
      }
    }
  }
  if (ft) lines.push(ft);
  const meta = [];
  const year = extractYears(name)[0];
  if (year) meta.push(`\u{1F4C5} ${year}`);
  meta.push(quality);
  if (language) meta.push(`\u{1F3B5} ${shortLanguage(language)}`);
  if (size) meta.push(`\u{1F4BE} ${size}`);
  if (meta.length) lines.push(meta.join(" \u2022 "));
  const tech = dedupe([
    containerTag(name),
    sourceTag(name),
    ...techTags(name)
  ]).slice(0, 7);
  if (tech.length) lines.push(`\u{1F39E} ${tech.join(" \u2022 ")}`);
  return lines.join("\n");
}
function shortLanguage(language) {
  return language.split(", ").length > 2 ? "Multi Audio" : language;
}
function dedupe(list) {
  const seen = /* @__PURE__ */ new Set();
  return list.filter((item) => item && !seen.has(item) && seen.add(item));
}
function fileTitleLine(fileName) {
  const raw = String(fileName || "").replace(/\.[a-z0-9]{2,5}$/i, "");
  if (!raw.trim()) return "";
  const cleaned = raw.replace(/\[[^\]]*\]/g, " ").replace(/\((?:19|20)\d{2}[^)]*\)/g, " ");
  const cut = cleaned.search(
    /\b(?:19|20)\d{2}\b|\d{3,4}p\b|\b4k\b|\bblu-?ray\b|\bweb-?dl\b|\bwebrip\b|\bhdrip\b|\bdvdrip\b|\bhdtv\b|\bhdcam\b|\bcam\b|\bts\b|\bx26[45]\b|\bh26[45]\b|\bhevc\b|\bav1\b|\bremux\b/i
  );
  const body = (cut > 0 ? cleaned.slice(0, cut) : cleaned).replace(/[\s._\-+|]+/g, " ").replace(/\s+/g, " ").trim();
  return body || raw.replace(/[\s._\-+|]+/g, " ").trim();
}
function containerTag(fileName) {
  const ext = String(fileName || "").match(/\.([a-z0-9]{2,5})$/i);
  return ext ? ext[1].toUpperCase() : null;
}
function sourceTag(fileName) {
  const l = String(fileName || "").toLowerCase();
  const sources = [
    [/\bblu-?ray\b|\bbrrip\b/, "BluRay"],
    [/\bweb-?dl\b/, "WEB-DL"],
    [/\bwebrip\b/, "WEBRip"],
    [/\bhdrip\b/, "HDRip"],
    [/\bdvdrip\b/, "DVDRip"],
    [/\bremux\b/, "REMUX"],
    [/\bhdtv\b/, "HDTV"],
    [/\bhdcam\b|\bcam\b|\bts\b/, "CAM"]
  ];
  for (const [re, label] of sources) {
    if (re.test(l)) return label;
  }
  return null;
}
function techTags(fileName) {
  const l = String(fileName || "").toLowerCase();
  const tags = [];
  const add = (ok, label) => {
    if (ok && !tags.includes(label)) tags.push(label);
  };
  add(/\bx264\b|h\.?264|\bavc\b/.test(l), "x264");
  add(/\bx265\b|h\.?265|\bhevc\b/.test(l), "x265");
  add(/\bav1\b/.test(l), "AV1");
  add(/\b10[\s._-]?bit\b/.test(l), "10bit");
  add(/\bhdr10?\+?\b|\bhdr\b/.test(l), "HDR");
  add(/\bdolby\s*vision\b|\bdovi\b/.test(l), "DV");
  add(/\batmos\b/.test(l), "Atmos");
  const audio = l.match(
    /\b(aac|ac3|eac3|ddp|dd\+\d|dts(?:-?hd)?|truehd|flac|opus|mp3)[\d.]*/g
  ) || [];
  for (const track of audio) {
    const tag = track.toUpperCase().replace(/^DD\+/, "DD+").replace(/^DDP/, "DD");
    if (!tags.includes(tag)) tags.push(tag);
  }
  return tags;
}
function parseLanguage(name) {
  const lower = String(name || "").toLowerCase();
  if (/\bdual\b|\bmulti\b/.test(lower)) return "Dual Audio";
  const abbrev = {
    eng: "English",
    hin: "Hindi",
    tam: "Tamil",
    tel: "Telugu",
    mal: "Malayalam",
    kan: "Kannada",
    ben: "Bangla",
    pan: "Punjabi",
    urd: "Urdu",
    ara: "Arabic",
    kor: "Korean",
    jpn: "Japanese",
    chi: "Chinese",
    zho: "Chinese"
  };
  const langs = [
    "hindi",
    "english",
    "tamil",
    "telugu",
    "bangla",
    "bengali",
    "kannada",
    "malayalam",
    "punjabi",
    "arabic",
    "korean",
    "japanese",
    "chinese",
    "urdu",
    "sinhala",
    ...Object.keys(abbrev)
  ];
  const map = __spreadValues({
    bangla: "Bangla",
    bengali: "Bangla"
  }, abbrev);
  const found = [];
  for (const lang of langs) {
    if (!new RegExp(`\\b${lang}\\b`, "i").test(lower)) continue;
    const label = map[lang] || lang[0].toUpperCase() + lang.slice(1);
    if (!found.includes(label)) found.push(label);
  }
  return found.length ? found.join(", ") : null;
}
function parseCodecs(name) {
  const lower = String(name || "").toLowerCase();
  const codecs = [];
  if (/\bx264\b|h\.?264|\bavc\b/.test(lower)) codecs.push("H.264");
  if (/\bx265\b|h\.?265|\bhevc\b/.test(lower)) codecs.push("H.265");
  if (/\bav1\b/.test(lower)) codecs.push("AV1");
  if (/\beac3\b/.test(lower)) codecs.push("EAC3");
  else if (/\bac3\b/.test(lower)) codecs.push("AC3");
  if (/\baac[\d.]*\b/.test(lower)) codecs.push("AAC");
  if (/\bdd\+\d|\bddp\d*\b/.test(lower)) codecs.push("DD");
  if (/\bdts(?:-hd)?\b/.test(lower)) codecs.push("DTS");
  return codecs;
}
function formatRuntime(minutes) {
  const m = parseInt(minutes, 10);
  if (!m || m <= 0) return null;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h ? `${h}h ${r ? `${r}m` : ""}`.trim() : `${r}m`;
}
function fileDescription(fileName, runtime) {
  const details = String(fileName || "").replace(/\.[a-z0-9]{2,5}$/i, "").trim();
  const parts = [];
  const rt = formatRuntime(runtime);
  if (rt) parts.push(rt);
  if (details) parts.push(details);
  return parts.length ? parts.join(" \u2022 ") : null;
}

// src/ctghall/extractor.js
var API = "https://ctghall.com/api";
var TMDB_API_KEY = "439c478a771f35c05022f9feabcca01c";
var MAX_SEARCHES = 8;
var MAX_MOVIE_STREAMS = 6;
function extractStreams(tmdbId, mediaType = "movie", season, episode) {
  return __async(this, null, function* () {
    const tmdbInfo = yield getTmdbInfo(tmdbId, mediaType);
    if (!tmdbInfo || !tmdbInfo.title) return [];
    if (mediaType === "tv") {
      return extractTvStreams(
        tmdbInfo,
        season !== void 0 ? season : 1,
        episode !== void 0 ? episode : 1
      );
    }
    return extractMovieStreams(tmdbInfo);
  });
}
function getTmdbInfo(tmdbId, mediaType) {
  return __async(this, null, function* () {
    const raw = String(tmdbId || "").trim();
    if (!raw) return null;
    return cached(`tmdb:${mediaType}:${raw}`, TTL.tmdb, () => __async(null, null, function* () {
      try {
        const data = isImdbId(raw) ? yield resolveByImdb(raw, mediaType) : yield fetchJson(
          `https://api.themoviedb.org/3/${mediaType}/${raw}?api_key=${TMDB_API_KEY}`
        );
        if (!data) return null;
        return {
          tmdbId: data.id,
          title: data.title || data.name || "",
          altTitles: yield getAlternativeTitles(data.id, mediaType),
          year: (data.release_date || data.first_air_date || "").split(
            "-"
          )[0],
          runtime: data.runtime || data.episode_run_time && data.episode_run_time[0] || data.last_episode_to_air && data.last_episode_to_air.episode_run_time || null
        };
      } catch (error) {
        return null;
      }
    }));
  });
}
function isImdbId(id) {
  return /^tt\d+/i.test(id);
}
function resolveByImdb(imdbId, mediaType) {
  return __async(this, null, function* () {
    const found = yield fetchJson(
      `https://api.themoviedb.org/3/find/${imdbId}?api_key=${TMDB_API_KEY}&external_source=imdb_id`
    );
    const primary = mediaType === "tv" ? found.tv_results : found.movie_results;
    const secondary = mediaType === "tv" ? found.movie_results : found.tv_results;
    return primary && primary[0] || secondary && secondary[0] || null;
  });
}
function getAlternativeTitles(id, mediaType) {
  return __async(this, null, function* () {
    if (!id) return [];
    try {
      const data = yield fetchJson(
        `https://api.themoviedb.org/3/${mediaType}/${id}/alternative_titles?api_key=${TMDB_API_KEY}`
      );
      const list = data.titles || data.results || [];
      return list.map((entry) => entry.title || entry.name || "").filter(Boolean).slice(0, MAX_SEARCHES);
    } catch (error) {
      return [];
    }
  });
}
function searchItems(kind, query) {
  return __async(this, null, function* () {
    return cached(`ctg:search:${kind}:${query}`, TTL.listing, () => __async(null, null, function* () {
      try {
        const data = yield fetchJson(
          `${API}/search?search=${encodeURIComponent(query)}&type=${kind}`
        );
        return Array.isArray(data) ? data : [];
      } catch (error) {
        return [];
      }
    }));
  });
}
function normalize(text) {
  return String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
function titleVariants(info) {
  const seen = /* @__PURE__ */ new Set();
  const variants = [];
  for (const title of [info.title, ...info.altTitles || []]) {
    const clean = String(title || "").trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    variants.push(clean);
    if (variants.length >= MAX_SEARCHES) break;
  }
  return variants;
}
function findItems(kind, info) {
  return __async(this, null, function* () {
    const variants = titleVariants(info).map(normalize);
    const byId = /* @__PURE__ */ new Map();
    const byName = /* @__PURE__ */ new Map();
    for (const query of titleVariants(info)) {
      for (const item of yield searchItems(kind, query)) {
        if (!item || item.id == null) continue;
        if (info.tmdbId && String(item.tmdb_id) === String(info.tmdbId)) {
          byId.set(item.id, item);
        } else if (variants.includes(normalize(item.title)) && (!item.year || !info.year || String(item.year) === info.year)) {
          byName.set(item.id, item);
        }
      }
      if (byId.size) break;
    }
    const found = byId.size ? byId : byName;
    return [...found.values()];
  });
}
function resolveStreamUrl(type, id) {
  return __async(this, null, function* () {
    const apiUrl = `${API}/stream/video/stream?type=${type}&id=${id}`;
    return cached(`ctg:resolve:${type}:${id}`, TTL.listing, () => __async(null, null, function* () {
      try {
        const res = yield fetch(apiUrl, {
          method: "HEAD",
          headers: HEADERS,
          redirect: "manual"
        });
        const location = res.headers.get("location");
        if (location) return absolutize(location);
        if (res.url && !res.url.includes("/api/")) return res.url;
      } catch (error) {
      }
      return apiUrl;
    }));
  });
}
function decodeName(name) {
  try {
    return decodeURIComponent(name);
  } catch (error) {
    return name;
  }
}
function absolutize(location) {
  if (location.startsWith("//")) return `https:${location}`;
  if (location.startsWith("/")) return `https://ctghall.com${location}`;
  return location;
}
function qualityFrom(text) {
  const name = String(text || "");
  if (/2160p|\b4k\b/i.test(name)) return "2160p";
  if (/1080p/i.test(name)) return "1080p";
  if (/720p/i.test(name)) return "720p";
  if (/480p/i.test(name)) return "480p";
  return "HD";
}
function extractMovieStreams(info) {
  return __async(this, null, function* () {
    const items = yield findItems("movie", info);
    const streams = [];
    for (const item of items.slice(0, MAX_MOVIE_STREAMS)) {
      const url = yield resolveStreamUrl("movies", item.id);
      const fileName = decodeName((item.file_path || url).split("/").pop());
      const quality = qualityFrom(item.file_path || url);
      const language = parseLanguage(fileName);
      const label = streamTitle({
        provider: "CTGHall",
        quality,
        fileName,
        language,
        fallback: `${info.title} \u2022 ${quality}`
      });
      streams.push({
        name: label,
        title: label,
        description: fileDescription(fileName, info.runtime),
        url,
        quality,
        language,
        codecs: parseCodecs(fileName),
        provider: "CTGHall",
        headers: HEADERS
      });
    }
    return streams;
  });
}
function extractTvStreams(info, seasonNum, episodeNum) {
  return __async(this, null, function* () {
    const items = yield findItems("tv", info);
    const show = items[0];
    if (!show) return [];
    const data = yield cached(`ctg:show:${show.id}`, TTL.listing, () => __async(null, null, function* () {
      try {
        return yield fetchJson(
          `${API}/tv-shows/${show.id}?fields=episodes&episode_fields=id,name,season_number,episode_number`
        );
      } catch (error) {
        return null;
      }
    }));
    const episodes = data && data.episodes || [];
    const ep = episodes.find(
      (e) => Number(e.season_number) === Number(seasonNum) && Number(e.episode_number) === Number(episodeNum)
    );
    if (!ep) return [];
    const url = yield resolveStreamUrl("tv_shows", ep.id);
    const fileName = decodeName(url.split("/").pop());
    const quality = qualityFrom(url);
    const language = parseLanguage(fileName);
    const sPad = String(seasonNum).padStart(2, "0");
    const ePad = String(episodeNum).padStart(2, "0");
    const label = streamTitle({
      provider: "CTGHall",
      quality,
      fileName,
      language,
      fallback: `${info.title} S${sPad}E${ePad} \u2022 ${quality}`
    });
    return [
      {
        name: label,
        title: label,
        description: fileDescription(fileName, info.runtime),
        url,
        quality,
        language,
        codecs: parseCodecs(fileName),
        provider: "CTGHall",
        headers: HEADERS
      }
    ];
  });
}

// src/ctghall/index.js
function getStreams(tmdbId, mediaType, season, episode) {
  return __async(this, null, function* () {
    try {
      console.log(`[CTGHall] Request: ${mediaType} ${tmdbId}`);
      const streams = yield cached(
        `streams:${mediaType}:${tmdbId}:${season}:${episode}`,
        TTL.streams,
        () => extractStreams(tmdbId, mediaType, season, episode)
      );
      const seen = /* @__PURE__ */ new Set();
      return streams.filter(
        (stream) => stream.url && !seen.has(stream.url) && seen.add(stream.url)
      );
    } catch (error) {
      console.error(`[CTGHall] Error: ${error.message}`);
      return [];
    }
  });
}
module.exports = { getStreams };
