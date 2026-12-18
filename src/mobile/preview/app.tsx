/**
 * Whole-app preview: /app-preview.html in `npm run dev`.
 *
 * Unlike mobile-preview.html (which mounts MobileApp alone), this mounts the real
 * <App/> — AuthProvider, MainApp with its URL sync, deep links and popstate
 * handling — over the same sample data with the network stubbed. Two uses:
 *   - ?layout=mobile (default): click through the phone layout as a user would,
 *     back gesture and URLs included;
 *   - ?layout=desktop: the desktop layout over the same data, for checking that
 *     the desktop renders exactly as before.
 * Deep links work as in production: ?boardId=b-tech&itemId=i-ragnar.
 * Development only; not part of the build.
 */
import React from 'react';
import ReactDOM from 'react-dom/client';
import '../../styles/index.css';
import { supabase } from '../../lib/supabase';
import { useBoardStore } from '../../store/useBoardStore';
import { useUserStore } from '../../store/useUserStore';
import { useThemeStore } from '../../store/useThemeStore';
import App from '../../App';
import * as fx from './fixtures';
import { requestAdminTab } from '../../lib/adminTab';

const params = new URLSearchParams(window.location.search);

try {
    localStorage.setItem('saturday:layout', params.get('layout') === 'desktop' ? 'desktop' : 'mobile');
} catch { /* the layout just follows the window size */ }

// ── Network: every query resolves to an empty, successful result ───────────

const emptyResult = { data: null, error: null, count: 0, status: 200, statusText: 'OK' };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const chain: any = new Proxy(function () { /* callable */ }, {
    get(_target, prop) {
        if (prop === 'then') {
            return (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(emptyResult).then(resolve, reject);
        }
        return () => chain;
    },
    apply: () => chain,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const chainOf = (result: unknown): any => new Proxy(function () { /* callable */ }, {
    get(_target, prop) {
        if (prop === 'then') {
            return (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(result).then(resolve, reject);
        }
        return () => chainOf(result);
    },
});

const gemini = fx.geminiPreview(params.get('gemini'));

const fakeUser = { id: fx.ME.id, email: fx.ME.email, user_metadata: { full_name: fx.ME.name }, app_metadata: { provider: new URLSearchParams(window.location.search).get('provider') || 'google' } };
const fakeSession = { user: fakeUser, access_token: 'preview', refresh_token: 'preview', expires_in: 3600, token_type: 'bearer' };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const client = supabase as any;
// Admin › API Keys: the folders and boards to pick from, and two keys.
const adminTables: Record<string, unknown[]> = {
    workspaces: fx.workspaces.map(w => ({ id: w.id, title: w.title, parent_id: w.parentId ?? null, is_archived: false })),
    boards: fx.boards.map(b => ({ id: b.id, title: b.title, workspace_id: b.workspaceId, is_private: !!b.is_private, is_archived: false })),
    api_keys: fx.apiKeyPreviewRows,
    // The workspace dashboard reads whole tables for its boards (snake_case rows).
    columns: fx.boards.filter(b => b.isDataLoaded).flatMap(b => b.columns.map(c => ({ ...c, board_id: b.id, scope: 'item', is_archived: false }))),
    groups: fx.boards.filter(b => b.isDataLoaded).flatMap(b => b.groups.map(g => ({ id: g.id, title: g.title, color: g.color, order: g.order, board_id: b.id, is_archived: false }))),
    items: fx.boards.filter(b => b.isDataLoaded).flatMap(b => b.items.map(i => ({ id: i.id, title: i.title, board_id: b.id, group_id: i.groupId, values: i.values, is_hidden: false, parent_id: i.parentId ?? null, order: i.order }))),
};
// ?page=admin: the signed-in profile reads as a super admin, as the console asks.
const adminProfile = params.get('page') === 'admin'
    ? { id: fx.ME.id, full_name: fx.ME.name, email: fx.ME.email, system_role: 'super_admin', is_approved: true, is_active: true }
    : null;
client.from = (table: string) => {
    const answer = gemini.table(table);
    if (answer) return chainOf({ ...emptyResult, ...answer });
    if (table === 'profiles' && adminProfile) return chainOf({ ...emptyResult, data: adminProfile });
    return adminTables[table] ? chainOf({ ...emptyResult, data: adminTables[table] }) : chain;
};
client.rpc = (name: string) => name === 'reveal_api_key' || name === 'rotate_api_key' ? chainOf({ ...emptyResult, data: 'nhg_PreviewOnlyKey0000000000000000000000000' })
    : name === 'trash_list' ? chainOf({ ...emptyResult, data: fx.trashPreviewRows })
    : name === 'trash_counts' ? chainOf({ ...emptyResult, data: fx.trashPreviewCounts })
        : chain;
client.channel = () => chain;
client.removeChannel = async () => 'ok';
Object.defineProperty(client, 'functions', { configurable: true, value: { invoke: async (name: string) => (await gemini.invoke(name)) ?? { data: null, error: null } } });
Object.defineProperty(client, 'storage', { configurable: true, value: { from: () => chain } });
client.auth.getSession = async () => ({ data: { session: fakeSession }, error: null });
client.auth.getUser = async () => ({ data: { user: fakeUser }, error: null });
client.auth.onAuthStateChange = () => ({ data: { subscription: { unsubscribe() { /* noop */ } } } });
client.auth.signOut = async () => ({ error: null });

// ── Stores ──────────────────────────────────────────────────────────────────

if (params.get('tab')) requestAdminTab(params.get('tab')!);
useThemeStore.getState().setTheme(params.get('theme') === 'dark' ? 'dark' : 'light');
useThemeStore.getState().setPalette(params.get('palette') === 'narai' ? 'narai' : 'saturday');

useUserStore.setState({
    currentUser: { id: fx.ME.id, name: fx.ME.name, email: fx.ME.email, avatar: '', role: 'owner', system_role: 'super_admin', is_approved: true, is_active: true },
});

useBoardStore.setState({
    workspaces: fx.workspaces,
    boards: fx.boards,
    notifications: fx.notifications,
    // ?page=dashboard opens the Space Folder's dashboard (Business Tech Dashboard).
    activeWorkspaceId: params.get('page') === 'dashboard' ? 'ws-btd' : 'ws-bt',
    // ?page=admin opens the Admin Console (with ?tab=, e.g. api_keys).
    activePage: params.get('page') === 'admin' ? 'admin' : params.get('page') === 'dashboard' ? 'dashboard' : 'home',
    isLoading: false,
    isInitializing: false,
    userWorkspaceRoles: { 'ws-bt': 'owner', 'ws-btd': 'owner', 'ws-main': 'owner', 'ws-mkt': 'member', 'ws-fin': 'owner', 'ws-ops': 'member' },
    sharedBoardIds: ['b-tech'],
    activeBoardMembers: fx.boardMembers,
    // The data is already in the store; these would otherwise go to the network.
    loadUserData: async () => { /* preview */ },
    loadBoardData: async () => { /* preview */ },
    loadItemUpdates: async () => true,
    loadNotifications: async () => { /* preview */ },
    subscribeToRealtime: () => { /* preview */ },
    unsubscribeFromRealtime: () => { /* preview */ },
    getBoardMembers: async () => fx.boardMembers,
    getWorkspaceMembers: async (workspaceId: string) => (fx.workspaceMembers[workspaceId] as never[]) || [],
});

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);
