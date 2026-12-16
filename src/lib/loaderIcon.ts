import { useEffect, useSyncExternalStore } from 'react';
import { supabase } from './supabase';

/**
 * The picture that spins on the loading screen. Admin › System Settings picks it
 * (system_settings.loader_icon; anyone, signed in or not, may read that one row,
 * since the screen shows before sign-in). `auto` follows the calendar.
 */
export type LoaderIconId =
    | 'logo' | 'christmas' | 'newyear' | 'valentine'
    | 'chinese_new_year' | 'songkran' | 'loy_krathong' | 'halloween';

export const LOADER_ICONS: { id: LoaderIconId; label: string; when: string }[] = [
    { id: 'logo', label: 'NHG logo', when: 'The usual mark' },
    { id: 'christmas', label: 'Christmas tree', when: '1 – 26 Dec' },
    { id: 'newyear', label: 'New Year fireworks', when: '27 Dec – 3 Jan' },
    { id: 'valentine', label: 'Valentine heart', when: '10 – 14 Feb' },
    { id: 'chinese_new_year', label: 'Chinese New Year lantern', when: 'Around the new year, by the lunar calendar' },
    { id: 'songkran', label: 'Songkran water', when: '11 – 16 Apr' },
    { id: 'loy_krathong', label: 'Loy Krathong', when: 'Pick it by hand (the date moves each year)' },
    { id: 'halloween', label: 'Halloween pumpkin', when: '25 – 31 Oct' },
];

export type LoaderChoice = LoaderIconId | 'auto';

// Lunar New Year's Day. Auto shows the lantern from 3 days before to 7 days after.
const CHINESE_NEW_YEAR = ['2026-02-17', '2027-02-06', '2028-01-26', '2029-02-13', '2030-02-03', '2031-01-23'];

const dayNumber = (y: number, m: number, d: number) => Math.floor(Date.UTC(y, m - 1, d) / 86400000);

/** What `auto` shows on a given day. */
export const seasonalIcon = (date: Date = new Date()): LoaderIconId => {
    const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
    const md = m * 100 + d;
    const today = dayNumber(y, m, d);
    for (const iso of CHINESE_NEW_YEAR) {
        const [cy, cm, cd] = iso.split('-').map(Number);
        const delta = today - dayNumber(cy, cm, cd);
        if (delta >= -3 && delta <= 7) return 'chinese_new_year';
    }
    if (md >= 1201 && md <= 1226) return 'christmas';
    if (md >= 1227 || md <= 103) return 'newyear';
    if (md >= 210 && md <= 214) return 'valentine';
    if (md >= 411 && md <= 416) return 'songkran';
    if (md >= 1025 && md <= 1031) return 'halloween';
    return 'logo';
};

export const resolveLoaderIcon = (choice: LoaderChoice): LoaderIconId =>
    choice === 'auto' ? seasonalIcon() : choice;

const KEY = 'nhg:loaderIcon';
const isChoice = (v: unknown): v is LoaderChoice =>
    v === 'auto' || LOADER_ICONS.some(i => i.id === v);

let choice: LoaderChoice = (() => {
    try {
        const saved = localStorage.getItem(KEY);
        return isChoice(saved) ? saved : 'logo';
    } catch { return 'logo'; }
})();
let fetched = false;
const listeners = new Set<() => void>();

/** Sets the choice in this browser (and remembers it for the next load). */
export const setLoaderChoice = (next: LoaderChoice) => {
    choice = next;
    try { localStorage.setItem(KEY, next); } catch { /* private mode */ }
    listeners.forEach(l => l());
};

/** Reads the admin's choice once per page load; until it answers, the last one this browser saw is used. */
const refresh = () => {
    if (fetched) return;
    fetched = true;
    supabase.from('system_settings').select('value').eq('key', 'loader_icon').maybeSingle()
        .then(({ data }) => {
            const v = typeof data?.value === 'string' ? data.value : null;
            if (isChoice(v)) setLoaderChoice(v);
        }, () => { fetched = false; });
};

const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };

export const useLoaderChoice = (): LoaderChoice => {
    useEffect(refresh, []);
    return useSyncExternalStore(subscribe, () => choice, () => 'logo' as LoaderChoice);
};
