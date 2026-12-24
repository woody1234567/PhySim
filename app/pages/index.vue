<template>
  <div>
    <Hero @scrollToSims="scrollToSims" />
  </div>

  <div ref="simsSection" class="bg-base-100">
    <!-- Domain Overview & Quick Jump Bar -->
    <div class="border-b border-base-200 bg-base-100">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-8">
        <div class="text-center max-w-2xl mx-auto mb-8">
          <p
            class="text-xs font-semibold uppercase tracking-widest text-primary mb-2"
          >
            {{ t.home.eyebrow }}
          </p>
          <h2 class="text-3xl md:text-4xl font-bold tracking-tight">
            {{ t.home.heading }}
          </h2>
          <p class="mt-3 text-base-content/70">
            {{ t.home.subheading }}
          </p>
        </div>

        <nav
          :aria-label="t.home.jumpTo"
          class="flex flex-wrap items-center justify-center gap-2.5"
        >
          <button
            v-for="group in domainGroups"
            :key="group.category.id"
            type="button"
            class="btn btn-sm rounded-full btn-outline border-base-300 hover:btn-primary gap-2"
            @click="scrollToCategory(group.category.id)"
          >
            <Icon :name="group.category.icon" class="h-4 w-4" />
            <span>{{ l(group.category.title) }}</span>
            <span class="badge badge-sm badge-ghost">
              {{ group.items.length }}
            </span>
          </button>
        </nav>
      </div>
    </div>

    <!-- Categorized Domain Sections -->
    <section
      v-for="(group, index) in domainGroups"
      :id="`domain-${group.category.id}`"
      :key="group.category.id"
      class="py-16 scroll-mt-20 border-b border-base-200 last:border-b-0"
      :class="index % 2 === 1 ? 'bg-base-200/40' : 'bg-base-100'"
    >
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-4 border-b border-base-300/70"
        >
          <div class="flex items-start gap-4">
            <div
              class="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary shrink-0"
            >
              <Icon :name="group.category.icon" class="h-6 w-6" />
            </div>
            <div>
              <h2 class="text-2xl md:text-3xl font-bold tracking-tight">
                {{ l(group.category.title) }}
              </h2>
              <p class="text-sm md:text-base text-base-content/70 mt-1">
                {{ l(group.category.description) }}
              </p>
            </div>
          </div>

          <span class="badge badge-primary badge-soft badge-lg shrink-0">
            {{
              formatCount(
                group.items.length,
                t.home.simCountSingle,
                t.home.simCount,
              )
            }}
          </span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <SimCard
            v-for="sim in group.items"
            :key="sim.id"
            :title="l(sim.title)"
            :description="l(sim.description)"
            :image="sim.image"
            :to="sim.to"
          />
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import {
  SIM_CATEGORIES,
  getSimulationsByCategory,
  type SimulationCategoryId,
} from "~/data/simulations";

const { t, l, formatCount } = useI18n();
const simsSection = ref<HTMLElement | null>(null);

const domainGroups = computed(() =>
  SIM_CATEGORIES.map((category) => ({
    category,
    items: getSimulationsByCategory(category.id),
  })).filter((group) => group.items.length > 0),
);

const scrollToSims = () => {
  simsSection.value?.scrollIntoView({ behavior: "smooth" });
};

const scrollToCategory = (categoryId: SimulationCategoryId) => {
  const el = document.getElementById(`domain-${categoryId}`);
  el?.scrollIntoView({ behavior: "smooth" });
};
</script>

<style scoped></style>
