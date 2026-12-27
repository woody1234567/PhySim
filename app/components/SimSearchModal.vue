<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isOpen"
        class="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-sm p-4 pt-[10vh]"
        role="dialog"
        aria-modal="true"
        :aria-label="t.nav.searchAria"
        @mousedown.self="close"
      >
        <div
          class="w-full max-w-2xl bg-base-100 rounded-2xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[80vh]"
        >
          <!-- Search Input -->
          <div
            class="flex items-center gap-3 px-4 py-3 border-b border-base-300 shrink-0"
          >
            <Icon
              name="lucide:search"
              class="h-5 w-5 text-base-content/60 shrink-0"
            />
            <input
              ref="inputRef"
              v-model="query"
              type="text"
              class="input input-ghost w-full px-0 focus:outline-none focus:bg-transparent text-base"
              :placeholder="t.search.placeholder"
              @keydown="onInputKeydown"
            />
            <button
              v-if="query"
              type="button"
              class="btn btn-ghost btn-xs btn-circle"
              :aria-label="t.search.clearFilters"
              @click="query = ''"
            >
              <Icon name="lucide:x" class="h-4 w-4" />
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-xs"
              :aria-label="t.search.close"
              @click="close"
            >
              <kbd class="kbd kbd-xs">Esc</kbd>
            </button>
          </div>

          <!-- Category Filter Chips -->
          <div
            class="flex flex-wrap items-center gap-2 px-4 py-2.5 border-b border-base-200 shrink-0"
          >
            <button
              type="button"
              class="btn btn-xs rounded-full shrink-0"
              :class="
                selectedCategory === 'all' ? 'btn-primary' : 'btn-ghost border border-base-300'
              "
              @click="selectCategory('all')"
            >
              {{ t.search.allCategories }}
            </button>
            <button
              v-for="cat in SIM_CATEGORIES"
              :key="cat.id"
              type="button"
              class="btn btn-xs rounded-full shrink-0 gap-1"
              :class="
                selectedCategory === cat.id
                  ? 'btn-primary'
                  : 'btn-ghost border border-base-300'
              "
              @click="selectCategory(cat.id)"
            >
              <Icon :name="cat.icon" class="h-3.5 w-3.5" />
              {{ l(cat.title) }}
            </button>
          </div>

          <!-- Results List -->
          <div ref="listRef" class="overflow-y-auto p-2 flex-1 min-h-0">
            <!-- Quick Pages (when viewing All) -->
            <template v-if="filteredPages.length > 0 && selectedCategory === 'all'">
              <div
                class="px-3 pt-2 pb-1 text-xs font-semibold uppercase tracking-wider text-base-content/50"
              >
                {{ t.search.pagesLabel }}
              </div>
              <button
                v-for="page in filteredPages"
                :key="page.to"
                type="button"
                :data-nav-index="flatIndexMap.get(page.key)"
                class="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-colors"
                :class="
                  activeIndex === flatIndexMap.get(page.key)
                    ? 'bg-primary text-primary-content'
                    : 'hover:bg-base-200'
                "
                @mouseenter="activeIndex = flatIndexMap.get(page.key) ?? 0"
                @click="goTo(page.to)"
              >
                <span
                  class="flex h-8 w-8 items-center justify-center rounded-lg shrink-0"
                  :class="
                    activeIndex === flatIndexMap.get(page.key)
                      ? 'bg-primary-content/20'
                      : 'bg-base-200'
                  "
                >
                  <Icon :name="page.icon" class="h-4 w-4" />
                </span>
                <span class="font-medium flex-1 truncate">{{ page.label }}</span>
                <Icon name="lucide:corner-down-left" class="h-3.5 w-3.5 opacity-50" />
              </button>
            </template>

            <!-- Grouped Simulation Results -->
            <template v-if="groupedResults.length > 0">
              <div v-for="group in groupedResults" :key="group.category.id">
                <div
                  class="flex items-center gap-1.5 px-3 pt-3 pb-1 text-xs font-semibold uppercase tracking-wider text-base-content/50"
                >
                  <Icon :name="group.category.icon" class="h-3.5 w-3.5" />
                  <span>{{ l(group.category.title) }}</span>
                </div>
                <button
                  v-for="sim in group.items"
                  :key="sim.id"
                  type="button"
                  :data-nav-index="flatIndexMap.get(`sim:${sim.id}`)"
                  class="w-full flex items-start gap-3 px-3 py-2.5 rounded-xl text-left transition-colors"
                  :class="
                    activeIndex === flatIndexMap.get(`sim:${sim.id}`)
                      ? 'bg-primary text-primary-content'
                      : 'hover:bg-base-200'
                  "
                  @mouseenter="activeIndex = flatIndexMap.get(`sim:${sim.id}`) ?? 0"
                  @click="goTo(sim.to)"
                >
                  <span
                    class="flex h-9 w-9 items-center justify-center rounded-lg shrink-0 mt-0.5"
                    :class="
                      activeIndex === flatIndexMap.get(`sim:${sim.id}`)
                        ? 'bg-primary-content/20'
                        : 'bg-base-200'
                    "
                  >
                    <Icon :name="sim.icon" class="h-4 w-4" />
                  </span>
                  <div class="min-w-0 flex-1">
                    <div class="font-semibold text-sm leading-snug truncate">
                      {{ l(sim.title) }}
                    </div>
                    <div
                      class="text-xs line-clamp-1 mt-0.5"
                      :class="
                        activeIndex === flatIndexMap.get(`sim:${sim.id}`)
                          ? 'text-primary-content/80'
                          : 'text-base-content/60'
                      "
                    >
                      {{ l(sim.description) }}
                    </div>
                  </div>
                  <Icon
                    name="lucide:arrow-right"
                    class="h-4 w-4 shrink-0 self-center opacity-50"
                  />
                </button>
              </div>
            </template>

            <!-- Empty State -->
            <div
              v-else-if="filteredPages.length === 0"
              class="flex flex-col items-center justify-center py-12 px-4 text-center"
            >
              <Icon
                name="lucide:search-x"
                class="h-10 w-10 text-base-content/30 mb-3"
              />
              <p class="font-semibold text-base-content/80">
                {{ t.search.noResultsTitle }}
              </p>
              <p class="text-sm text-base-content/50 mt-1">
                {{ t.search.noResultsHint }}
              </p>
              <button
                type="button"
                class="btn btn-sm btn-outline mt-4"
                @click="clearFilters"
              >
                {{ t.search.clearFilters }}
              </button>
            </div>
          </div>

          <!-- Footer Hints -->
          <div
            class="flex items-center justify-between gap-2 px-4 py-2 border-t border-base-200 bg-base-200/40 text-xs text-base-content/60"
          >
            <div class="flex items-center gap-3">
              <span class="hidden sm:inline-flex items-center gap-1">
                <kbd class="kbd kbd-xs">↑</kbd>
                <kbd class="kbd kbd-xs">↓</kbd>
                {{ t.search.navigate }}
              </span>
              <span class="hidden sm:inline-flex items-center gap-1">
                <kbd class="kbd kbd-xs">Enter</kbd>
                {{ t.search.select }}
              </span>
              <span class="inline-flex items-center gap-1">
                <kbd class="kbd kbd-xs">Esc</kbd>
                {{ t.search.close }}
              </span>
            </div>
            <span>
              {{
                formatCount(
                  totalSimResults,
                  t.search.resultCountSingle,
                  t.search.resultCount,
                )
              }}
            </span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import {
  SIM_CATEGORIES,
  SIMULATIONS,
  type SimulationCategoryId,
} from "~/data/simulations";

