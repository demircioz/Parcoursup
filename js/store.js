/**
 * store.js — État global partagé entre les composants
 * Gère la liste des formations sélectionnées pour le comparateur.
 * Utilise localStorage pour la persistance locale.
 */

const STORAGE_KEY = 'ps-explorer-comparator';

function loadFromStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

function saveToStorage(formations) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(formations));
    } catch (e) {
        console.warn('localStorage indisponible :', e);
    }
}

// Liste des listeners abonnés aux changements
const listeners = new Set();

export const store = {
    /** Formations sélectionnées pour la comparaison */
    comparator: loadFromStorage(),

    /** S'abonner aux changements du store */
    subscribe(fn) {
        listeners.add(fn);
        return () => listeners.delete(fn); // retourne une fonction de désabonnement
    },

    /** Notifier tous les abonnés */
    _notify() {
        listeners.forEach(fn => fn(this.comparator));
    },

    /** Ajouter une formation au comparateur */
    addToComparator(formation) {
        if (this.comparator.find(f => f.id === formation.id)) return false;
        this.comparator = [...this.comparator, formation];
        saveToStorage(this.comparator);
        this._notify();
        return true;
    },

    /** Retirer une formation du comparateur */
    removeFromComparator(formationId) {
        this.comparator = this.comparator.filter(f => f.id !== formationId);
        saveToStorage(this.comparator);
        this._notify();
    },

    /** Vider tout le comparateur */
    clearComparator() {
        this.comparator = [];
        saveToStorage([]);
        this._notify();
    },

    /** Vérifier si une formation est dans le comparateur */
    isInComparator(formationId) {
        return this.comparator.some(f => f.id === formationId);
    }
};