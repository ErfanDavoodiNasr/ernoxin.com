const DEFAULT_LANG = "en";
const LANG_KEY = "preferredLang";
const INSTALL_KEY = "installPromptDismissedAt";
const INSTALL_TTL = 1000 * 60 * 60 * 24 * 7;
let currentContent = null;
let currentUi = null;
let baseUi = null;
let currentLang = null;
const OG_LOCALES = {
  en: "en_US",
  fa: "fa_IR",
  ar: "ar_AR",
  ur: "ur_PK",
  zh: "zh_CN",
  hi: "hi_IN",
  es: "es_ES",
  fr: "fr_FR",
  pt: "pt_BR",
  ru: "ru_RU",
  bn: "bn_BD"
};

const LANGS = [
  { code: "en", name: "English", flag: "🇬🇧", dir: "ltr" },
  { code: "fa", name: "فارسی", flag: "🇮🇷", dir: "rtl" },
  { code: "ar", name: "العربية", flag: "🌙", dir: "rtl" },
  { code: "ur", name: "اردو", flag: "🇵🇰", dir: "rtl" },
  { code: "zh", name: "中文", flag: "🇨🇳", dir: "ltr" },
  { code: "hi", name: "हिन्दी", flag: "🇮🇳", dir: "ltr" },
  { code: "es", name: "Español", flag: "🇪🇸", dir: "ltr" },
  { code: "fr", name: "Français", flag: "🇫🇷", dir: "ltr" },
  { code: "pt", name: "Português", flag: "🇧🇷", dir: "ltr" },
  { code: "ru", name: "Русский", flag: "🇷🇺", dir: "ltr" },
  { code: "bn", name: "বাংলা", flag: "🇧🇩", dir: "ltr" }
];

const getLangFromQuery = () => {
  const params = new URLSearchParams(window.location.search);
  const lang = params.get("lang");
  if (!lang) return null;
  return LANGS.some((item) => item.code === lang) ? lang : null;
};

const getStoredLang = () => {
  const stored = localStorage.getItem(LANG_KEY);
  return stored && LANGS.some((item) => item.code === stored) ? stored : null;
};

const getLangMeta = (lang) => LANGS.find((item) => item.code === lang) || LANGS[0];

const setHtmlLang = (lang) => {
  const html = document.documentElement;
  const meta = getLangMeta(lang);
  html.lang = meta.code;
  html.dir = meta.dir;
};

const runIdle = (callback, timeout = 1500) => {
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(callback, { timeout });
    return;
  }
  window.setTimeout(callback, 0);
};

const getCanonicalUrl = () => {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  return url.toString();
};

const updateCanonical = () => {
  const canonical = document.querySelector("link[rel='canonical']");
  if (canonical) canonical.setAttribute("href", getCanonicalUrl());
};

const updateHreflangLinks = () => {
  const base = getCanonicalUrl();
  document.querySelectorAll("link[rel='alternate'][hreflang]").forEach((link) => {
    const lang = link.getAttribute("hreflang");
    if (!lang) return;
    if (lang === "x-default") {
      link.setAttribute("href", base);
      return;
    }
    const alt = new URL(base);
    alt.searchParams.set("lang", lang);
    link.setAttribute("href", alt.toString());
  });
};

const updateMetaTag = (selector, value) => {
  const node = document.querySelector(selector);
  if (node && value) node.setAttribute("content", value);
};

const updateSocialMeta = (title, description, lang) => {
  const canonical = document.querySelector("link[rel='canonical']");
  const url = canonical ? canonical.getAttribute("href") : getCanonicalUrl();
  updateMetaTag("meta[property='og:title']", title);
  updateMetaTag("meta[property='og:description']", description);
  updateMetaTag("meta[property='og:url']", url);
  updateMetaTag("meta[property='og:locale']", OG_LOCALES[lang] || OG_LOCALES.en);
  updateMetaTag("meta[name='twitter:title']", title);
  updateMetaTag("meta[name='twitter:description']", description);
  updateMetaTag("meta[name='twitter:url']", url);
};

const fetchJson = async (path) => {
  const response = await fetch(path, { cache: "no-cache" });
  if (!response.ok) throw new Error(`Failed to load ${path}`);
  return response.json();
};

const fetchUiStrings = async (lang) => {
  return fetchJson(`data/${lang}.json`);
};

