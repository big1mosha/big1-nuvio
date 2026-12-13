var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getOwnPropSymbols = Object.getOwnPropertySymbols;
var __getProtoOf = Object.getPrototypeOf;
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
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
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

// src/fsplus/http.js
var HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36"
};
function fetchText(_0) {
  return __async(this, arguments, function* (url, options = {}) {
    console.log(`[FSPlus] Fetching: ${url}`);
    const response = yield fetch(url, __spreadValues({
      headers: __spreadValues(__spreadValues({}, HEADERS), options.headers)
    }, options));
    if (!response.ok) {
      throw new Error(`HTTP error ${response.status} for ${url}`);
    }
    return yield response.text();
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

// src/_shared/listing.js
var import_cheerio_without_node_native = __toESM(require("cheerio-without-node-native"));
var VIDEO_EXTENSIONS = [
  ".mp4",
  ".mkv",
  ".avi",
  ".mov",
  ".webm",
  ".flv",
  ".m4v",
  ".ts",
  ".wmv"
];
function parseListing(html, baseUrl) {
  const $ = import_cheerio_without_node_native.default.load(html);
  const rows = [];
  $("tr").each((_, el) => {
    const row = $(el);
    const linkEl = row.find("a[href]").first();
    const href = linkEl.attr("href") || row.find("td[data-href]").attr("data-href");
    if (!href || href === "../") return;
    if ((linkEl.text() || "").includes("Parent Directory")) return;
    const cleanHref = href.split("?")[0].split("#")[0];
    const url = cleanHref.startsWith("http") ? cleanHref : new URL(cleanHref, baseUrl).href;
    if (isAncestorOrSelf(url, baseUrl)) return;
    let label;
    try {
      label = decodeURIComponent(
        linkEl.text() || cleanHref.split("/").pop()
      );
    } catch (error) {
      label = linkEl.text() || cleanHref;
    }
    const isVideo = VIDEO_EXTENSIONS.some(
      (ext) => cleanHref.toLowerCase().endsWith(ext)
    );
    const isDir = !isVideo && (cleanHref.endsWith("/") || !/\.[a-z0-9]{2,5}$/i.test(cleanHref));
    rows.push({ label, href: cleanHref, url, isVideo, isDir });
  });
  return rows;
}
function isAncestorOrSelf(url, baseUrl) {
  if (url === baseUrl) return true;
  try {
    const target = new URL(url);
    const base = new URL(baseUrl);
    if (target.origin !== base.origin) return false;
    if (!target.pathname.endsWith("/")) return false;
    return [base.pathname, safeDecode(base.pathname)].some(
      (basePath) => [target.pathname, safeDecode(target.pathname)].some(
        (targetPath) => basePath.startsWith(targetPath)
      )
    );
  } catch (error) {
    return false;
  }
}
function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch (error) {
    return value;
  }
}

// src/_shared/http.js
var HEADERS2 = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36"
};
function fetchJson(_0) {
  return __async(this, arguments, function* (url, options = {}) {
    const response = yield fetch(url, __spreadValues({
      headers: __spreadValues(__spreadValues({}, HEADERS2), options.headers)
    }, options));
    if (!response.ok) {
      throw new Error(`HTTP error ${response.status} for ${url}`);
    }
    return yield response.json();
  });
}

// src/_shared/tmdb.js
var TMDB_API_KEY = "439c478a771f35c05022f9feabcca01c";
function getTmdbInfo(tmdbId, mediaType = "movie", season, episode) {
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
          year: (data.release_date || data.first_air_date || data.air_date || "").split("-")[0],
          originalLanguage: data.original_language || "",
          overview: data.overview || ""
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
      return list.map((entry) => entry.title || entry.name || "").filter(Boolean);
    } catch (error) {
      return [];
    }
  });
}

