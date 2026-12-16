import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_PALETTE, type PaletteId } from '../lib/palettes';

type Theme = 'light' | 'dark';

interface ThemeState {
    theme: Theme;
    /** The colour palette (src/lib/palettes.ts), independent of light/dark. */
    palette: PaletteId;
    toggleTheme: () => void;
    setTheme: (theme: Theme) => void;
    setPalette: (palette: PaletteId) => void;
}

const applyTheme = (theme: Theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'dark') {
        document.documentElement.classList.add('dark');
    } else {
        document.documentElement.classList.remove('dark');
    }
};

// The page's own title (index.html), for switching back from NHG's.
const BASE_TITLE = document.title;

// Saturday is the stylesheet's own :root, so it needs no attribute at all —
// the page looks exactly as it did before palettes existed. NHG also names
// the product NHG WorkSpace (src/lib/brand.ts), the tab's title included.
const applyPalette = (palette: PaletteId) => {
    if (palette === 'saturday') document.documentElement.removeAttribute('data-palette');
    else document.documentElement.setAttribute('data-palette', palette);
    document.title = palette === 'narai' ? 'NHG WorkSpace' : BASE_TITLE;
};

export const useThemeStore = create<ThemeState>()(
    persist(
        (set) => ({
            theme: 'light',
            palette: DEFAULT_PALETTE,
            toggleTheme: () => set((state) => {
                const newTheme = state.theme === 'light' ? 'dark' : 'light';
                applyTheme(newTheme);
                return { theme: newTheme };
            }),
            setTheme: (theme) => {
                applyTheme(theme);
                set({ theme });
            },
            setPalette: (palette) => {
                applyPalette(palette);
                set({ palette });
            },
        }),
        {
            name: 'theme-storage',
            // Version 1 (16-Dec-2026): NHG became everyone's palette and every account was switched
            // to it. A browser still holding the old copy (version 0, mostly 'saturday') starts over
            // on NHG, so it already matches the account before the profile loads; light/dark is kept.
            version: 1,
            migrate: (persisted, version) => {
                const state = (persisted ?? {}) as ThemeState;
                return version < 1 ? { ...state, palette: DEFAULT_PALETTE } : state;
            },
            onRehydrateStorage: () => (state) => {
                if (state) {
                    applyTheme(state.theme);
                    applyPalette(state.palette || DEFAULT_PALETTE);
                }
            }
        }
    )
);
