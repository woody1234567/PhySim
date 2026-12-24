<template>
  <div class="min-h-screen bg-base-200 p-4 md:p-8">
    <div class="max-w-4xl mx-auto">
      <!-- Hero Section -->
      <div class="hero bg-base-100 rounded-box shadow-xl mb-8">
        <div class="hero-content text-center py-12">
          <div class="max-w-md">
            <h1 class="text-5xl font-bold text-primary">
              {{ t.about.title }}
            </h1>
            <p class="py-6 text-lg">
              {{ t.about.intro }}
            </p>
            <NuxtLink to="/" class="btn btn-primary">
              {{ t.about.cta }}
            </NuxtLink>
          </div>
        </div>
      </div>

      <!-- Project Details -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Card 1: Purpose -->
        <div class="card bg-base-100 shadow-xl">
          <div class="card-body">
            <h2 class="card-title text-secondary">
              <Icon name="lucide:target" class="h-5 w-5" />
              {{ t.about.purposeTitle }}
            </h2>
            <p>
              {{ t.about.purposeBody }}
            </p>
          </div>
        </div>

        <!-- Card 2: Tech Stack -->
        <div class="card bg-base-100 shadow-xl">
          <div class="card-body">
            <h2 class="card-title text-accent">
              <Icon name="lucide:code" class="h-5 w-5" />
              {{ t.about.techTitle }}
            </h2>
            <p>
              {{ t.about.techBody }}
            </p>
            <ul class="list-disc list-inside mt-2 opacity-80">
              <li v-for="item in t.about.techItems" :key="item">
                {{ item }}
              </li>
            </ul>
          </div>
        </div>
      </div>

      <!-- Footer / Contact info -->
      <div class="mt-8 text-center opacity-50 text-sm">
        <p>{{ t.about.footerNote }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { t } = useI18n();

useHead({
  title: () => t.value.about.metaTitle,
  meta: [
    {
      name: "description",
      content: () => t.value.about.metaDescription,
    },
  ],
});
</script>