const resolveKey = (obj, key) => {
  return key.split(".").reduce((acc, part) => (acc ? acc[part] : null), obj);
};

const escapeHtml = (value) => {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

const isTodo = (value) => {
  if (value === null || value === undefined) return true;
  const trimmed = String(value).trim();
  if (!trimmed) return true;
  const normalized = trimmed.toLowerCase();
  return normalized === "todo" || normalized === "tbd" || normalized === "n/a";
};

const isValidUrl = (value) => {
  if (isTodo(value)) return false;
  try {
    const url = new URL(String(value));
    return url.protocol === "http:" || url.protocol === "https:";
  } catch (error) {
    return false;
  }
};

const normalizeSocialUrl = (value, id) => {
  if (isTodo(value)) return "";
  const trimmed = String(value).trim();
  if (!trimmed) return "";
  if (id === "telegram" && trimmed.startsWith("@")) {
    return `https://t.me/${trimmed.slice(1)}`;
  }
  return trimmed;
};

const ICONS = {
  github:
    '<svg viewBox="0 0 512 512" aria-hidden="true" focusable="false"><path d="M335 499c-13 0-16-6-16-12l1-70c0-24-8-40-18-48 57-6 117-28 117-126 0-28-10-51-26-69 3-6 11-32-3-67 0 0-21-7-70 26-42-12-86-12-128 0-49-33-70-26-70-26-14 35-6 61-3 67-16 18-26 41-26 69 0 98 59 120 116 126-7 7-14 18-16 35-15 6-52 17-74-22 0 0-14-24-40-26 0 0-25 0-1 16 0 0 16 7 28 37 0 0 15 50 86 34l1 44c0 6-3 12-16 12-14 0-12 17-12 17H347s2-17-12-17Z"/></svg>',
  linkedin:
    '<svg viewBox="0 0 512 512" aria-hidden="true" focusable="false"><circle cx="142" cy="138" r="37"/><path d="M244 194v198M142 194v198" stroke="currentColor" stroke-width="66" stroke-linecap="round"/><path d="M276 282c0-20 13-40 36-40 24 0 33 18 33 45v105h66V279c0-61-32-89-76-89-34 0-51 19-59 32" fill="currentColor"/></svg>',
  telegram:
    '<svg viewBox="0 0 512 512" aria-hidden="true" focusable="false"><path d="M291 220q6-4 8-1t-3 8c-31 32-54 50-67 65q-9 10 5 20l62 42c25 17 33 3 36-14q17-91 24-151c2-15-3-23-22-17q-27 8-194 81c-21 8-17 17-5 21s21 7 33 10 20 4 34-5M257 64a192 192 0 11-2 0"/></svg>'
};

const setMeta = (ui) => {
  if (!ui) return;
  const page = document.body ? document.body.dataset.page : null;
  const pageKey = page === "404" ? "notFound" : page === "offline" ? "offline" : null;
  const metaSource = pageKey && ui[pageKey] ? ui[pageKey] : ui.meta;
  if (!metaSource) return;
  let title = "";
  let description = "";
  if (pageKey) {
    title = metaSource.metaTitle || "";
    description = metaSource.metaDescription || "";
  } else if (page === "resume") {
    title = metaSource.resumeTitle || "";
    description = metaSource.resumeDescription || "";
  } else {
    title = metaSource.title || "";
    description = metaSource.description || "";
  }
  if (!title && baseUi && baseUi.meta) {
    title = page === "resume" ? baseUi.meta.resumeTitle : baseUi.meta.title;
  }
  if (!description && baseUi && baseUi.meta) {
    description = page === "resume" ? baseUi.meta.resumeDescription : baseUi.meta.description;
  }
  if (title) document.title = title;
  if (description) {
    const meta = document.querySelector("meta[name='description']");
    if (meta) meta.setAttribute("content", description);
  }
  updateSocialMeta(title, description, document.documentElement.lang || DEFAULT_LANG);
};

const applyTranslations = (ui) => {
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    const key = node.getAttribute("data-i18n");
    const value = resolveKey(ui, key);
    if (value) {
      node.textContent = value;
      return;
    }
    const fallback = baseUi ? resolveKey(baseUi, key) : null;
    if (fallback) node.textContent = fallback;
  });
};

