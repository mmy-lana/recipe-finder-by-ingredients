<script setup lang="ts">
import NavBar from '../components/organisms/NavBar.vue';
</script>

<template>
  <div class="min-h-screen bg-stone-100 text-stone-900 flex flex-col font-sans selection:bg-amber-200 selection:text-amber-900">
    <NavBar />

    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <slot />
    </main>

    <footer class="bg-stone-200/60 border-t border-stone-300/50 py-6 mt-12">
      <div class="max-w-7xl mx-auto px-4 text-center text-xs text-stone-600">
        <p class="font-serif text-sm text-stone-800 font-bold mb-1">CozyPantry Recipe Finder</p>
        <p>Crafted with Vue 3, Tailwind CSS v4, and Spoonacular API.</p>
      </div>
    </footer>
  </div>
</template>