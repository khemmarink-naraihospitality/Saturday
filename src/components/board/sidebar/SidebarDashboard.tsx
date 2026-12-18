import { useMemo } from 'react';
import { Star, Clock3, UserRound, Users, ChevronRight, type LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';
import { useBoardStore } from '../../../store/useBoardStore';
import { openShortcut, useShortcutView, type ShortcutId } from '../../../store/useShortcutView';
import { useUserStore } from '../../../store/useUserStore';
import { useTerms, type Terms } from '../../../lib/terms';
import type { Board } from '../../../types';

export type SectionId = ShortcutId;

export const SECTIONS: { id: SectionId; Icon: LucideIcon; label: (t: Terms) => string; empty: (t: Terms) => string }[] = [
    { id: 'favorites', Icon: Star, label: () => 'Favorites', empty: t => `Star a ${t.board} to keep it here.` },
    { id: 'recent', Icon: Clock3, label: () => 'Recently visited', empty: t => `${t.Boards} you open show up here.` },
    { id: 'mine', Icon: UserRound, label: t => `My ${t.boards}`, empty: t => `${t.Boards} you own show up here.` },
    { id: 'shared', Icon: Users, label: () => 'Shared with me', empty: t => `${t.Boards} others share with you show up here.` },
];

// Longer lists show this many until "Show all".
export const SHOWN = 5;
const RECENT_MAX = 10;

/**
 * The boards someone starred, opened lately, owns, and has been given by
 * others. Mine and shared split every board they can reach: theirs when they
 * own it or the workspace it is in, shared otherwise. NHG's lists under Home and
 * Saturday's lists under Favorites (SidebarBoardLists) both read this.
 */
export const useSidebarBoardLists = (): Record<SectionId, Board[]> => {
    const boards = useBoardStore(state => state.boards);
    const workspaces = useBoardStore(state => state.workspaces);
    const userBoardRoles = useBoardStore(state => state.userBoardRoles);
    const userWorkspaceRoles = useBoardStore(state => state.userWorkspaceRoles);
    const sharedBoardIds = useBoardStore(state => state.sharedBoardIds);
    const userId = useUserStore(state => state.currentUser?.id);
    return useMemo(() => {
        const live = boards.filter(b => !b.is_archived);
        const workspaceOwner = new Map(workspaces.map(w => [w.id, w.owner_id]));
        const isMine = (b: Board) =>
            userBoardRoles[b.id] === 'owner' || (!!b.workspaceId && workspaceOwner.get(b.workspaceId) === userId);
        const reachable = (b: Board) =>
            sharedBoardIds.includes(b.id) || (!!b.workspaceId && userWorkspaceRoles[b.workspaceId] !== undefined);
        const viewedAt = (b: Board) => new Date(b.lastViewedAt!).getTime();
        return {
            favorites: live.filter(b => b.isFavorite),
            recent: live.filter(b => b.lastViewedAt).sort((a, b) => viewedAt(b) - viewedAt(a)).slice(0, RECENT_MAX),
            mine: live.filter(isMine),
            shared: live.filter(b => !isMine(b) && reachable(b)),
        } satisfies Record<SectionId, Board[]>;
    }, [boards, workspaces, userBoardRoles, userWorkspaceRoles, sharedBoardIds, userId]);
};

/**
 * NHG's four shortcuts at the top of the sidebar. They are not folders: one
 * opens a page in the main area with that list's spaces as cards to choose
 * from (`FavoritesPage`, user request 17-Dec-2026). They have no heading of
 * their own.
 */
export const SidebarDashboard = () => {
    const t = useTerms();
    const lists = useSidebarBoardLists();
    const activePage = useBoardStore(state => state.activePage);
    const section = useShortcutView(state => state.section);

    return (
        // No "Dashboard" heading over the lists (user request 17-Nov-2026)
        <nav className="nhg-dash" aria-label={`Your ${t.boards}`}>
            {SECTIONS.map(({ id, Icon, label }) => {
                const list = lists[id];
                const isOpen = activePage === 'favorites' && section === id;
                return (
                    <button
                        key={id}
                        type="button"
                        className={clsx('nhg-dash__head', { 'is-open': isOpen })}
                        onClick={() => openShortcut(id)}
                        aria-current={isOpen ? 'page' : undefined}
                    >
                        <Icon size={16} className="nhg-dash__icon" />
                        <span className="nhg-dash__title">{label(t)}</span>
                        {list.length > 0 && <span className="nhg-dash__count">{list.length}</span>}
                        <ChevronRight size={14} className="nhg-dash__chevron" />
                    </button>
                );
            })}
        </nav>
    );
};
