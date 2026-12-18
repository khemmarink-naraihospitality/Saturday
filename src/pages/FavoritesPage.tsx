import { useMemo, useState } from 'react';
import { Search, Star } from 'lucide-react';
import { useBoardStore } from '../store/useBoardStore';
import { useShortcutView } from '../store/useShortcutView';
import { BoardCard } from '../components/home/HomeCards';
import { SECTIONS, useSidebarBoardLists } from '../components/board/sidebar/SidebarDashboard';
import { useTerms } from '../lib/terms';

// A list with more spaces than this gets a search box.
const SEARCH_FROM = 8;

/**
 * The shortcut page: the sidebar's Favorites / Recently visited / My spaces /
 * Shared with me (and Saturday's Favorites link) open it, on that list, with
 * its spaces as cards to choose from (user request 17-Dec-2026). Which list is
 * `useShortcutView`; the lists themselves are the sidebar's (`useSidebarBoardLists`).
 */
export const FavoritesPage = () => {
    const workspaces = useBoardStore(state => state.workspaces);
    const setActiveBoard = useBoardStore(state => state.setActiveBoard);
    const toggleFavorite = useBoardStore(state => state.toggleFavorite);
    const sectionId = useShortcutView(state => state.section);
    const lists = useSidebarBoardLists();
    const t = useTerms();
    const [query, setQuery] = useState('');

    const section = SECTIONS.find(s => s.id === sectionId) ?? SECTIONS[0];
    const boards = lists[section.id];
    const folderTitle = (workspaceId?: string) => workspaces.find(w => w.id === workspaceId)?.title ?? '';

    const needle = query.trim().toLowerCase();
    const shown = useMemo(
        () => needle
            ? boards.filter(b => b.title.toLowerCase().includes(needle) || folderTitle(b.workspaceId).toLowerCase().includes(needle))
            : boards,
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [boards, needle, workspaces],
    );

    const subtitle: Record<typeof section.id, string> = {
        favorites: `Access your most important ${t.boards} quickly.`,
        recent: `The ${t.boards} you opened lately, newest first.`,
        mine: `${t.Boards} you own, or that sit in a ${t.Workspace} you own.`,
        shared: `${t.Boards} others have shared with you.`,
    };

    return (
        // Keyed by list, so the search starts empty on each one
        <div key={section.id} style={{ padding: '40px', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
            <header style={{ marginBottom: '32px' }}>
                <h1 style={{
                    fontSize: '32px',
                    fontWeight: 600,
                    color: 'hsl(var(--color-text-primary))',
                    marginBottom: '8px'
                }}>
                    {section.label(t)}
                </h1>
                <p style={{ color: 'hsl(var(--color-text-secondary))', fontSize: '16px' }}>
                    {subtitle[section.id]}
                </p>
            </header>

            <section style={{ marginBottom: '40px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
                    {section.id === 'favorites'
                        ? <Star size={20} color="#ffcb00" fill="#ffcb00" />
                        : <section.Icon size={20} color="hsl(var(--color-text-secondary))" />}
                    <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'hsl(var(--color-text-primary))', margin: 0, flex: 1 }}>
                        {`${boards.length} ${boards.length === 1 ? t.board : t.boards}`}
                    </h2>
                    {boards.length > SEARCH_FROM && (
                        <label style={{
                            display: 'flex', alignItems: 'center', gap: '8px', width: '260px', maxWidth: '100%',
                            padding: '7px 12px', borderRadius: '10px',
                            border: '1px solid hsl(var(--color-border))',
                            color: 'hsl(var(--color-text-tertiary))',
                        }}>
                            <Search size={14} />
                            <input
                                value={query}
                                onChange={e => setQuery(e.target.value)}
                                placeholder={`Search ${t.boards}…`}
                                style={{
                                    flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent',
                                    color: 'hsl(var(--color-text-primary))', font: 'inherit', fontSize: '13px',
                                }}
                            />
                        </label>
                    )}
                </div>

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                    gap: '24px',
                    marginBottom: '20px'
                }}>
                    {shown.length > 0 ? (
                        shown.map(board => (
                            <BoardCard
                                key={board.id}
                                board={board}
                                workspace={workspaces.find(w => w.id === board.workspaceId)}
                                onOpen={() => setActiveBoard(board.id)}
                                onToggleFavorite={toggleFavorite}
                            />
                        ))
                    ) : (
                        <div style={{
                            gridColumn: '1 / -1',
                            padding: '60px 40px',
                            textAlign: 'center',
                            backgroundColor: 'hsl(var(--color-bg-surface))',
                            borderRadius: '12px',
                            border: '1px dashed hsl(var(--color-border))',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '16px'
                        }}>
                            <section.Icon size={48} color="hsl(var(--color-text-tertiary))" style={{ opacity: 0.5 }} />
                            <p style={{ color: 'hsl(var(--color-text-secondary))', margin: 0 }}>
                                {boards.length === 0 ? section.empty(t) : `No ${t.board} matches “${query.trim()}”.`}
                            </p>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
};
