# CozyPantry — Recipe Finder by Ingredients 🍳

> A cozy, domain-driven Vue 3 web application that helps you discover delicious recipes based on ingredients currently in your pantry.

**🌐 Live Demo:** [recipe-finder-by-ingredients.vercel.app](https://recipe-finder-by-ingredients.vercel.app)

---

## ✨ Key Features

* **Ingredient-Based Recipe Matching**: Add ingredients from your pantry to match with recipes from the Spoonacular API.
* **Smart Category Detection**: Automatically categorizes items (Produce, Dairy, Spices, Pantry, Meat) as you type.
* **Interactive Cooking Checklist**: Check off ingredients as you prepare meals and follow step-by-step instructions.
* **Bookmark Recipes**: Save favorite recipes directly to `localStorage` for quick access anytime.
* **Secure API Proxy Layer**: API requests are masked through a Vercel serverless function proxy layer, protecting secret API credentials.
* **Offline Fallback Resilience**: Curated offline mock data fallback activates if daily API quota limits are reached.
* **Warm Rustic Aesthetic**: Custom UI built with Vue 3, TypeScript, and Tailwind CSS v4.

---

## 🛠️ Tech Stack

* **Frontend Framework**: Vue 3 (`<script setup>`, Composition API)
* **Language**: TypeScript
* **Build Tool**: Vite 6
* **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
* **State Management**: Pinia 2
* **Routing**: Vue Router 4
* **HTTP Client**: Axios
* **API**: Spoonacular Food API
* **Serverless Proxy**: Vercel Node Functions (`@vercel/node`)

---

## 🏗️ Architecture

The codebase follows **Atomic Design** combined with **Domain-Driven Design (DDD)**:

```text
src/
├── components/         # Global Atomic Primitives (atoms, molecules, organisms)
├── features/           # Domain Modules (ingredients, recipes)
│   ├── ingredients/   # Composables, components & types for ingredients
│   └── recipes/       # API layer, mock fallback, components & types for recipes
├── layouts/            # Page layout wrappers
├── pages/              # View pages (HomePage, RecipeDetailPage)
├── router/             # Vue Router configuration
├── services/           # Axios API client & proxy service
└── stores/             # Global Pinia store
```

---

## 🚀 Getting Started

### 1. Prerequisites
* Node.js `v18+`
* npm `v9+`

### 2. Installation
```bash
git clone https://github.com/mmy-lana/recipe-finder-by-ingredients.git
cd recipe-finder-by-ingredients
npm install
```

### 3. Environment Variables
Create a `.env.local` file in the root directory:
```env
SPOONACULAR_API_KEY=your_spoonacular_api_key_here
```

### 4. Run Development Server
```bash
npm run dev
```

### 5. Build for Production
```bash
npm run build
```

---

## 📄 License

MIT © 2026 CozyPantry