const getUiString = (key) => {
  const value = resolveKey(currentUi, key);
  if (value) return value;
  return baseUi ? resolveKey(baseUi, key) : "";
};

const applyContent = (content) => {
  document.querySelectorAll("[data-content]").forEach((node) => {
    const key = node.getAttribute("data-content");
    const value = resolveKey(content, key);
    if (!value) return;
    node.textContent = value;
    if (node.tagName === "A") {
      if (key.endsWith("email")) node.setAttribute("href", `mailto:${value}`);
      if (key.endsWith("phone")) node.setAttribute("href", `tel:${value.replace(/\s+/g, "")}`);
    }
  });
};

const renderSkills = (content) => {
  const container = document.querySelector("[data-skills]");
  if (!container || !content.skills) return;
  container.innerHTML = content.skills
    .map((group) => {
      const items = group.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
      return `
        <article class="card">
          <h3>${escapeHtml(group.title)}</h3>
          <ul>${items}</ul>
        </article>
      `;
    })
    .join("");
};

const renderProjects = (content) => {
  const container = document.querySelector("[data-projects]");
  if (!container || !content.projects) return;
  container.innerHTML = content.projects
    .map((project) => {
      const tools = project.tools.map((tool) => `<span class="chip">${escapeHtml(tool)}</span>`).join("");
      const projectUrl = isValidUrl(project.github) ? project.github : "";
      const title = projectUrl
        ? `<a href="${projectUrl}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(project.title)}">${escapeHtml(project.title)}</a>`
        : escapeHtml(project.title);
      return `
        <article class="card">
          <h3>${title}</h3>
          <p>${escapeHtml(project.description)}</p>
          <div class="socials">${tools}</div>
        </article>
      `;
    })
    .join("");
};

const renderEducation = (content) => {
  const container = document.querySelector("[data-education]");
  if (!container || !content.education) return;
  container.innerHTML = content.education
    .map(
      (item) => `
      <article class="timeline-item">
        <h3>${escapeHtml(item.school)}</h3>
        <p>${escapeHtml(item.degree)}</p>
        <span class="timeline-meta">${escapeHtml(item.period)}</span>
      </article>
    `
    )
    .join("");
};

const renderTraining = (content) => {
  const container = document.querySelector("[data-training]");
  if (!container || !content.training) return;
  container.innerHTML = content.training
    .map((item) => {
      const certUrl = item.certificate && isValidUrl(item.certificate.url) ? item.certificate.url : "";
      const title = certUrl
        ? `<a href="${certUrl}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(item.title)}">${escapeHtml(item.title)}</a>`
        : escapeHtml(item.title);
      return `
      <article class="timeline-item">
        <h3>${title}</h3>
        <p>${escapeHtml(item.details)}</p>
        <span class="timeline-meta">${escapeHtml(item.period)}</span>
      </article>
    `;
    })
    .join("");
};

const renderLanguage = (content) => {
  const container = document.querySelector("[data-language]");
  if (!container || !content.language) return;
  container.innerHTML = content.language
    .map(
      (item) => `
      <article class="card">
        <h3>${escapeHtml(item.name)}</h3>
        <p>${escapeHtml(item.level)}</p>
      </article>
    `
    )
    .join("");
};

const renderSocialLinks = (content) => {
  const containers = document.querySelectorAll("[data-socials], [data-footer-socials]");
  if (!content.socials || !containers.length) return;

  const items = content.socials
    .map((item) => {
      const normalized = normalizeSocialUrl(item.url, item.id);
      if (!isValidUrl(normalized)) return "";
      const icon = ICONS[item.id] || "";
      if (!icon) return "";
      const label = escapeHtml(item.label || item.id);
      return `
        <a class="social-link" href="${normalized}" target="_blank" rel="noopener noreferrer" aria-label="${label}">
          ${icon}
          <span class="sr-only">${label}</span>
        </a>
      `;
    })
    .filter(Boolean)
    .join("");

  containers.forEach((container) => {
    container.innerHTML = items ? `<div class="social-links">${items}</div>` : "";
  });
};

const updateLangLabel = (lang) => {
  const current = getLangMeta(lang);
  const flagNode = document.querySelector("[data-lang-flag]");
  document.querySelectorAll("[data-lang-current]").forEach((node) => {
    node.textContent = current.name;
  });
  if (flagNode) flagNode.textContent = current.flag;
};