const isOpen = defineModel<boolean>({ default: false });

const { t, l, formatCount } = useI18n();
const router = useRouter();

const query = ref("");
const selectedCategory = ref<SimulationCategoryId | "all">("all");
const activeIndex = ref(0);
const inputRef = ref<HTMLInputElement | null>(null);
const listRef = ref<HTMLElement | null>(null);

const pages = computed(() => [
  {
    key: "page:home",
    label: t.value.nav.home,
    to: "/",
    icon: "lucide:home",
    keywords: ["home", "index", "main", "首頁", "主頁"],
  },
  {
    key: "page:about",
    label: t.value.nav.about,
    to: "/About",
    icon: "lucide:info",
    keywords: ["about", "contact", "關於", "聯絡", "介紹"],
  },
]);

const normalizedQuery = computed(() => query.value.trim().toLowerCase());

const filteredPages = computed(() => {
  if (selectedCategory.value !== "all") return [];
  const q = normalizedQuery.value;
  if (!q) return pages.value;
  return pages.value.filter(
    (p) =>
      p.label.toLowerCase().includes(q) ||
      p.keywords.some((kw) => kw.toLowerCase().includes(q)),
  );
});

const groupedResults = computed(() => {
  const q = normalizedQuery.value;
  return SIM_CATEGORIES.filter(
    (cat) => selectedCategory.value === "all" || selectedCategory.value === cat.id,
  )
    .map((category) => {
      const catMatchesQuery =
        !q ||
        category.title.en.toLowerCase().includes(q) ||
        category.title["zh-TW"].toLowerCase().includes(q) ||
        category.description.en.toLowerCase().includes(q) ||
        category.description["zh-TW"].toLowerCase().includes(q);

      const items = SIMULATIONS.filter((sim) => {
        if (sim.category !== category.id) return false;
        if (!q || catMatchesQuery) return true;
        return (
          sim.title.en.toLowerCase().includes(q) ||
          sim.title["zh-TW"].toLowerCase().includes(q) ||
          sim.description.en.toLowerCase().includes(q) ||
          sim.description["zh-TW"].toLowerCase().includes(q) ||
          sim.keywords.some((kw) => kw.toLowerCase().includes(q))
        );
      });

      return { category, items };
    })
    .filter((group) => group.items.length > 0);
});

