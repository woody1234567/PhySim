<template>
  <div
    class="card bg-base-100 w-full max-w-sm mx-auto shadow-xl hover:shadow-2xl transition-shadow duration-300 border border-base-200/70"
  >
    <figure class="px-8 pt-8">
      <img
        :src="image"
        :alt="title"
        class="rounded-xl h-48 w-full object-cover"
      />
    </figure>
    <div class="card-body items-center text-center">
      <h3 class="card-title">{{ title }}</h3>
      <p class="text-sm text-base-content/75">{{ description }}</p>
      <div class="card-actions mt-4">
        <NuxtLink :to="to" class="btn btn-primary">
          {{ t.home.trySimulation }}
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { t } = useI18n();

defineProps({
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  image: {
    type: String,
    default:
      "https://img.daisyui.com/images/stock/photo-1606107557195-0e29a4b5b4aa.webp",
  },
  to: {
    type: String,
    required: true,
  },
});
</script>

<style scoped></style>
