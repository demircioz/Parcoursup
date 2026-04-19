import { apiService } from './api.js?v=22';
import { store } from './store.js?v=22';

// Expose as globals for Riot runtime-compiled components (can't use import statements)
window.store = store;
window.apiService = apiService;

riot.compile().then(() => {
    console.log('Composants compilés. Montage de l\'application...');
    riot.mount('app');
}).catch(error => {
    console.error('Erreur lors de la compilation Riot:', error);
});