const totalSimResults = computed(() =>
  groupedResults.value.reduce((acc, g) => acc + g.items.length, 0),
);

const flatItems = computed(() => {
  const items: { key: string; to: string }[] = [];
  if (selectedCategory.value === "all") {
    for (const page of filteredPages.value) {
      items.push({ key: page.key, to: page.to });
    }
  }
  for (const group of groupedResults.value) {
    for (const sim of group.items) {
      items.push({ key: `sim:${sim.id}`, to: sim.to });
    }
  }
  return items;
});

const flatIndexMap = computed(() => {
  const map = new Map<string, number>();
  flatItems.value.forEach((item, idx) => map.set(item.key, idx));
  return map;
});

watch(flatItems, () => {
  if (activeIndex.value >= flatItems.value.length) {
    activeIndex.value = 0;
  }
});

watch(isOpen, async (open) => {
  if (open) {
    activeIndex.value = 0;
    await nextTick();
    inputRef.value?.focus();
    document.body.style.overflow = "hidden";
  } else {
    document.body.style.overflow = "";
  }
});

const close = () => {
  isOpen.value = false;
};

const selectCategory = (cat: SimulationCategoryId | "all") => {
  selectedCategory.value = cat;
  activeIndex.value = 0;
  inputRef.value?.focus();
};

const clearFilters = () => {
  query.value = "";
  selectedCategory.value = "all";
  activeIndex.value = 0;
  inputRef.value?.focus();
};

const goTo = async (to: string) => {
  close();
  await router.push(to);
};

const scrollActiveIntoView = () => {
  nextTick(() => {
    const el = listRef.value?.querySelector<HTMLElement>(
      `[data-nav-index="${activeIndex.value}"]`,
    );
    el?.scrollIntoView({ block: "nearest" });
  });
};

const onInputKeydown = (e: KeyboardEvent) => {
  const total = flatItems.value.length;
  if (e.key === "ArrowDown") {
    e.preventDefault();
    if (total === 0) return;
    activeIndex.value = (activeIndex.value + 1) % total;
    scrollActiveIntoView();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    if (total === 0) return;
    activeIndex.value = (activeIndex.value - 1 + total) % total;
    scrollActiveIntoView();
  } else if (e.key === "Enter") {
    e.preventDefault();
    const target = flatItems.value[activeIndex.value];
    if (target) {
      goTo(target.to);
    }
  } else if (e.key === "Escape") {
    e.preventDefault();
    close();
  }
};

const onGlobalKeydown = (e: KeyboardEvent) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    isOpen.value = !isOpen.value;
  } else if (e.key === "Escape" && isOpen.value) {
    close();
  }
};

onMounted(() => {
  window.addEventListener("keydown", onGlobalKeydown);
});

onUnmounted(() => {
  window.removeEventListener("keydown", onGlobalKeydown);
  document.body.style.overflow = "";
});
</script>
