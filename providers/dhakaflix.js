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

// src/dhakaflix/http.js
var HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36"
  // Add other common headers like 'Referer' if needed
};
function fetchText(_0) {
  return __async(this, arguments, function* (url, options = {}) {
    console.log(`[DhakaFlix] Fetching: ${url}`);
    const response = yield fetch(url, __spreadValues({
      headers: __spreadValues(__spreadValues({}, HEADERS), options.headers)
    }, options));
    if (!response.ok) {
      throw new Error(`HTTP error ${response.status} for ${url}`);
    }
    return yield response.text();
  });
}
function fetchJson(_0) {
  return __async(this, arguments, function* (url, options = {}) {
    const raw = yield fetchText(url, options);
    return JSON.parse(raw);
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
    const cells = row.find("td");
    const size = cells.length > 1 ? cells.eq(cells.length - 1).text().trim() : "";
    rows.push({
      label,
      href: cleanHref,
      url,
      isVideo,
      isDir,
      size: size || null
    });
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

// src/_shared/match.js
function extractYears(text) {
  return [...String(text).matchAll(/(19|20)\d{2}/g)].map(
    (m) => parseInt(m[0], 10)
  );
}
function usableKeywordSet(words) {
  return Array.isArray(words) && words.length > 0 && words.some((word) => /[a-z]/.test(word) && word.length >= 2);
}
function buildStreamObject({
  fileName,
  url,
  title = "",
  provider = "Provider",
  headers = null,
  size = null,
  runtime = null
}) {
  const rawFileName = String(fileName || "");
  const quality = qualityFrom(rawFileName);
  const language = parseLanguage(rawFileName);
  const sizeLabel = normalizeSize(size);
  const label = streamTitle({
    provider,
    quality,
    fileName: rawFileName,
    language,
    size: sizeLabel,
    fallback: title
  });
  return {
    name: label,
    title: label,
    description: fileDescription(rawFileName, runtime),
    url,
    quality,
    size: sizeLabel,
    language,
    codecs: parseCodecs(rawFileName),
    provider,
    headers
  };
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
function qualityFrom(rawFileName) {
  if (/2160p|4k/i.test(rawFileName)) return "2160p";
  if (/1080p/i.test(rawFileName)) return "1080p";
  if (/720p/i.test(rawFileName)) return "720p";
  return "480p";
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
function normalizeSize(raw) {
  const match = String(raw || "").match(/([\d.]+)\s*(B|KB|MB|GB|TB)/i);
  if (!match) return null;
  const mult = { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776 };
  const bytes = parseFloat(match[1]) * mult[match[2].toUpperCase()];
  if (bytes >= mult.GB) return `${(bytes / mult.GB).toFixed(1)} GB`;
  if (bytes >= mult.MB) return `${Math.round(bytes / mult.MB)} MB`;
  if (bytes >= mult.KB) return `${Math.round(bytes / mult.KB)} KB`;
  return `${Math.round(bytes)} B`;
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

// src/dhakaflix/extractor.js
var TMDB_API_KEY = "439c478a771f35c05022f9feabcca01c";
var PROVIDER_NAME = "DhakaFlix";
var MAX_TITLE_VARIANTS = 20;
var MAX_DEPTH = 3;
var CATEGORY_FETCH_BUDGET = 16;
var MAX_CANDIDATES = 4;
var MAX_SUBDIRS = 12;
var MAX_TV_YEAR_FOLDERS = 8;
var MOVIE_CATEGORY_URLS = {
  English: "http://172.16.50.7/DHAKA-FLIX-7/English%20Movies/",
  English1080p: "http://172.16.50.14/DHAKA-FLIX-14/English%20Movies%20%281080p%29/",
  Hindi: "http://172.16.50.14/DHAKA-FLIX-14/Hindi%20Movies/",
  South: "http://172.16.50.14/DHAKA-FLIX-14/SOUTH%20INDIAN%20MOVIES/South%20Movies/",
  SouthDubbed: "http://172.16.50.14/DHAKA-FLIX-14/SOUTH%20INDIAN%20MOVIES/Hindi%20Dubbed/",
  Bangla: "http://172.16.50.7/DHAKA-FLIX-7/Kolkata%20Bangla%20Movies/",
  Animation: "http://172.16.50.14/DHAKA-FLIX-14/Animation%20Movies/",
  Animation1080p: "http://172.16.50.14/DHAKA-FLIX-14/Animation%20Movies%20%281080p%29/",
  Foreign: "http://172.16.50.7/DHAKA-FLIX-7/Foreign%20Language%20Movies/",
  IMDbTop250: "http://172.16.50.14/DHAKA-FLIX-14/IMDb%20Top-250%20Movies/",
  "3D": "http://172.16.50.7/DHAKA-FLIX-7/3D%20Movies/"
};
var TV_CATEGORY_URLS = {
  TVWEB: "http://172.16.50.12/DHAKA-FLIX-12/TV-WEB-Series/",
  Korean: "http://172.16.50.14/DHAKA-FLIX-14/KOREAN%20TV%20%26%20WEB%20Series/",
  Cartoon: "http://172.16.50.10/DHAKA-FLIX-10/Anime%20%26%20Cartoon%20TV%20Series/",
  Documentary: "http://172.16.50.10/DHAKA-FLIX-10/Documentary/",
  Awards: "http://172.16.50.10/DHAKA-FLIX-10/Awards%20%26%20TV%20Shows/",
  Wrestling: "http://172.16.50.10/DHAKA-FLIX-10/WWE%20%26%20AEW%20Wrestling/"
};
var MOVIE_CATEGORY_FAMILIES = {
  en: [
    ["English", "English1080p"],
    ["3D", "IMDbTop250"],
    ["Animation", "Animation1080p"],
    ["Foreign"],
    ["Hindi", "South", "SouthDubbed"],
    ["Bangla"]
  ],
  hi: [
    ["Hindi", "South", "SouthDubbed"],
    ["English", "English1080p"],
    ["Foreign"],
    ["Bangla"],
    ["Animation", "Animation1080p"],
    ["3D", "IMDbTop250"]
  ],
  bn: [
    ["Bangla", "Foreign"],
    ["Hindi", "South", "SouthDubbed"],
    ["English", "English1080p"],
    ["Animation", "Animation1080p"],
    ["3D", "IMDbTop250"]
  ],
  ta: [
    ["South", "SouthDubbed"],
    ["Hindi"],
    ["Foreign"],
    ["English", "English1080p"],
    ["Bangla"],
    ["Animation", "Animation1080p"],
    ["3D", "IMDbTop250"]
  ],
  ja: [
    ["Animation", "Animation1080p", "Foreign"],
    ["English", "English1080p"],
    ["Hindi", "South", "SouthDubbed"],
    ["3D", "IMDbTop250"]
  ]
};
var DEFAULT_MOVIE_FAMILIES = [
  ["English", "English1080p"],
  ["Hindi", "South", "SouthDubbed"],
  ["Animation", "Animation1080p"],
  ["Foreign"],
  ["Bangla"],
  ["3D", "IMDbTop250"]
];
var TV_CATEGORY_FAMILIES = {
  en: [
    ["TVWEB"],
    ["Documentary"],
    ["Awards"],
    ["Cartoon"],
    ["Korean"],
    ["Wrestling"]
  ],
  ko: [
    ["Korean"],
    ["TVWEB"],
    ["Cartoon"],
    ["Documentary"],
    ["Awards"],
    ["Wrestling"]
  ],
  ja: [
    ["Cartoon"],
    ["TVWEB"],
    ["Korean"],
    ["Documentary"],
    ["Awards"],
    ["Wrestling"]
  ]
};
var DEFAULT_TV_FAMILIES = [
  ["TVWEB"],
  ["Korean"],
  ["Cartoon"],
  ["Documentary"],
  ["Awards"],
  ["Wrestling"]
];
var FOREIGN_LANGUAGE_HINTS = {
  bn: "bangla",
  pt: "brazil",
  zh: "chinese",
  da: "danish",
  nl: "dutch",
  fr: "french",
  de: "german",
  id: "indonesian",
  fa: "iranian",
  it: "italian",
  ja: "japanese",
  ko: "korean",
  no: "norwegian",
  pl: "polish",
  ru: "russian",
  es: "spanish",
  sv: "swedish",
  th: "thai",
  tr: "turkish",
  ur: "pakistani"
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
          title: data.title || data.name || "",
          altTitles: yield getAlternativeTitles(data.id, mediaType),
          year: (data.release_date || data.first_air_date || data.air_date || "").split("-")[0],
          originalLanguage: data.original_language || "",
          overview: data.overview || "",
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
      return list.map((entry) => entry.title || entry.name || "").filter(Boolean);
    } catch (error) {
      return [];
    }
  });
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
  const primaryKeywords = getKeywords(tmdbInfo.title);
  return __spreadValues({
    kind,
    title: tmdbInfo.title,
    titles,
    keywordSets: titles.map(getKeywords).filter(usableKeywordSet),
    keywords: usableKeywordSet(primaryKeywords) ? primaryKeywords : [],
    year: parseInt(tmdbInfo.year, 10) || null,
    runtime: tmdbInfo.runtime || null,
    hint: FOREIGN_LANGUAGE_HINTS[tmdbInfo.originalLanguage] || ""
  }, extra);
}
function extractMovieStreams(tmdbInfo) {
  return __async(this, null, function* () {
    const ctx = buildContext("movie", tmdbInfo);
    const families = buildFamilies(
      MOVIE_CATEGORY_URLS,
      MOVIE_CATEGORY_FAMILIES[tmdbInfo.originalLanguage] || DEFAULT_MOVIE_FAMILIES
    );
    const allStreams = [];
    for (const family of families) {
      for (const category of family) {
        const streams = yield searchMovieCategory(
          MOVIE_CATEGORY_URLS[category],
          ctx
        );
        allStreams.push(...streams);
      }
      if (allStreams.length > 0) break;
    }
    return allStreams;
  });
}
function searchMovieCategory(categoryUrl, ctx) {
  return __async(this, null, function* () {
    const folder = yield findMediaFolder(categoryUrl, ctx, {
      depth: 0,
      budget: { left: CATEGORY_FETCH_BUDGET }
    });
    if (!folder) return [];
    return extractVideoStreamsFromRows(folder.rows, folder.url, ctx.title, ctx.runtime);
  });
}
function extractTvStreams(tmdbInfo, seasonNum, episodeNum) {
  return __async(this, null, function* () {
    const sPad = String(seasonNum).padStart(2, "0");
    const ePad = String(episodeNum).padStart(2, "0");
    const ctx = buildContext("tv", tmdbInfo, {
      season: seasonNum,
      episode: episodeNum,
      episodeLabel: `S${sPad}E${ePad}`
    });
    const families = buildFamilies(
      TV_CATEGORY_URLS,
      TV_CATEGORY_FAMILIES[tmdbInfo.originalLanguage] || DEFAULT_TV_FAMILIES
    );
    const allStreams = [];
    for (const family of families) {
      for (const category of family) {
        const streams = yield searchTvCategory(
          TV_CATEGORY_URLS[category],
          ctx
        );
        allStreams.push(...streams);
      }
      if (allStreams.length > 0) break;
    }
    return allStreams;
  });
}
function searchTvCategory(categoryUrl, ctx) {
  return __async(this, null, function* () {
    const show = yield findMediaFolder(categoryUrl, ctx, {
      depth: 0,
      budget: { left: CATEGORY_FETCH_BUDGET }
    });
    if (!show) return [];
    const seasonRow = findSeasonRow(show.rows, ctx.season);
    let target = show;
    if (seasonRow) {
      const rows = yield fetchRows(seasonRow.url);
      if (rows) target = { url: seasonRow.url, rows };
    }
    return extractEpisodeStreamsFromRows(
      target.rows,
      target.url,
      ctx
    );
  });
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
function findMediaFolder(dirUrl, ctx, state) {
  return __async(this, null, function* () {
    if (state.depth > MAX_DEPTH || state.budget.left <= 0) return null;
    const rows = yield fetchRows(dirUrl);
    if (!rows) return null;
    state.budget.left -= 1;
    const match = pickBestMatch(rows, ctx);
    if (match) {
      const subRows = yield fetchRows(match.url);
      state.budget.left -= 1;
      if (!subRows) return null;
      const hasVideos = subRows.some((row) => row.isVideo);
      if (hasVideos || ctx.kind === "tv") {
        if (ctx.kind === "movie" && hasVideos) {
          const files = pickVideoFiles(subRows, ctx);
          if (files.length) {
            return { url: match.url, rows: files };
          }
        }
        return { url: match.url, rows: subRows };
      }
      const deeper = yield findMediaFolder(match.url, ctx, {
        depth: state.depth + 1,
        budget: state.budget
      });
      return deeper || { url: match.url, rows: subRows };
    }
    if (ctx.kind === "movie") {
      const files = pickVideoFiles(rows, ctx);
      if (files.length) return { url: dirUrl, rows: files };
    }
    const candidates = pickCandidateDirs(rows, ctx);
    for (const candidate of candidates) {
      if (state.budget.left <= 0) break;
      if (matchesTitle(candidate, ctx)) {
        const candidateRows = yield fetchRows(candidate.url);
        state.budget.left -= 1;
        if (candidateRows) {
          return { url: candidate.url, rows: candidateRows };
        }
        continue;
      }
      const found = yield findMediaFolder(candidate.url, ctx, {
        depth: state.depth + 1,
        budget: state.budget
      });
      if (found) return found;
    }
    return null;
  });
}
function textVariants(row) {
  const raw = `${row.href.toLowerCase()} ${row.label.toLowerCase()}`;
  return [
    raw,
    raw.replace(/[^a-z0-9 ]/g, ""),
    raw.replace(/['"’‘“”:]/g, "").replace(/[^a-z0-9]+/g, " ")
  ];
}
function matchesTitle(row, ctx) {
  const pool = ctx.keywordSets && ctx.keywordSets.length ? ctx.keywordSets : [ctx.keywords];
  const sets = pool.filter((words) => words.length);
  if (!sets.length) return false;
  const haystacks = textVariants(row);
  return sets.some(
    (words) => words.every(
      (word) => haystacks.some((text) => new RegExp(`\\b${word}\\b`, "i").test(text))
    )
  );
}
function pickBestMatch(rows, ctx) {
  if (!ctx.keywords.length) return null;
  const anyYearRegex = /(19|20)\d{2}/;
  const yearRegex = ctx.year ? new RegExp(`\\b${ctx.year}\\b`) : null;
  const matches = [];
  for (const row of rows) {
    if (row.isVideo || !row.isDir) continue;
    if (!matchesTitle(row, ctx)) continue;
    const haystacks = textVariants(row);
    const yearHit = yearRegex ? haystacks.some((t) => yearRegex.test(t)) : false;
    if (ctx.year && ctx.kind === "movie" && !yearHit && anyYearRegex.test(haystacks[0])) {
      continue;
    }
    matches.push({ row, yearHit });
  }
  if (!matches.length) return null;
  const withYear = matches.find((entry) => entry.yearHit);
  return (withYear || matches[0]).row;
}
function pickVideoFiles(rows, ctx) {
  const anyYearRegex = /(19|20)\d{2}/;
  const yearRegex = ctx.year ? new RegExp(`\\b${ctx.year}\\b`) : null;
  const matches = [];
  for (const row of rows) {
    if (!row.isVideo || !matchesTitle(row, ctx)) continue;
    const haystacks = textVariants(row);
    const yearHit = yearRegex ? haystacks.some((t) => yearRegex.test(t)) : false;
    if (ctx.year && !yearHit && haystacks.some((t) => anyYearRegex.test(t))) {
      continue;
    }
    matches.push({ row, yearHit });
  }
  if (!matches.length) return [];
  if (!yearRegex) return matches.map((entry) => entry.row);
  const withYear = matches.filter((entry) => entry.yearHit);
  return (withYear.length ? withYear : matches).map((entry) => entry.row);
}
function pickCandidateDirs(rows, ctx) {
  const dirs = rows.filter((row) => !row.isVideo && row.isDir);
  if (!dirs.length) return [];
  if (looksLikeYearLevel(dirs)) {
    const widen = ctx.kind === "tv" || !ctx.year;
    const year = ctx.year || (/* @__PURE__ */ new Date()).getFullYear();
    const limit = widen ? MAX_TV_YEAR_FOLDERS : MAX_CANDIDATES;
    const keywordHits = dirs.filter(
      (dir) => ctx.keywords.some(
        (word) => new RegExp(`\\b${word}\\b`, "i").test(
          `${dir.href} ${dir.label}`.toLowerCase()
        )
      )
    );
    const seen = /* @__PURE__ */ new Set();
    return [...keywordHits, ...pickYearFolders(dirs, year, widen)].filter((dir) => {
      if (seen.has(dir.url)) return false;
      seen.add(dir.url);
      return true;
    }).slice(0, limit);
  }
  const buckets = pickBucketFolders(dirs, ctx.keywords[0]);
  if (buckets.length) return buckets.slice(0, MAX_CANDIDATES);
  if (looksLikeMediaLevel(dirs)) return [];
  const ordered = ctx.hint ? [
    ...dirs.filter(
      (dir) => dir.label.toLowerCase().includes(ctx.hint)
    ),
    ...dirs.filter(
      (dir) => !dir.label.toLowerCase().includes(ctx.hint)
    )
  ] : dirs;
  return ordered.slice(0, MAX_SUBDIRS);
}
function looksLikeMediaLevel(dirs) {
  const titled = dirs.filter(
    (dir) => /(19|20)\d{2}/.test(dir.label) || /\((tv|web)?\s*(mini\s*)?(series|cartoon|documentary|movie)/i.test(
      dir.label
    )
  ).length;
  return dirs.length > 40 || titled >= dirs.length * 0.5;
}
function looksLikeYearLevel(dirs) {
  const hits = dirs.filter(
    (dir) => /^\s*[(\[]?\s*(19|20)\d{2}\b/.test(dir.label)
  ).length;
  return hits > 0 && hits >= dirs.length * 0.6;
}
function pickYearFolders(dirs, year, widen = false) {
  const parsed = dirs.map((row) => ({ row, info: parseYearInfo(row.label) })).filter((entry) => entry.info);
  const exact = parsed.filter((entry) => entry.info.exact === year);
  const before = parsed.filter(
    (entry) => entry.info.before !== void 0 && year <= entry.info.before
  ).sort((a, b) => a.info.before - b.info.before);
  const ranges = parsed.filter(
    (entry) => entry.info.range && year >= entry.info.range[0] && year <= entry.info.range[1]
  );
  const singles = parsed.filter((entry) => entry.info.exact !== void 0).map((entry) => entry.info.exact);
  const below = singles.filter((value) => value < year).sort((a, b) => b - a)[0];
  const above = singles.filter((value) => value > year).sort((a, b) => a - b)[0];
  const ordered = [...exact, ...before, ...ranges];
  if (below !== void 0) {
    ordered.push(...parsed.filter((entry) => entry.info.exact === below));
  }
  if (above !== void 0) {
    ordered.push(...parsed.filter((entry) => entry.info.exact === above));
  }
  if (widen) {
    const seenYears = new Set(
      ordered.map((entry) => entry.info.exact).filter((value) => value !== void 0)
    );
    const rest = [...singles].filter((value) => !seenYears.has(value)).sort((a, b) => Math.abs(a - year) - Math.abs(b - year));
    for (const value of rest) {
      ordered.push(...parsed.filter((entry) => entry.info.exact === value));
    }
  }
  const seen = /* @__PURE__ */ new Set();
  return ordered.map((entry) => entry.row).filter((row) => {
    if (seen.has(row.url)) return false;
    seen.add(row.url);
    return true;
  });
}
function parseYearInfo(label) {
  const text = label.toLowerCase();
  const years = [...text.matchAll(/(19|20)\d{2}/g)].map(
    (m) => parseInt(m[0], 10)
  );
  if (!years.length) return null;
  if (/before|older|earlier/.test(text)) {
    return { before: Math.max(...years) };
  }
  if (years.length >= 2) {
    return { range: [Math.min(...years), Math.max(...years)] };
  }
  return { exact: years[0] };
}
function pickBucketFolders(dirs, firstChar) {
  const parsed = [];
  for (const row of dirs) {
    const match = row.label.match(
      /([A-Za-z0-9])\s*[—–-]\s*([A-Za-z0-9])\s*$/
    );
    if (!match) continue;
    parsed.push({
      row,
      from: match[1].toUpperCase(),
      to: match[2].toUpperCase()
    });
  }
  if (!parsed.length) return [];
  const target = (firstChar || "").slice(0, 1).toUpperCase();
  const hit = parsed.find((entry) => isInBucket(target, entry));
  const ordered = [];
  if (hit) ordered.push(hit.row);
  for (const entry of parsed) {
    if (entry !== hit) ordered.push(entry.row);
  }
  return ordered;
}
function isInBucket(char, bucket) {
  if (!char || !/[A-Z0-9]/.test(char)) return false;
  const digitBuckets = /[0-9]/.test(bucket.from) && /[0-9]/.test(bucket.to);
  if (digitBuckets) {
    return /[0-9]/.test(char) && char >= bucket.from && char <= bucket.to;
  }
  if (/[0-9]/.test(bucket.from) || /[0-9]/.test(bucket.to)) return false;
  return char >= bucket.from && char <= bucket.to;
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
function extractVideoStreamsFromRows(rows, baseUrl, displayTitle, runtime) {
  return rows.filter((row) => row.isVideo).map(
    (row) => buildStreamObject2(
      row.label,
      resolveUrl(row, baseUrl),
      displayTitle,
      row.size,
      runtime
    )
  );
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
function extractEpisodeStreamsFromRows(rows, baseUrl, ctx) {
  const targetSeason = parseInt(ctx.season, 10);
  const targetEpisode = parseInt(ctx.episode, 10);
  const videoFiles = rows.filter((row) => row.isVideo).map((row) => ({
    fileName: row.label,
    url: resolveUrl(row, baseUrl),
    size: row.size || null
  }));
  videoFiles.sort(
    (a, b) => a.fileName.localeCompare(b.fileName, void 0, {
      numeric: true,
      sensitivity: "base"
    })
  );
  if (isNaN(targetSeason) && isNaN(targetEpisode)) {
    return videoFiles.map(
      (file) => buildStreamObject2(file.fileName, file.url, ctx.title, file.size, ctx.runtime)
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
  const bareRegex = new RegExp(`(^|[\\s._-])0*${targetEpisode}(?=[\\s._-]|$)`);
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
      (file) => buildStreamObject2(file.fileName, file.url, episodeTitle(ctx), file.size, ctx.runtime)
    );
  }
  if (videoFiles.length > 1 && videoFiles[targetEpisode - 1]) {
    const file = videoFiles[targetEpisode - 1];
    return [buildStreamObject2(file.fileName, file.url, episodeTitle(ctx), file.size, ctx.runtime)];
  }
  if (videoFiles.length === 1) {
    return [
      buildStreamObject2(
        videoFiles[0].fileName,
        videoFiles[0].url,
        ctx.title,
        videoFiles[0].size,
        ctx.runtime
      )
    ];
  }
  return [];
}
function episodeTitle(ctx) {
  return ctx.episodeLabel ? `${ctx.title} ${ctx.episodeLabel}` : ctx.title;
}
function resolveUrl(row, baseUrl) {
  return row.href.startsWith("http") ? row.href : new URL(row.href, baseUrl).href;
}
function buildStreamObject2(rawFileName, videoUrl, displayTitle = "", size = null, runtime = null) {
  return buildStreamObject({
    fileName: rawFileName,
    url: videoUrl,
    title: displayTitle,
    provider: PROVIDER_NAME,
    headers: HEADERS,
    size,
    runtime
  });
}
function getKeywords(title) {
  return title.toLowerCase().replace(/[^a-z0-9\s]/g, "").split(/\s+/).filter(Boolean);
}
function buildFamilies(categoryMap, preferredFamilies) {
  const families = [];
  const used = /* @__PURE__ */ new Set();
  for (const family of preferredFamilies) {
    const valid = family.filter((key) => {
      if (!categoryMap[key] || used.has(key)) return false;
      used.add(key);
      return true;
    });
    if (valid.length) families.push(valid);
  }
  for (const key of Object.keys(categoryMap)) {
    if (!used.has(key)) families.push([key]);
  }
  return families;
}

// src/dhakaflix/index.js
function getStreams(tmdbId, mediaType, season, episode) {
  return __async(this, null, function* () {
    try {
      console.log(`[DhakaFlix] Request: ${mediaType} ${tmdbId}`);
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
      console.error(`[DhakaFlix] Error: ${error.message}`);
      return [];
    }
  });
}
module.exports = { getStreams };
