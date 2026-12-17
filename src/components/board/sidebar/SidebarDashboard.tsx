import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Star, Clock3, UserRound, Users, ChevronRight, Search, type LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';
import { useBoardStore } from '../../../store/useBoardStore';
import { useUserStore } from '../../../store/useUserStore';
import { useTerms, type Terms } from '../../../lib/terms';
import type { Board } from '../../../types';
import { BoardIcon } from './SidebarIcons';

export type SectionId = 'favorites' | 'recent' | 'mine' | 'shared';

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

// A flyout with more spaces than this gets a search box.
const SEARCH_FROM = 8;

/**
 * One shortcut's flyout: a card beside the sidebar listing its spaces, each
 * with the Space Folder it is in, to pick from (user request 17-Dec-2026: these
 * four are shortcuts, not folders that unfold in place). It is portalled to the
 * body, since the sidebar clips and frosts what is drawn inside it.
 */
const Flyout = ({ section, anchor, boards, onClose }: {
    section: typeof SECTIONS[number];
    anchor: HTMLElement;
    boards: Board[];
    onClose: () => void;
}) => {
    const workspaces = useBoardStore(state => state.workspaces);
    const activeBoardId = useBoardStore(state => state.activeBoardId);
    const activePage = useBoardStore(state => state.activePage);
    const setActiveBoard = useBoardStore(state => state.setActiveBoard);
    const t = useTerms();
    const ref = useRef<HTMLDivElement>(null);
    const [query, setQuery] = useState('');
    const [pos, setPos] = useState<{ left: number; top: number; maxHeight: number } | null>(null);

    // Beside the sidebar's right edge, level with the shortcut that opened it,
    // moved up when there is no room below.
    useLayoutEffect(() => {
        const place = () => {
            const row = anchor.getBoundingClientRect();
            const edge = anchor.closest('.sidebar')?.getBoundingClientRect().right ?? row.right;
            const room = window.innerHeight - 24;
            const height = ref.current?.offsetHeight ?? 0;
            const top = Math.max(12, Math.min(row.top - 8, window.innerHeight - 12 - height));
            setPos({ left: edge + 10, top, maxHeight: room });
        };
        place();
        window.addEventListener('resize', place);
        return () => window.removeEventListener('resize', place);
    }, [anchor, boards.length, query]);

    useEffect(() => {
        const onDown = (e: PointerEvent) => {
            const target = e.target as Node;
            // The shortcut's own button toggles it, so it must not close and reopen
            if (ref.current?.contains(target) || anchor.contains(target)) return;
            onClose();
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') { onClose(); anchor.focus(); }
        };
        document.addEventListener('pointerdown', onDown, true);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('pointerdown', onDown, true);
            document.removeEventListener('keydown', onKey);
        };
    }, [anchor, onClose]);

    const folderOf = (b: Board) => workspaces.find(w => w.id === b.workspaceId)?.title;
    const needle = query.trim().toLowerCase();
    const shown = needle
        ? boards.filter(b => b.title.toLowerCase().includes(needle) || (folderOf(b) ?? '').toLowerCase().includes(needle))
        : boards;

    return createPortal(
        <div
            ref={ref}
            className="glass-pop nhg-flyout"
            role="dialog"
            aria-label={section.label(t)}
            style={{ left: pos?.left ?? 0, top: pos?.top ?? 0, maxHeight: pos?.maxHeight, visibility: pos ? 'visible' : 'hidden' }}
        >
            <div className="nhg-flyout__head">
                <section.Icon size={16} className="nhg-flyout__icon" />
                <span className="nhg-flyout__title">{section.label(t)}</span>
                <span className="nhg-flyout__count">{boards.length}</span>
            </div>
            {boards.length > SEARCH_FROM && (
                <label className="nhg-flyout__search">
                    <Search size={14} />
                    <input
                        autoFocus
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        placeholder={`Search ${t.boards}…`}
                    />
                </label>
            )}
            <div className="nhg-flyout__list">
                {boards.length === 0 ? (
                    <div className="nhg-flyout__empty">{section.empty(t)}</div>
                ) : shown.length === 0 ? (
                    <div className="nhg-flyout__empty">{`No ${t.board} matches “${query.trim()}”.`}</div>
                ) : shown.map(board => (
                    <button
                        type="button"
                        key={board.id}
                        className={clsx('nhg-flyout__item', { 'is-active': activePage === 'board' && activeBoardId === board.id })}
                        onClick={() => { setActiveBoard(board.id); onClose(); }}
                    >
                        <BoardIcon size={16} className="nhg-flyout__item-icon" />
                        <span className="nhg-flyout__item-text">
                            <span className="nhg-flyout__item-title">{board.title}</span>
                            {folderOf(board) && <span className="nhg-flyout__item-sub">{folderOf(board)}</span>}
                        </span>
                    </button>
                ))}
            </div>
        </div>,
        document.body,
    );
};

/**
 * NHG's four shortcuts at the top of the sidebar. They are not folders: one
 * opens a card at the sidebar's right (`Flyout`) with the spaces to choose
 * from, and only one is open at a time. They have no heading of their own.
 */
export const SidebarDashboard = () => {
    const t = useTerms();
    const lists = useSidebarBoardLists();
    const [openId, setOpenId] = useState<SectionId | null>(null);
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);

    const open = SECTIONS.find(s => s.id === openId) ?? null;

    return (
        // No "Dashboard" heading over the lists (user request 17-Nov-2026)
        <nav className="nhg-dash" aria-label={`Your ${t.boards}`}>
            {SECTIONS.map(section => {
                const { id, Icon, label } = section;
                const list = lists[id];
                const isOpen = openId === id;
                return (
                    <button
                        key={id}
                        type="button"
                        className={clsx('nhg-dash__head', { 'is-open': isOpen })}
                        onClick={e => {
                            setAnchor(e.currentTarget);
                            setOpenId(isOpen ? null : id);
                        }}
                        aria-haspopup="dialog"
                        aria-expanded={isOpen}
                    >
                        <Icon size={16} className="nhg-dash__icon" />
                        <span className="nhg-dash__title">{label(t)}</span>
                        {list.length > 0 && <span className="nhg-dash__count">{list.length}</span>}
                        <ChevronRight size={14} className="nhg-dash__chevron" />
                    </button>
                );
            })}
            {open && anchor && (
                <Flyout section={open} anchor={anchor} boards={lists[open.id]} onClose={() => setOpenId(null)} />
            )}
        </nav>
    );
};
