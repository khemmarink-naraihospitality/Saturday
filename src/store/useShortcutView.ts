import { create } from 'zustand';
import { useBoardStore } from './useBoardStore';

/** The four shortcut lists (NHG's sidebar, Saturday's Favorites link): which one the shortcut page shows. */
export type ShortcutId = 'favorites' | 'recent' | 'mine' | 'shared';

interface ShortcutViewState {
    section: ShortcutId;
}

export const useShortcutView = create<ShortcutViewState>()(() => ({ section: 'favorites' }));

/**
 * Open the shortcut page (`activePage` 'favorites', FavoritesPage) on one of
 * the lists: the spaces in it, as cards in the main area, to pick from.
 */
export const openShortcut = (section: ShortcutId) => {
    useShortcutView.setState({ section });
    useBoardStore.getState().navigateTo('favorites');
};
