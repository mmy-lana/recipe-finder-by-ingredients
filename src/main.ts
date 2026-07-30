import { createApp } from 'vue';
import { createPinia } from 'pinia';
import router from './router';
import './style.css';
import App from './App.vue';
import { useRecipeStore } from './stores/useRecipeStore';

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);
app.use(router);

const recipeStore = useRecipeStore(pinia);
recipeStore.initializeStore();

app.mount('#app');