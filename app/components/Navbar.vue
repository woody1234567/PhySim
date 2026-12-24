<template>
  <div class="navbar bg-base-100/80 backdrop-blur shadow-sm sticky top-0 z-30">
    <div class="navbar-start">
      <!-- Mobile Menu Dropdown -->
      <div class="dropdown">
        <label
          tabindex="0"
          class="btn btn-ghost lg:hidden"
          :aria-label="t.nav.menuAria"
        >
          <Icon name="lucide:menu" class="h-5 w-5" />
        </label>
        <ul
          tabindex="0"
          class="menu menu-sm dropdown-content mt-3 z-[1] p-2 shadow bg-base-100 rounded-box w-52"
        >
          <li>
            <NuxtLink to="/">{{ t.nav.home }}</NuxtLink>
          </li>
          <li>
            <NuxtLink to="/about">{{ t.nav.about }}</NuxtLink>
          </li>
          <li>
            <button
              type="button"
              class="flex items-center gap-2"
              @click="openSearch"
            >
              <Icon name="lucide:search" class="h-4 w-4" />
              {{ t.nav.search }}
            </button>
          </li>
          <li>
            <NuxtLink to="/about">{{ t.nav.contact }}</NuxtLink>
          </li>
          <li>
            <button
              type="button"
              class="flex items-center gap-2"
              :aria-label="t.nav.switchLangAria"
              @click="toggleLocale"
            >
              <Icon name="lucide:languages" class="h-4 w-4" />
              {{ t.nav.switchLang }}
            </button>
          </li>
        </ul>
      </div>

      <!-- Website Brand/Logo -->
      <NuxtLink class="btn btn-ghost text-xl normal-case font-bold" to="/">
        PhySim
      </NuxtLink>
    </div>

    <!-- Mobile Quick Actions -->
    <div class="navbar-end flex items-center gap-1 lg:hidden">
      <button
        type="button"
        class="btn btn-ghost btn-circle"
        :aria-label="t.nav.searchAria"
        @click="openSearch"
      >
        <Icon name="lucide:search" class="h-5 w-5" />
      </button>
      <button
        type="button"
        class="btn btn-ghost btn-sm font-semibold"
        :aria-label="t.nav.switchLangAria"
        @click="toggleLocale"
      >
        <Icon name="lucide:languages" class="h-4 w-4" />
        {{ t.nav.switchLang }}
      </button>
    </div>

    <!-- Desktop Menu -->
    <div class="navbar-end hidden lg:flex items-center gap-2 pr-4">
      <ul class="menu menu-horizontal px-1 font-bold">
        <li>
          <NuxtLink to="/">{{ t.nav.home }}</NuxtLink>
        </li>
        <li>
          <NuxtLink to="/about">{{ t.nav.about }}</NuxtLink>
        </li>
        <li>
          <NuxtLink to="/about">{{ t.nav.contact }}</NuxtLink>
        </li>
      </ul>

      <button
        type="button"
        class="btn btn-sm btn-outline border-base-300 text-base-content/70 hover:text-base-content font-normal gap-2 min-w-44 justify-between"
        :aria-label="t.nav.searchAria"
        @click="openSearch"
      >
        <span class="flex items-center gap-2">
          <Icon name="lucide:search" class="h-4 w-4" />
          <span>{{ t.nav.search }}</span>
        </span>
        <kbd class="kbd kbd-xs font-mono opacity-70">{{ shortcutLabel }}</kbd>
      </button>

      <button
        type="button"
        class="btn btn-sm btn-ghost font-semibold gap-1.5"
        :aria-label="t.nav.switchLangAria"
        @click="toggleLocale"
      >
        <Icon name="lucide:languages" class="h-4 w-4" />
        <span>{{ t.nav.switchLang }}</span>
      </button>
    </div>

    <SimSearchModal v-model="searchOpen" />
  </div>
</template>

<script setup lang="ts">
const { t, toggleLocale } = useI18n();
const searchOpen = ref(false);
const isMac = ref(false);

const shortcutLabel = computed(() => (isMac.value ? "⌘K" : "Ctrl K"));

const openSearch = () => {
  searchOpen.value = true;
};

onMounted(() => {
  isMac.value = /Mac|iPhone|iPad|iPod/i.test(navigator.platform);
});
</script>

<style scoped>
.navbar {
  transition:
    background-color 0.3s ease,
    backdrop-filter 0.3s ease;
}
</style>
