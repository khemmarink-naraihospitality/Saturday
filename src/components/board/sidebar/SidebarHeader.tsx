import { useState, useRef, useEffect } from 'react';
import { Plus, Search, MoreHorizontal, Archive, Home, Star, Menu } from 'lucide-react';
import { SidebarBoardLists } from './SidebarBoardLists';
import { useBoardStore } from '../../../store/useBoardStore';
import { ArchiveTrashModal } from '../../workspace/ArchiveTrashModal';
import { NHG_LOGO, productName, useNewUi } from '../../../lib/brand';
import { useTerms } from '../../../lib/terms';

interface SidebarHeaderProps {
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    onToggleCollapse: () => void;
}

export const SidebarHeader = ({ searchQuery, setSearchQuery, onToggleCollapse }: SidebarHeaderProps) => {
    const navigateTo = useBoardStore(state => state.navigateTo);
    const activePage = useBoardStore(state => state.activePage);
    // NHG moves Favorites into the sidebar's Dashboard area and the workspaces'
    // title and search down beside their tree (Sidebar.tsx), so its header is
    // just the name and Home.
    const newUi = useNewUi();

    return (
        <div className="sidebar-header" style={{ padding: '12px 16px 0 16px', marginBottom: '0px', width: '100%', flexDirection: 'column', alignItems: 'flex-start' }}>
            {/* Hamburger and logo share one row — the hamburger is a persistent
                toggle (matching Mews: one clearly-discoverable control instead
                of the old collapse button that only appeared on hovering the
                resize handle), placed right beside the logo rather than on its
                own line above it. */}
            <div
                style={{
                    marginBottom: '4px',
                    marginTop: '2px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    userSelect: 'none'
                }}
            >
                <button
                    className="rail-icon-btn"
                    onClick={onToggleCollapse}
                    title="Collapse sidebar"
                    style={{ marginLeft: '-8px', flexShrink: 0 }}
                >
                    <Menu size={20} />
                </button>

                <div
                    onClick={() => navigateTo('home')}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        cursor: 'pointer',
                        overflow: 'hidden'
                    }}
                >
                    {/* The Narai "N" (NHG_LOGO) in Galangal on a Narai Green tile. NHG draws it
                        straight on its green sidebar; Saturday's light sidebar needs the tile. */}
                    {newUi ? (
                        <img
                            className="nhg-logo"
                            src={NHG_LOGO}
                            alt="NHG"
                            style={{ width: '28px', height: '28px', objectFit: 'contain', flexShrink: 0 }}
                        />
                    ) : (
                        <div style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '28%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            overflow: 'hidden',
                            backgroundColor: '#152A00',
                            flexShrink: 0
                        }}>
                            <img src={NHG_LOGO} alt="NHG" style={{ width: '62%', height: '62%', objectFit: 'contain' }} />
                        </div>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', overflow: 'hidden' }}>
                        <span style={{ fontSize: '16px', fontWeight: 800, color: 'hsl(var(--color-text-primary))', letterSpacing: '-0.5px' }}>NHG</span>
                        <span style={{ fontSize: '16px', fontWeight: 400, color: 'hsl(var(--color-text-secondary))', letterSpacing: '-0.2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{productName(newUi)}</span>
                    </div>
                </div>
            </div>

            {/* Main Navigation */}
            <div className="sidebar-main-nav" style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '1px', padding: '0 8px', marginBottom: '6px' }}>
                <button
                    className="sidebar-nav-item"
                    onClick={() => navigateTo('home')}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        width: '100%',
                        padding: '4px 8px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: activePage === 'home' ? 'hsl(var(--color-bg-hover))' : 'transparent',
                        color: activePage === 'home' ? 'hsl(var(--color-brand-primary))' : 'hsl(var(--color-text-secondary))',
                        cursor: 'pointer',
                        transition: 'all 0.1s ease',
                        textAlign: 'left'
                    }}
                    onMouseOver={(e) => {
                        if (activePage !== 'home') {
                            e.currentTarget.style.backgroundColor = 'hsl(var(--color-bg-hover))';
                            e.currentTarget.style.color = 'hsl(var(--color-text-primary))';
                        }
                    }}
                    onMouseOut={(e) => {
                        if (activePage !== 'home') {
                            e.currentTarget.style.backgroundColor = 'transparent';
                            e.currentTarget.style.color = 'hsl(var(--color-text-secondary))';
                        }
                    }}
                >
                    <Home size={18} />
                    <span className="sidebar-nav-label" style={{ fontSize: '12px', fontWeight: activePage === 'home' ? 600 : 400 }}>Home</span>
                </button>

                {!newUi && <button
                    onClick={() => navigateTo('favorites')}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        width: '100%',
                        padding: '4px 8px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: activePage === 'favorites' ? 'hsl(var(--color-bg-hover))' : 'transparent',
                        color: activePage === 'favorites' ? 'hsl(var(--color-brand-primary))' : 'hsl(var(--color-text-secondary))',
                        cursor: 'pointer',
                        transition: 'all 0.1s ease',
                        textAlign: 'left'
                    }}
                    onMouseOver={(e) => {
                        if (activePage !== 'favorites') {
                            e.currentTarget.style.backgroundColor = 'hsl(var(--color-bg-hover))';
                            e.currentTarget.style.color = 'hsl(var(--color-text-primary))';
                        }
                    }}
                    onMouseOut={(e) => {
                        if (activePage !== 'favorites') {
                            e.currentTarget.style.backgroundColor = 'transparent';
                            e.currentTarget.style.color = 'hsl(var(--color-text-secondary))';
                        }
                    }}
                >
                    <Star size={18} color="#ffcb00" fill={activePage === 'favorites' ? "#ffcb00" : "none"} />
                    <span className="sidebar-nav-label" style={{ fontSize: '12px', fontWeight: activePage === 'favorites' ? 600 : 400 }}>Favorites</span>
                </button>}

                {/* Saturday: Recently visited, My boards, Shared with me (NHG has them in its Dashboard area) */}
                {!newUi && <SidebarBoardLists />}
            </div>

            {!newUi && <WorkspacesBar searchQuery={searchQuery} setSearchQuery={setSearchQuery} />}
        </div>
    );
};

