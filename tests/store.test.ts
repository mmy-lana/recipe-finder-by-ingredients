import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

const getRecipesByIngredients = vi.fn();

vi.mock('../src/features/recipes/api/spoonacular', () => ({
  getRecipesByIngredients: (...args: unknown[]) => getRecipesByIngredients(...args),
  getRecipeInformation: vi.fn(),
}));

class MemoryStorage {
  private store = new Map<string, string>();

  getItem(key: string): string | null {
    return this.store.has(key) ? (this.store.get(key) as string) : null;
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }

  key(index: number): string | null {
    return [...this.store.keys()][index] ?? null;
  }

  get length(): number {
    return this.store.size;
  }
}

const recipe = {
  id: 42,
  title: 'Chicken Rice Bowl',
  image: 'https://example.test/42.jpg',
  imageType: 'jpg',
  usedIngredientCount: 2,
  missedIngredientCount: 1,
  missedIngredients: [],
  usedIngredients: [],
  unusedIngredients: [],
  likes: 7,
};

const loadStore = async () => {
  const { useRecipeStore } = await import('../src/stores/useRecipeStore');
  return useRecipeStore();
};

describe('useRecipeStore', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', new MemoryStorage());
    setActivePinia(createPinia());
    getRecipesByIngredients.mockReset();
  });

  describe('pantry selection', () => {
    it('stores a trimmed, lower-cased ingredient name', async () => {
      const store = await loadStore();
      store.addIngredient('  Chicken  ');

      expect(store.selectedIngredients).toHaveLength(1);
      expect(store.selectedIngredients[0].name).toBe('chicken');
      expect(store.ingredientNames).toEqual(['chicken']);
    });

    it('ignores empty and whitespace-only submissions', async () => {
      const store = await loadStore();
      store.addIngredient('');
      store.addIngredient('   ');

      expect(store.selectedIngredients).toHaveLength(0);
    });

    it('de-duplicates case-insensitively', async () => {
      const store = await loadStore();
      store.addIngredient('Garlic');
      store.addIngredient('garlic');

      expect(store.selectedIngredients).toHaveLength(1);
    });

    it('keeps the category that was passed in', async () => {
      const store = await loadStore();
      store.addIngredient('tomato', 'Produce');

      expect(store.selectedIngredients[0].category).toBe('Produce');
    });

    it('removes one ingredient by id and leaves the rest', async () => {
      const store = await loadStore();
      store.addIngredient('rice');
      store.addIngredient('egg');
      const id = store.selectedIngredients[0].id;

      store.removeIngredient(id);

      expect(store.ingredientNames).toEqual(['egg']);
    });

    it('ignores an unknown id', async () => {
      const store = await loadStore();
      store.addIngredient('rice');

      store.removeIngredient('does-not-exist');

      expect(store.ingredientNames).toEqual(['rice']);
    });

    it('clearIngredients empties the pantry, the results and the error', async () => {
      const store = await loadStore();
      store.addIngredient('rice');
      getRecipesByIngredients.mockRejectedValueOnce(new Error('boom'));
      await store.fetchRecipes();

      store.clearIngredients();

      expect(store.selectedIngredients).toHaveLength(0);
      expect(store.recipes).toHaveLength(0);
      expect(store.error).toBeNull();
    });
  });

  describe('fetchRecipes', () => {
    it('does not call the API when the pantry is empty', async () => {
      const store = await loadStore();
      await store.fetchRecipes();

      expect(getRecipesByIngredients).not.toHaveBeenCalled();
      expect(store.recipes).toHaveLength(0);
      expect(store.error).toBeNull();
    });

    it('stores the recipes the API returns and clears the loading flag', async () => {
      const store = await loadStore();
      store.addIngredient('chicken');
      getRecipesByIngredients.mockResolvedValueOnce([recipe]);

      await store.fetchRecipes();

      expect(getRecipesByIngredients).toHaveBeenCalledWith(['chicken']);
      expect(store.recipes).toHaveLength(1);
      expect(store.isLoading).toBe(false);
      expect(store.error).toBeNull();
    });

    it('reports an honest error and shows no substitute recipes when the API fails', async () => {
      const store = await loadStore();
      store.addIngredient('chicken');
      getRecipesByIngredients.mockRejectedValueOnce(new Error('network down'));

      await store.fetchRecipes();

      expect(store.recipes).toHaveLength(0);
      expect(store.isLoading).toBe(false);
      expect(store.error).toMatch(/unavailable/i);
      expect(store.error).toMatch(/Spoonacular/);
    });

    it('clears a previous error on a successful retry', async () => {
      const store = await loadStore();
      store.addIngredient('chicken');
      getRecipesByIngredients.mockRejectedValueOnce(new Error('down'));
      await store.fetchRecipes();

      getRecipesByIngredients.mockResolvedValueOnce([recipe]);
      await store.fetchRecipes();

      expect(store.error).toBeNull();
      expect(store.recipes).toHaveLength(1);
    });
  });

  describe('bookmarks', () => {
    it('toggles a bookmark and persists it to localStorage', async () => {
      const store = await loadStore();
      store.toggleBookmark(recipe);

      expect(store.isBookmarked(recipe.id)).toBe(true);
      expect(JSON.parse(localStorage.getItem('cozy_recipe_bookmarks') ?? '[]')).toHaveLength(1);

      store.toggleBookmark(recipe);

      expect(store.isBookmarked(recipe.id)).toBe(false);
      expect(JSON.parse(localStorage.getItem('cozy_recipe_bookmarks') ?? '[]')).toHaveLength(0);
    });

    it('rehydrates saved bookmarks on initializeStore', async () => {
      const first = await loadStore();
      first.toggleBookmark(recipe);

      setActivePinia(createPinia());
      const second = await loadStore();
      second.initializeStore();

      expect(second.bookmarkedRecipes).toHaveLength(1);
      expect(second.isBookmarked(recipe.id)).toBe(true);
    });

    it('survives corrupt stored JSON without throwing', async () => {
      localStorage.setItem('cozy_recipe_bookmarks', '{not json');
      const store = await loadStore();

      expect(() => store.initializeStore()).not.toThrow();
      expect(store.bookmarkedRecipes).toHaveLength(0);
    });

    it('keeps the in-memory bookmark when localStorage rejects the write', async () => {
      const store = await loadStore();
      const failing = new MemoryStorage();
      failing.setItem = () => {
        throw new Error('quota exceeded');
      };
      vi.stubGlobal('localStorage', failing);

      expect(() => store.toggleBookmark(recipe)).not.toThrow();
      expect(store.isBookmarked(recipe.id)).toBe(true);
    });
  });
});