const buildLanguageMenu = (lang) => {
  const menu = document.querySelector("[data-lang-menu]");
  if (!menu) return;
  menu.classList.remove("is-open");
  menu.hidden = true;
  menu.innerHTML = LANGS.map(
    (item) => {
      return `
    <button type="button" class="lang-option${item.code === lang ? " is-active" : ""}" data-lang-option="${item.code}" aria-current="${item.code === lang ? "true" : "false"}">
      <span class="lang-option-main">
        <span class="lang-option-name">${item.name}</span>
      </span>
      <span class="lang-option-meta" aria-hidden="true">
        <span class="lang-option-flag">${item.flag}</span>
      </span>
    </button>
  `;
    }
  ).join("");
  menu.querySelectorAll("[data-lang-option]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await setLanguage(btn.getAttribute("data-lang-option"));
      closeLangMenu();
    });
  });
  updateLangLabel(lang);
};

const updateLangSwitcherLabel = (ui) => {
  const toggle = document.querySelector("[data-lang-toggle]");
  if (!toggle) return;
  const label = resolveKey(ui, "langSwitcher.label") || (baseUi ? resolveKey(baseUi, "langSwitcher.label") : "");
  if (label) toggle.setAttribute("aria-label", label);
};

const getLangToggle = () => document.querySelector("[data-lang-toggle]");
const getLangMenu = () => document.querySelector("[data-lang-menu]");

const closeLangMenu = () => {
  const menu = getLangMenu();
  const toggle = getLangToggle();
  if (!menu || !toggle) return;
  const navLang = menu.closest(".nav-lang");
  if (navLang) navLang.classList.remove("is-open");
  menu.classList.remove("is-open");
  menu.hidden = true;
  toggle.setAttribute("aria-expanded", "false");
};

const toggleLangMenu = () => {
  const menu = getLangMenu();
  const toggle = getLangToggle();
  if (!menu || !toggle) return;
  const navMenu = document.querySelector("[data-nav-menu]");
  const navToggle = document.querySelector("[data-nav-toggle]");
  if (navMenu && navToggle) {
    navMenu.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
  }
  const navLang = menu.closest(".nav-lang");
  const isOpen = menu.classList.toggle("is-open");
  if (navLang) navLang.classList.toggle("is-open", isOpen);
  menu.hidden = !isOpen;
  toggle.setAttribute("aria-expanded", String(isOpen));
};

const loadLanguage = async (lang) => {
  setHtmlLang(lang);
  updateCanonical();
  updateHreflangLinks();
  if (!baseUi) baseUi = await fetchUiStrings("en");
  let ui = null;
  try {
    ui = await fetchUiStrings(lang);
  } catch (error) {
    ui = baseUi;
  }
  currentUi = ui;
  setMeta(ui);
  applyTranslations(ui);
  updateLangSwitcherLabel(ui);
  try {
    let content = null;
    try {
      content = await fetchJson(`data/content-${lang}.json`);
    } catch (error) {
      content = await fetchJson("data/content-en.json");
    }
    currentContent = content;
    applyContent(content);
    renderSkills(content);
    renderProjects(content);
    renderEducation(content);
    renderTraining(content);
    renderLanguage(content);
    renderSocialLinks(content);
  } catch (error) {
    currentContent = null;
  }
  buildLanguageMenu(lang);
};

const setLanguage = async (lang) => {
  if (currentLang === lang) return;
  currentLang = lang;
  localStorage.setItem(LANG_KEY, lang);
  await loadLanguage(lang);
};

const showUpdateToast = (registration) => {
  const toast = document.querySelector("[data-update-toast]");
  const button = document.querySelector("[data-update-btn]");
  const label = toast ? toast.querySelector("[data-update-label]") : null;
  if (!toast || !button || !registration || !registration.waiting) return;
  const availableText = getUiString("update.available");
  if (label && availableText) label.textContent = availableText;
  const buttonText = getUiString("update.button");
  if (buttonText) button.textContent = buttonText;
  toast.hidden = false;
  button.addEventListener(
    "click",
    () => {
      button.disabled = true;
      const updatingText = getUiString("update.updating") || "Updating...";
      button.textContent = updatingText;
      registration.waiting.postMessage({ type: "SKIP_WAITING" });
    },
    { once: true }
  );
};

