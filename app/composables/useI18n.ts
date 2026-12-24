export type Locale = "en" | "zh-TW";

export interface LocalizedText {
  en: string;
  "zh-TW": string;
}

const STORAGE_KEY = "physim-locale";

const messages = {
  en: {
    nav: {
      home: "Home",
      about: "About",
      contact: "Contact me",
      search: "Search...",
      searchAria: "Search simulations",
      menuAria: "Menu",
      switchLang: "中文",
      switchLangAria: "Switch language to Traditional Chinese",
    },
    hero: {
      titleLine1: "Learning physics",
      titleHighlight: "with world in your hand",
      subtitle: "PhySim, your learning companion.",
      cta: "Start Exploring",
    },
    home: {
      eyebrow: "Interactive Physics Labs",
      heading: "Explore by Domain",
      subheading:
        "Browse interactive 3D and 2D physics simulations organized by field.",
      jumpTo: "Domains",
      simCount: "{count} sims",
      simCountSingle: "{count} sim",
      trySimulation: "Try Simulation",
    },
    search: {
      placeholder: "Search simulations, domains, or topics...",
      allCategories: "All",
      noResultsTitle: "No simulations found",
      noResultsHint: "Try another keyword or clear your filters.",
      clearFilters: "Clear filters",
      navigate: "Navigate",
      select: "Open",
      close: "Close",
      pagesLabel: "Pages",
      simulationsLabel: "Simulations",
      resultCount: "{count} results",
      resultCountSingle: "{count} result",
    },
    about: {
      metaTitle: "About - PhySim",
      metaDescription: "About the PhySim interactive physics simulation project",
      title: "About PhySim",
      intro:
        "Welcome to PhySim, an interactive physics simulation platform designed to visualize and demonstrate complex physical concepts with ease.",
      cta: "Start Simulation",
      purposeTitle: "Our Purpose",
      purposeBody:
        "This project aims to bridge the gap between theoretical physics and visual understanding. By using real-time rendering and accurate physics engines, we bring equations to life.",
      techTitle: "Technology",
      techBody:
        "Built with modern web technologies for performance and scalability:",
      techItems: [
        "Nuxt 4 & Vue 3",
        "Three.js for 3D Rendering",
        "Cannon-es for Physics",
        "DaisyUI & Tailwind CSS",
      ],
      footerNote: "Created as an interactive physics learning project. © 2025",
    },
    footer: {
      copyright: "StudyWithWoody All rights reserved",
      social: "Social",
    },
  },
  "zh-TW": {
    nav: {
      home: "首頁",
      about: "關於",
      contact: "聯絡我",
      search: "搜尋模擬...",
      searchAria: "搜尋物理模擬",
      menuAria: "選單",
      switchLang: "EN",
      switchLangAria: "切換語言為英文",
    },
    hero: {
      titleLine1: "學習物理",
      titleHighlight: "讓世界盡在手中",
      subtitle: "PhySim，你的物理學習夥伴。",
      cta: "開始探索",
    },
    home: {
      eyebrow: "互動式物理實驗室",
      heading: "依領域探索",
      subheading: "瀏覽依不同物理領域整理的互動式 2D / 3D 模擬實驗。",
      jumpTo: "領域",
      simCount: "{count} 個模擬",
      simCountSingle: "{count} 個模擬",
      trySimulation: "進入模擬",
    },
    search: {
      placeholder: "搜尋模擬名稱、領域或主題關鍵字...",
      allCategories: "全部",
      noResultsTitle: "找不到符合的模擬",
      noResultsHint: "試試看其他關鍵字，或清除篩選條件。",
      clearFilters: "清除篩選",
      navigate: "移動",
      select: "開啟",
      close: "關閉",
      pagesLabel: "頁面",
      simulationsLabel: "物理模擬",
      resultCount: "共 {count} 項結果",
      resultCountSingle: "共 {count} 項結果",
    },
    about: {
      metaTitle: "關於 - PhySim",
      metaDescription: "關於 PhySim 互動式物理模擬平台",
      title: "關於 PhySim",
      intro:
        "歡迎來到 PhySim，這是一個專為視覺化與互動示範複雜物理概念而設計的物理模擬平台。",
      cta: "開始探索模擬",
      purposeTitle: "專案理念",
      purposeBody:
        "本專案致力於縮短理論物理與直覺理解之間的距離，透過即時渲染與精確的物理引擎，讓方程式化為生動的動態畫面。",
      techTitle: "使用技術",
      techBody: "採用現代化網頁技術打造，兼顧效能與擴充性：",
      techItems: [
        "Nuxt 4 & Vue 3",
        "Three.js 3D 即時渲染",
        "Cannon-es 物理引擎",
        "DaisyUI & Tailwind CSS",
      ],
      footerNote: "互動式物理學習專案。© 2025",
    },
    footer: {
      copyright: "StudyWithWoody 版權所有",
      social: "社群",
    },
  },
} as const;

export function useI18n() {
  const locale = useState<Locale>("physim-locale", () => {
    if (import.meta.client) {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "zh-TW") {
        return saved;
      }
    }
    return "en";
  });

  const setLocale = (next: Locale) => {
    locale.value = next;
    if (import.meta.client) {
      localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.lang = next === "zh-TW" ? "zh-Hant" : "en";
    }
  };

  const toggleLocale = () => {
    setLocale(locale.value === "en" ? "zh-TW" : "en");
  };

  const t = computed(() => messages[locale.value]);

  const l = (text: LocalizedText): string => text[locale.value];

  const formatCount = (
    count: number,
    singular: string,
    plural: string,
  ): string => {
    const template = count === 1 ? singular : plural;
    return template.replace("{count}", String(count));
  };

  if (import.meta.client) {
    watchEffect(() => {
      document.documentElement.lang =
        locale.value === "zh-TW" ? "zh-Hant" : "en";
    });
  }

  return {
    locale,
    setLocale,
    toggleLocale,
    t,
    l,
    formatCount,
  };
}