// src/_shared/match.js
var MAX_TITLE_VARIANTS = 20;
function getKeywords(title) {
  return title.toLowerCase().replace(/[^a-z0-9\s]/g, "").split(/\s+/).filter(Boolean);
}
function normalizeText(text) {
  return String(text || "").toLowerCase().replace(/\([^)]*\)/g, " ").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}
function extractYears(text) {
  return [...String(text).matchAll(/(19|20)\d{2}/g)].map(
    (m) => parseInt(m[0], 10)
  );
}
function textVariants(row) {
  const raw = `${row.href.toLowerCase()} ${row.label.toLowerCase()}`;
  return [
    raw,
    raw.replace(/[^a-z0-9 ]/g, ""),
    raw.replace(/['"’‘“”:]/g, "").replace(/[^a-z0-9]+/g, " ")
  ];
}
function buildTitleVariants(primary, alternatives) {
  const seen = /* @__PURE__ */ new Set();
  const variants = [];
  for (const title of [primary, ...alternatives || []]) {
    const clean = String(title || "").trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    variants.push(clean);
    if (variants.length >= MAX_TITLE_VARIANTS) break;
  }
  return variants;
}
function buildContext(kind, tmdbInfo, extra = {}) {
  const titles = buildTitleVariants(tmdbInfo.title, tmdbInfo.altTitles);
  return __spreadValues({
    kind,
    title: tmdbInfo.title,
    titles,
    keywordSets: titles.map(getKeywords).filter((words) => words.length),
    keywords: getKeywords(tmdbInfo.title),
    year: parseInt(tmdbInfo.year, 10) || null
  }, extra);
}
function pickFolder(rows, ctx) {
  let best = null;
  let bestScore = 0;
  for (const row of rows) {
    if (row.isVideo || !row.isDir) continue;
    const score = scoreFolder(row, ctx);
    if (score > bestScore) {
      bestScore = score;
      best = row;
    }
  }
  return best;
}
function scoreFolder(row, ctx) {
  const haystacks = textVariants(row);
  const sets = ctx.keywordSets && ctx.keywordSets.length ? ctx.keywordSets : [ctx.keywords];
  if (!sets.length) return -1;
  const matched = sets.some(
    (words) => words.every(
      (word) => haystacks.some(
        (text) => new RegExp(`\\b${word}\\b`, "i").test(text)
      )
    )
  );
  if (!matched) return -1;
  if (ctx.year) {
    const years = extractYears(`${row.label} ${row.href}`);
    if (years.length) {
      const min = Math.min(...years);
      const max = Math.max(...years);
      const hit = years.includes(ctx.year) || years.length > 1 && ctx.year > min && ctx.year < max;
      if (!hit && ctx.kind === "tv") return -1;
    }
  }
  const base = normalizeText(row.label);
  let score = 30;
  for (const variant of ctx.titles) {
    const nv = normalizeText(variant);
    if (!nv) continue;
    if (base === nv) score = Math.max(score, 100);
    else if (base.startsWith(nv + " ") || nv.startsWith(base + " ")) {
      score = Math.max(score, 60);
    }
  }
  return score;
}
function findSeasonRow(rows, seasonNum) {
  const targetSeason = parseInt(seasonNum, 10);
  if (isNaN(targetSeason)) return null;
  const seasonRegex = new RegExp(
    `season[\\s._-]*0*${targetSeason}\\b|\\bs0*${targetSeason}\\b`,
    "i"
  );
  return rows.find((row) => seasonRegex.test(row.label)) || null;
}
var EPISODE_NOISE = [
  /\[[^\]]*\]/g,
  /\([^)]*\)/g,
  /\b\d{3,4}p\b/gi,
  /\b\d+\.\d+\b/g,
  /\b(?:x265|x264|h265|h264|hevc|avc|aac|ac3|eac3|ddp\d*|dd\d*|dts|atmos|remux|bluray|brrip|bdrip|web-?dl|webrip|hdrip|hdtv|dsnp|hmax|nf|amzn|esub|esubs|dual|multi|hdhub|msmod)\b/gi
];
function denoiseFileName(name) {
  return EPISODE_NOISE.reduce(
    (text, pattern) => text.replace(pattern, " "),
    name
  );
}
function extractEpisodeStreams(rows, ctx, providerName, headers) {
  const targetSeason = parseInt(ctx.season, 10);
  const targetEpisode = parseInt(ctx.episode, 10);
  const videoFiles = rows.filter((row) => row.isVideo).map((row) => ({
    fileName: row.label,
    url: row.url
  }));
  videoFiles.sort(
    (a, b) => a.fileName.localeCompare(b.fileName, void 0, {
      numeric: true,
      sensitivity: "base"
    })
  );
  if (isNaN(targetSeason) && isNaN(targetEpisode)) {
    return videoFiles.map(
      (file) => buildStreamObject(
        file.fileName,
        file.url,
        ctx.title,
        providerName,
        headers
      )
    );
  }
  const strongMatches = [];
  const softMatches = [];
  const sRegex = new RegExp(
    `s0*${targetSeason}[\\s._-]*e0*${targetEpisode}\\b`,
    "i"
  );
  const xRegex = new RegExp(`\\b${targetSeason}x0*${targetEpisode}\\b`, "i");
  const eRegex = new RegExp(
    `\\b(e|ep|episode)[\\s._-]*0*${targetEpisode}\\b`,
    "i"
  );
  const absoluteNum = targetSeason * 100 + targetEpisode;
  const absRegex = new RegExp(`\\b0*${absoluteNum}\\b`, "i");
  const bareRegex = new RegExp(
    `(^|[\\s._-])0*${targetEpisode}(?=[\\s._-]|$)`
  );
  for (const file of videoFiles) {
    const clean = denoiseFileName(file.fileName);
    if (sRegex.test(clean) || xRegex.test(clean) || eRegex.test(clean)) {
      strongMatches.push(file);
    } else if (absRegex.test(clean) || bareRegex.test(clean)) {
      softMatches.push(file);
    }
  }
  const matched = strongMatches.length ? strongMatches : softMatches;
  if (matched.length) {
    return matched.map(
      (file) => buildStreamObject(
        file.fileName,
        file.url,
        episodeTitle(ctx),
        providerName,
        headers
      )
    );
  }
  if (videoFiles.length > 1 && videoFiles[targetEpisode - 1]) {
    const file = videoFiles[targetEpisode - 1];
    return [
      buildStreamObject(
        file.fileName,
        file.url,
        episodeTitle(ctx),
        providerName,
        headers
      )
    ];
  }
  if (videoFiles.length === 1) {
    return [
      buildStreamObject(
        videoFiles[0].fileName,
        videoFiles[0].url,
        ctx.title,
        providerName,
        headers
      )
    ];
  }
  return [];
}
function episodeTitle(ctx) {
  return ctx.episodeLabel ? `${ctx.title} ${ctx.episodeLabel}` : ctx.title;
}
function buildStreamObject(rawFileName, videoUrl, displayTitle = "", providerName = "Provider", headers = null) {
  let quality = "480p";
  if (/2160p|4k/i.test(rawFileName)) quality = "2160p";
  else if (/1080p/i.test(rawFileName)) quality = "1080p";
  else if (/720p/i.test(rawFileName)) quality = "720p";
  const tags = [];
  if (isDualAudio(rawFileName)) tags.push("Dual Audio");
  if (/repack/i.test(rawFileName)) tags.push("REPACK");
  if (/bluray|brrip/i.test(rawFileName)) tags.push("BluRay");
  if (/web-?dl|webrip|hmax|dsnp|nf/i.test(rawFileName)) tags.push("WEB-DL");
  if (/x265|hevc/i.test(rawFileName)) tags.push("HEVC");
  const tagString = tags.length > 0 ? ` [${tags.join(" \u2022 ")}]` : "";
  const titlePrefix = displayTitle ? `${displayTitle} \u2022 ` : "";
  return {
    name: providerName,
    title: `${titlePrefix}${quality}${tagString}`,
    url: videoUrl,
    quality,
    headers
  };
}
function isDualAudio(text) {
  if (/dual|multi|dual-audio|multi-audio/i.test(text)) return true;
  const languages = [
    "english",
    "hindi",
    "bangla",
    "tamil",
    "telugu",
    "dual",
    "eng",
    "hin",
    "tam",
    "org ddp",
    "ddp"
  ];
  const foundLangs = languages.filter(
    (lang) => text.toLowerCase().includes(lang)
  );
  return foundLangs.length >= 2;
}