/**
 * The workspaces' title with its menu (create, Archive/Trash) and the search
 * box. Saturday draws it at the bottom of the header; NHG's sidebar puts it
 * under the Dashboard area, at the top of the folder tree.
 */
export const WorkspacesBar = ({ searchQuery, setSearchQuery }: Pick<SidebarHeaderProps, 'searchQuery' | 'setSearchQuery'>) => {
    const addWorkspace = useBoardStore(state => state.addWorkspace);
    const t = useTerms();

    const [isCreatingWorkspace, setIsCreatingWorkspace] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [newWorkspaceTitle, setNewWorkspaceTitle] = useState('');
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    // Close menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };
        if (isMenuOpen) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isMenuOpen]);

    const handleCreateWorkspace = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newWorkspaceTitle.trim() && !isSubmitting) {
            setIsSubmitting(true);
            try {
                await addWorkspace(newWorkspaceTitle);
                setNewWorkspaceTitle('');
                setIsCreatingWorkspace(false);
            } catch (error: any) {
                console.error('[SidebarHeader] Space Folder creation error:', error);
                alert(`Failed to create ${t.workspace}: ${error.message || 'Unknown error'}. Please check your internet connection or database permissions.`);
            } finally {
                setIsSubmitting(false);
            }
        }
    };

    return (
        <>
            {/* Workspaces Title & Actions */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px', width: '100%', marginBottom: '6px' }}>
                <span className="sidebar-section-label" style={{ fontSize: '14px', fontWeight: 600, color: 'hsl(var(--color-text-primary))' }}>{t.Workspaces}</span>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {/* More Menu (...) */}
                    <div style={{ position: 'relative' }} ref={menuRef}>
                        <button
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                            style={{
                                background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px',
                                borderRadius: '4px', color: 'hsl(var(--color-text-secondary))', display: 'flex', alignItems: 'center', justifyContent: 'center'
                            }}
                            onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--color-bg-hover))'}
                            onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        >
                            <MoreHorizontal size={16} />
                        </button>
                        
                        {isMenuOpen && (
                            <div style={{
                                position: 'absolute', top: '100%', right: 0, marginTop: '4px', backgroundColor: 'white',
                                borderRadius: '8px', boxShadow: 'var(--shadow-lg)', border: '1px solid #eee', width: '200px', zIndex: 100, overflow: 'hidden'
                            }}>
                                <div style={{ padding: '8px' }}>
                                    <button
                                        onClick={() => { setIsMenuOpen(false); setIsCreatingWorkspace(true); }}
                                        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '10px', border: 'none', background: 'none', borderRadius: '4px', cursor: 'pointer', textAlign: 'left', color: '#444' }}
                                        onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f5f5f5'}
                                        onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                    >
                                        <Plus size={16} />
                                        <span style={{ fontSize: '14px' }}>{`Create ${t.Workspace}`}</span>
                                    </button>
                                    <button
                                        onClick={() => { setIsMenuOpen(false); setIsArchiveModalOpen(true); }}
                                        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '10px', border: 'none', background: 'none', borderRadius: '4px', cursor: 'pointer', textAlign: 'left', color: '#444' }}
                                        onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f5f5f5'}
                                        onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                    >
                                        <Archive size={16} />
                                        <span style={{ fontSize: '14px' }}>Archive/Trash</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Search Input */}
            <div style={{ width: '100%', padding: '0 4px', marginBottom: '8px', display: 'flex', alignItems: 'center', backgroundColor: 'hsl(var(--color-bg-hover))', borderRadius: '6px', border: '1px solid hsl(var(--color-border))' }}>
                <Search size={16} style={{ color: 'hsl(var(--color-text-secondary))', marginLeft: '8px' }} />
                <input
                    type="text"
                    placeholder={`Search ${t.workspaces}...`}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                        width: '100%',
                        padding: '6px 8px',
                        border: 'none',
                        background: 'transparent',
                        fontSize: '13px',
                        outline: 'none',
                        color: 'hsl(var(--color-text-primary))'
                    }}
                />
            </div>

            {/* Modals */}
            {isArchiveModalOpen && (
                <ArchiveTrashModal onClose={() => setIsArchiveModalOpen(false)} />
            )}

            {isCreatingWorkspace && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
                }}>
                    <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '32px', width: '400px', boxShadow: 'var(--shadow-xl)' }}>
                        <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '20px' }}>{`Create new ${t.workspace}`}</h2>
                        <form onSubmit={handleCreateWorkspace}>
                            <input
                                autoFocus
                                type="text"
                                placeholder={`${t.Workspace} title`}
                                value={newWorkspaceTitle}
                                onChange={(e) => setNewWorkspaceTitle(e.target.value)}
                                style={{ width: '100%', padding: '12px', borderRadius: '6px', border: '1px solid #ddd', fontSize: '15px', marginBottom: '24px', outline: 'none' }}
                            />
                            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                                <button
                                    type="button"
                                    onClick={() => setIsCreatingWorkspace(false)}
                                    style={{ padding: '10px 20px', borderRadius: '6px', border: '1px solid #ddd', background: 'white', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={!newWorkspaceTitle.trim() || isSubmitting}
                                    style={{
                                        padding: '10px 20px', borderRadius: '6px', border: 'none',
                                        backgroundColor: !newWorkspaceTitle.trim() || isSubmitting ? '#ddd' : 'hsl(var(--color-brand-primary))',
                                        color: 'white', cursor: !newWorkspaceTitle.trim() || isSubmitting ? 'not-allowed' : 'pointer', fontSize: '14px', fontWeight: 500
                                    }}
                                >
                                    {isSubmitting ? 'Creating...' : 'Create'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
};
