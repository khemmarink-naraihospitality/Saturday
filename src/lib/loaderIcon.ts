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

export const LOADER_ICONS: { id: LoaderIconId; label: string }[] = [
    { id: 'logo', label: 'NHG logo' },
    { id: 'christmas', label: 'Christmas tree' },
    { id: 'newyear', label: 'New Year fireworks' },
    { id: 'valentine', label: 'Valentine heart' },
    { id: 'chinese_new_year', label: 'Chinese New Year lantern' },
    { id: 'songkran', label: 'Songkran water' },
    { id: 'loy_krathong', label: 'Loy Krathong' },
    { id: 'halloween', label: 'Halloween pumpkin' },
];

/** A yearly range as month-day ("12-01"). A range may run over the new year ("12-27" to "01-03"). */
export type DayRange = { from: string; to: string };

/**
 * When `auto` shows each festival (Admin › System Settings; system_settings.loader_icon_schedule).
 * A festival with no range is never shown by `auto`. Lunar New Year moves with the
 * lunar calendar, so it is "days before / after" the day itself (CHINESE_NEW_YEAR below).
 */
export type LoaderSchedule = {
    christmas?: DayRange | null;
    newyear?: DayRange | null;
    valentine?: DayRange | null;
    songkran?: DayRange | null;
    halloween?: DayRange | null;
    loy_krathong?: DayRange | null;
    chinese_new_year?: { before: number; after: number } | null;
};

export const DEFAULT_SCHEDULE: LoaderSchedule = {
    christmas: { from: '12-01', to: '12-26' },
    newyear: { from: '12-27', to: '01-03' },
    valentine: { from: '02-10', to: '02-14' },
    songkran: { from: '04-11', to: '04-16' },
    halloween: { from: '10-25', to: '10-31' },
    loy_krathong: null, // its date moves every year: set it when it is near
    chinese_new_year: { before: 3, after: 7 },
};

const MD = /^(\d{2})-(\d{2})$/;
const validMD = (v: unknown): v is string => {
    if (typeof v !== 'string') return false;
    const m = MD.exec(v);
    if (!m) return false;
    const month = Number(m[1]), day = Number(m[2]);
    const max = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
    return month >= 1 && month <= 12 && day >= 1 && day <= max;
};
const asMD = (v: string) => Number(v.slice(0, 2)) * 100 + Number(v.slice(3));

/** Whatever was stored, made safe: a bad entry falls back to the default for that festival. */
export const normalizeSchedule = (raw: unknown): LoaderSchedule => {
    const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>;
    const out: LoaderSchedule = {};
    for (const id of ['christmas', 'newyear', 'valentine', 'songkran', 'halloween', 'loy_krathong'] as const) {
        const v = input[id];
        if (v === null) out[id] = null;
        else if (v && validMD(v.from) && validMD(v.to)) out[id] = { from: v.from, to: v.to };
        else out[id] = DEFAULT_SCHEDULE[id];
    }
    const c = input.chinese_new_year;
    const n = (x: unknown, d: number) => (Number.isFinite(Number(x)) ? Math.min(30, Math.max(0, Math.round(Number(x)))) : d);
    out.chinese_new_year = c === null ? null : c && typeof c === 'object' ? { before: n(c.before, 3), after: n(c.after, 7) } : DEFAULT_SCHEDULE.chinese_new_year;
    return out;
};



export type LoaderChoice = LoaderIconId | 'auto';

// Lunar New Year's Day.
const CHINESE_NEW_YEAR = ['2026-02-17', '2027-02-06', '2028-01-26', '2029-02-13', '2030-02-03', '2031-01-23'];

const dayNumber = (y: number, m: number, d: number) => Math.floor(Date.UTC(y, m - 1, d) / 86400000);

const inRange = (md: number, r?: DayRange | null) => {
    if (!r) return false;
    const from = asMD(r.from), to = asMD(r.to);
    return from <= to ? md >= from && md <= to : md >= from || md <= to;
};

/** What `auto` shows on a given day. */
export const seasonalIcon = (date: Date = new Date(), schedule: LoaderSchedule = state.schedule): LoaderIconId => {
    const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
    const md = m * 100 + d;
    const today = dayNumber(y, m, d);
    const cny = schedule.chinese_new_year;
    if (cny) {
        for (const iso of CHINESE_NEW_YEAR) {
            const [cy, cm, cd] = iso.split('-').map(Number);
            const delta = today - dayNumber(cy, cm, cd);
            if (delta >= -cny.before && delta <= cny.after) return 'chinese_new_year';
        }
    }
    for (const id of ['loy_krathong', 'christmas', 'newyear', 'valentine', 'songkran', 'halloween'] as const) {
        if (inRange(md, schedule[id])) return id;
    }
    return 'logo';
};

export const resolveLoaderIcon = (choice: LoaderChoice): LoaderIconId =>
    choice === 'auto' ? seasonalIcon() : choice;

const KEY = 'nhg:loaderIcon';
const SCHEDULE_KEY = 'nhg:loaderSchedule';
const isChoice = (v: unknown): v is LoaderChoice =>
    v === 'auto' || LOADER_ICONS.some(i => i.id === v);

const readLocal = (): State => {
    let c: LoaderChoice = 'logo';
    let sch = normalizeSchedule(null);
    try {
        const saved = localStorage.getItem(KEY);
        if (isChoice(saved)) c = saved;
        const raw = localStorage.getItem(SCHEDULE_KEY);
        if (raw) sch = normalizeSchedule(JSON.parse(raw));
    } catch { /* private mode or bad JSON: defaults */ }
    return { choice: c, schedule: sch };
};

type State = { choice: LoaderChoice; schedule: LoaderSchedule };
let state: State = readLocal();
let fetched = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());

/** Sets the choice in this browser (and remembers it for the next load). */
export const setLoaderChoice = (next: LoaderChoice) => {
    state = { ...state, choice: next };
    try { localStorage.setItem(KEY, next); } catch { /* private mode */ }
    emit();
};

export const setLoaderSchedule = (next: LoaderSchedule) => {
    state = { ...state, schedule: normalizeSchedule(next) };
    try { localStorage.setItem(SCHEDULE_KEY, JSON.stringify(state.schedule)); } catch { /* private mode */ }
    emit();
};

/** Reads the admin's choice and dates once per page load; until it answers, the last ones this browser saw are used. */
const refresh = () => {
    if (fetched) return;
    fetched = true;
    supabase.from('system_settings').select('key,value').in('key', ['loader_icon', 'loader_icon_schedule'])
        .then(({ data }) => {
            const icon = data?.find(r => r.key === 'loader_icon')?.value;
            if (isChoice(icon)) setLoaderChoice(icon);
            const sch = data?.find(r => r.key === 'loader_icon_schedule')?.value;
            if (sch && typeof sch === 'object') setLoaderSchedule(sch as LoaderSchedule);
        }, () => { fetched = false; });
};

const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
const serverState: State = { choice: 'logo', schedule: normalizeSchedule(null) };

export const useLoaderState = (): State => {
    useEffect(refresh, []);
    return useSyncExternalStore(subscribe, () => state, () => serverState);
};

export const useLoaderChoice = (): LoaderChoice => useLoaderState().choice;

/** The picture to draw now: the choice, or what the calendar says. */
export const useLoaderIconNow = (): LoaderIconId => {
    const { choice, schedule } = useLoaderState();
    return choice === 'auto' ? seasonalIcon(new Date(), schedule) : choice;
};