// src/fsplus/extractor.js
var PROVIDER_NAME = "FSPlus";
var BASE = "https://fs.plus.net.bd";
var MOVIE_CATEGORY_URLS = {
  English: `${BASE}/Movies/English/`,
  Hindi: `${BASE}/Movies/Hindi/`,
  Bangla: `${BASE}/Movies/Indian-Bangla/`,
  SouthIndian: `${BASE}/Movies/South-Indian/`,
  Asian: `${BASE}/Movies/Asian/`,
  Foreign: `${BASE}/Movies/Foreign/`
};
var TV_CATEGORY_URLS = {
  English: `${BASE}/TV-Series/English/`,
  Foreign: `${BASE}/TV-Series/Foreign/`,
  Indian: `${BASE}/TV-Series/Indian-Web-Shows/`,
  Anime: `${BASE}/TV-Series/Japanese-Anime-Animated/`,
  Korean: `${BASE}/TV-Series/Korean/`,
  Pakistani: `${BASE}/TV-Series/Pakistani-TV-Series/`
};
function extractStreams(tmdbId, mediaType = "movie", season, episode) {
  return __async(this, null, function* () {
    const sNum = season !== void 0 ? season : 1;
    const eNum = episode !== void 0 ? episode : 1;
    const tmdbInfo = yield getTmdbInfo(tmdbId, mediaType, sNum, eNum);
    if (!tmdbInfo || !tmdbInfo.title) {
      return [];
    }
    if (mediaType === "tv") {
      return extractTvStreams(tmdbInfo, sNum, eNum);
    }
    return extractMovieStreams(tmdbInfo);
  });
}
function extractMovieStreams(tmdbInfo) {
  return __async(this, null, function* () {
    const ctx = buildContext("movie", tmdbInfo);
    const bucket = yearBucket(ctx.year);
    const searchOrder = getMovieCategorySearchOrder(tmdbInfo.originalLanguage);
    for (const category of searchOrder) {
      const baseUrl = MOVIE_CATEGORY_URLS[category];
      if (!baseUrl) continue;
      const dirRows = yield fetchRows(`${baseUrl}${bucket}/`);
      if (!dirRows) continue;
      const folder = pickFolder(dirRows, ctx);
      if (!folder) continue;
      const folderRows = yield fetchRows(folder.url);
      if (!folderRows) continue;
      const streams = folderRows.filter((row) => row.isVideo).map(
        (row) => buildStreamObject(
          row.label,
          row.url,
          tmdbInfo.title,
          PROVIDER_NAME,
          HEADERS
        )
      );
      if (streams.length) return streams;
    }
    return [];
  });
}
function yearBucket(year) {
  const y = parseInt(year, 10);
  if (!y) return "2000-2010";
  if (y <= 1999) return "1900-1999";
  if (y <= 2010) return "2000-2010";
  return String(y);
}
function extractTvStreams(tmdbInfo, seasonNum, episodeNum) {
  return __async(this, null, function* () {
    const sPad = String(seasonNum).padStart(2, "0");
    const ePad = String(episodeNum).padStart(2, "0");
    const ctx = buildContext("tv", tmdbInfo, {
      season: seasonNum,
      episode: episodeNum,
      episodeLabel: `S${sPad}E${ePad}`,
      tmdbId: tmdbInfo.tmdbId
    });
    const searchOrder = getTvCategorySearchOrder(tmdbInfo.originalLanguage);
    for (const category of searchOrder) {
      const categoryUrl = TV_CATEGORY_URLS[category];
      if (!categoryUrl) continue;
      const categoryRows = yield fetchRows(categoryUrl);
      if (!categoryRows) continue;
      const show = pickShow(categoryRows, ctx);
      if (!show) continue;
      const showRows = yield fetchRows(show.url);
      if (!showRows) continue;
      const seasonRow = findSeasonRow(showRows, ctx.season);
      let targetRows = showRows;
      if (seasonRow) {
        const seasonRows = yield fetchRows(seasonRow.url);
        if (seasonRows) targetRows = seasonRows;
      }
      const streams = extractEpisodeStreams(
        targetRows,
        ctx,
        PROVIDER_NAME,
        HEADERS
      );
      if (streams.length) return streams;
    }
    return [];
  });
}
function pickShow(rows, ctx) {
  const want = ctx.tmdbId && String(ctx.tmdbId);
  if (want) {
    const hit = rows.find(
      (row) => !row.isVideo && row.isDir && new RegExp(`tmdb-${want}\\b`, "i").test(
        `${row.label} ${row.href}`
      )
    );
    if (hit) return hit;
  }
  return pickFolder(rows, ctx);
}
function fetchRows(url) {
  return __async(this, null, function* () {
    return cached(`rows:${url}`, TTL.listing, () => __async(null, null, function* () {
      try {
        return parseListing(yield fetchText(url), url);
      } catch (error) {
        return null;
      }
    }));
  });
}
function getMovieCategorySearchOrder(originalLang) {
  const langMap = {
    en: ["English", "Foreign"],
    hi: ["Hindi", "SouthIndian", "Foreign"],
    bn: ["Bangla", "Hindi", "Foreign"],
    ta: ["SouthIndian", "Hindi", "Foreign"],
    te: ["SouthIndian", "Hindi", "Foreign"],
    ml: ["SouthIndian", "Hindi", "Foreign"],
    kn: ["SouthIndian", "Hindi", "Foreign"],
    ja: ["Asian", "English", "Foreign"],
    zh: ["Asian", "English", "Foreign"],
    ko: ["Asian", "English", "Foreign"]
  };
  const primaryOrder = langMap[originalLang] || ["English", "Foreign"];
  return [
    .../* @__PURE__ */ new Set([...primaryOrder, ...Object.keys(MOVIE_CATEGORY_URLS)])
  ].filter((key) => MOVIE_CATEGORY_URLS[key]);
}
function getTvCategorySearchOrder(originalLang) {
  const langMap = {
    en: ["English", "Foreign"],
    hi: ["Indian", "English", "Foreign"],
    bn: ["Indian", "English", "Foreign"],
    ta: ["Indian", "Foreign"],
    te: ["Indian", "Foreign"],
    ml: ["Indian", "Foreign"],
    kn: ["Indian", "Foreign"],
    ja: ["Anime", "English", "Foreign"],
    zh: ["Anime", "English", "Foreign"],
    ko: ["Korean", "Anime", "Foreign"],
    ur: ["Pakistani", "Indian", "Foreign"]
  };
  const primaryOrder = langMap[originalLang] || ["Foreign", "English"];
  return [
    .../* @__PURE__ */ new Set([...primaryOrder, ...Object.keys(TV_CATEGORY_URLS)])
  ].filter((key) => TV_CATEGORY_URLS[key]);
}

// src/fsplus/index.js
function getStreams(tmdbId, mediaType, season, episode) {
  return __async(this, null, function* () {
    try {
      console.log(`[FSPlus] Request: ${mediaType} ${tmdbId}`);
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
      console.error(`[FSPlus] Error: ${error.message}`);
      return [];
    }
  });
}
module.exports = { getStreams };