const initServiceWorker = () => {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").then((registration) => {
      if (registration.waiting) {
        showUpdateToast(registration);
      }
      registration.addEventListener("updatefound", () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener("statechange", () => {
          if (installing.state === "installed" && navigator.serviceWorker.controller) {
            showUpdateToast(registration);
          }
        });
      });
    }).catch(() => {});
  });
};

const initInstallPrompt = () => {
  const banner = document.querySelector("[data-install]");
  const installBtn = document.querySelector("[data-install-btn]");
  const dismissBtn = document.querySelector("[data-install-dismiss]");
  if (!banner || !installBtn || !dismissBtn) return;

  let deferredPrompt = null;
  const dismissedAt = Number(localStorage.getItem(INSTALL_KEY) || 0);
  if (dismissedAt && Date.now() - dismissedAt < INSTALL_TTL) return;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    banner.hidden = false;
  });

  installBtn.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    banner.hidden = true;
  });

  dismissBtn.addEventListener("click", () => {
    banner.hidden = true;
    localStorage.setItem(INSTALL_KEY, String(Date.now()));
  });
};

const initPdfLazyLoad = () => {
  const container = document.querySelector("[data-pdf-container]");
  const placeholder = document.querySelector("[data-pdf-placeholder]");
  const loadBtn = document.querySelector("[data-pdf-load]");
  if (!container || !placeholder || !loadBtn) return;

  let loaded = false;
  const loadPdf = () => {
    if (loaded) return;
    loaded = true;
    const object = document.createElement("object");
    object.setAttribute("data", "assets/resume.pdf");
    object.setAttribute("type", "application/pdf");
    object.setAttribute("width", "100%");
    object.setAttribute("height", "820");
    const pdfLabel = getUiString("resume.pdfLabel");
    object.setAttribute("aria-label", pdfLabel || "Resume PDF");
    object.innerHTML = `
      <div class="resume-fallback">
        <p data-i18n="resume.fallback">Your browser does not support embedded PDFs. Please use the buttons above.</p>
        <a class="btn primary" href="assets/resume.pdf" download data-i18n="resume.download">Download PDF</a>
        <a class="btn ghost" href="assets/resume.pdf" target="_blank" rel="noopener" data-i18n="resume.open">Open in new tab</a>
      </div>
    `;
    container.innerHTML = "";
    container.appendChild(object);
    if (currentUi) applyTranslations(currentUi);
  };

  loadBtn.addEventListener("click", loadPdf);

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            loadPdf();
            observer.disconnect();
          }
        });
      },
      { rootMargin: "200px" }
    );
    observer.observe(container);
  }
};

const initNav = () => {
  const toggle = document.querySelector("[data-nav-toggle]");
  const menu = document.querySelector("[data-nav-menu]");
  if (!toggle || !menu) return;

  const closeMenu = () => {
    menu.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
  };

  toggle.addEventListener("click", () => {
    closeLangMenu();
    const isOpen = menu.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });

  document.addEventListener("click", (event) => {
    if (!menu.classList.contains("is-open")) return;
    if (menu.contains(event.target) || toggle.contains(event.target)) return;
    closeMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });
};

const initLangToggle = () => {
  const toggle = document.querySelector("[data-lang-toggle]");
  if (!toggle) return;
  toggle.addEventListener("click", () => toggleLangMenu());
  document.addEventListener("click", (event) => {
    const menu = getLangMenu();
    if (!menu || menu.hidden) return;
    if (menu.contains(event.target) || toggle.contains(event.target)) return;
    closeLangMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeLangMenu();
  });
};

const initUtilityActions = () => {
  document.querySelectorAll("[data-back]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = "index.html";
      }
    });
  });
  document.querySelectorAll("[data-retry]").forEach((btn) => {
    btn.addEventListener("click", () => window.location.reload());
  });
};

const init = async () => {
  initNav();
  initLangToggle();
  initUtilityActions();
  runIdle(initServiceWorker);
  runIdle(initInstallPrompt);
  runIdle(initPdfLazyLoad);
  updateCanonical();
  updateHreflangLinks();
  const initialLang = getLangFromQuery() || getStoredLang() || DEFAULT_LANG;
  await setLanguage(initialLang);
  if ("serviceWorker" in navigator) {
    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
  }
};

init();
