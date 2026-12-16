import { useState, useEffect, useRef } from 'react';
import { Share2, Activity, MoreHorizontal, Star, Trash2, Edit2, Plus, Download, FileSpreadsheet } from 'lucide-react';
import { motion } from 'framer-motion';
import { useBoardStore } from '../../store/useBoardStore';
import { usePermission } from '../../hooks/usePermission';
import { ActivityLogList } from '../common/ActivityLogList';
import { ShareBoardModal } from '../workspace/ShareBoardModal';
import { PopupPanel } from '../ui/PopupPanel';
import { ExportBoardModal } from './ExportBoardModal';
import { ImportBoardModal } from '../workspace/ImportBoardModal';

import { BoardViewsTabs } from './BoardViewsTabs';
import { useTerms } from '../../lib/terms';
import { GlobalTopActions } from '../layout/GlobalTopActions';
import { useNewUi } from '../../lib/brand';

interface BoardHeaderProps {
    boardId: string;
}

export const BoardHeader = ({ boardId }: BoardHeaderProps) => {
    const boards = useBoardStore(state => state.boards);
    const updateBoard = useBoardStore(state => state.updateBoard);
    const deleteBoard = useBoardStore(state => state.deleteBoard);
    const activeBoardMembers = useBoardStore(state => state.activeBoardMembers);
    const board = boards.find(b => b.id === boardId);
    // NHG: a small "Folder · Space" line above the title
    const newUi = useNewUi();
    const workspaceTitle = useBoardStore(state => state.workspaces.find(w => w.id === board?.workspaceId)?.title);

    // Permission Hook
    const { can } = usePermission();
    const t = useTerms();

    const [showShareModal, setShowShareModal] = useState(false);
    const [showActivityLog, setShowActivityLog] = useState(false);
    const [showMenu, setShowMenu] = useState(false);
    const [showExportModal, setShowExportModal] = useState(false);
    const [showImportModal, setShowImportModal] = useState(false);

    // Rename Logic
    const [isEditing, setIsEditing] = useState(false);
    const [title, setTitle] = useState(board?.title || '');

    // Description Logic
    const [isEditingDescription, setIsEditingDescription] = useState(false);
    const [descriptionValue, setDescriptionValue] = useState(board?.description || '');

    const menuRef = useRef<HTMLDivElement>(null);

    // Sync title/description when board changes
    useEffect(() => {
        if (board) {
            setTitle(board.title);
            setDescriptionValue(board.description || '');
        }
    }, [board?.title, board?.description]);

    // Close menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setShowMenu(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleRename = () => {
        if (!board) return;
        if (title.trim() !== board.title) {
            updateBoard(board.id, { title: title.trim() });
        }
        setIsEditing(false);
    };

    const handleUpdateDescription = () => {
        if (!board) return;
        if (descriptionValue.trim() !== (board.description || '')) {
            updateBoard(board.id, { description: descriptionValue.trim() || undefined });
        }
        setIsEditingDescription(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') handleRename();
        if (e.key === 'Escape') {
            setTitle(board?.title || '');
            setIsEditing(false);
        }
    };

    const handleDescriptionKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') handleUpdateDescription();
        if (e.key === 'Escape') {
            setDescriptionValue(board?.description || '');
            setIsEditingDescription(false);
        }
    };

    const handleDeleteBoard = async () => {
        if (!board) return;
        if (confirm(`Delete this ${t.board}? It goes to the Trash, where you can restore it (your profile menu › Trash).`)) {
            await deleteBoard(board.id);
            // Navigation should be handled by the store or parent, but strictly we are checking logic here
        }
    };

    if (!board) return null;

    // Show up to 7 members
    const displayMembers = activeBoardMembers.slice(0, 7);
    const remainingMembers = activeBoardMembers.length - 7;

    // --color-bg-canvas, not -subtle: this header sits at the very top of the
    // floating main panel, right where its rounded corner is. -subtle is the
    // same tone as the backdrop behind the panel, so the header used to
    // camouflage that corner against the backdrop instead of reading as part
    // of the white card.
    return (
        <div style={{ display: 'flex', flexDirection: 'column', backgroundColor: 'hsl(var(--color-bg-canvas))' }}>
            <header className="bh" style={{
                minHeight: '56px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                // When even the shortest title (160px) no longer fits beside the buttons, the buttons
                // drop to a row of their own, right-aligned, instead of being clipped
                flexWrap: 'wrap',
                rowGap: '8px',
                padding: '16px 24px 4px 24px',
                position: 'relative'
            }}>
            {/* Left Side: Title & Description. It is the part that gives way: a long title ends in "…"
                (full name on hover) rather than squeezing the buttons on the right, which used to
                wrap "Invite / Share" onto three lines and push the theme and bell out of view. */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: '1 1 0', minWidth: '160px', marginRight: '16px' }}>
                <div style={{ minWidth: 0, flex: '1 1 auto' }}>
                    {(
                        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                            {newUi && <span className="nhg-eyebrow">{`${workspaceTitle || t.Workspace} · ${t.Board}`}</span>}
                            {isEditing ? (
                                // Same face, size and place as the title it replaces, so nothing moves while editing
                                <input
                                    autoFocus
                                    className="board-title board-title--editing"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    onBlur={handleRename}
                                    onKeyDown={handleKeyDown}
                                    onFocus={(e) => e.currentTarget.select()}
                                    style={{
                                        fontSize: '18px',
                                        fontWeight: 600,
                                        margin: 0,
                                        padding: 0,
                                        border: 'none',
                                        borderRadius: 0,
                                        outline: 'none',
                                        background: 'transparent',
                                        color: 'hsl(var(--color-text-primary))',
                                        boxShadow: '0 2px 0 hsl(var(--color-brand-primary))',
                                        width: `${Math.max(title.length + 1, 8)}ch`,
                                        maxWidth: '100%',
                                        minWidth: 0,
                                    }}
                                />
                            ) : (
                                <h1
                                    className="board-title"
                                    title={board.title}
                                    onClick={() => can('create_board') && setIsEditing(true)}
                                    style={{
                                        fontSize: '18px',
                                        fontWeight: 600,
                                        margin: 0,
                                        whiteSpace: 'nowrap',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        color: 'hsl(var(--color-text-primary))',
                                        cursor: can('create_board') ? 'pointer' : 'default',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px'
                                    }}
                                >
                                    {/* The name is the part that ends in "…"; the star stays beside it */}
                                    <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{board.title}</span>
                                    <Star
                                        size={18}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            useBoardStore.getState().toggleFavorite(board.id);
                                        }}
                                        style={{
                                            flexShrink: 0,
                                            cursor: 'pointer',
                                            fill: board.isFavorite ? '#ffcb00' : 'transparent',
                                            color: board.isFavorite ? '#ffcb00' : 'hsl(var(--color-text-tertiary))',
                                            transition: 'all 0.2s ease'
                                        }} 
                                    />
                                </h1>
                            )}
                            
                            {isEditingDescription ? (
                                <input
                                    autoFocus
                                    value={descriptionValue}
                                    onChange={(e) => setDescriptionValue(e.target.value)}
                                    onBlur={handleUpdateDescription}
                                    onKeyDown={handleDescriptionKeyDown}
                                    placeholder="Add description..."
                                    style={{
                                        margin: '2px 0 0 0',
                                        fontSize: '12px',
                                        color: 'hsl(var(--color-text-primary))',
                                        border: 'none',
                                        borderRadius: 0,
                                        padding: 0,
                                        outline: 'none',
                                        background: 'transparent',
                                        boxShadow: '0 1px 0 hsl(var(--color-brand-primary))',
                                        minWidth: '200px'
                                    }}
                                />
                            ) : (
                                <div 
                                    onClick={() => can('create_board') && setIsEditingDescription(true)}
                                    style={{ 
                                        margin: '2px 0 0 0', 
                                        fontSize: '12px', 
                                        color: board.description ? 'hsl(var(--color-text-tertiary))' : 'hsl(var(--color-text-tertiary))',
                                        opacity: board.description ? 1 : 0.6,
                                        cursor: can('create_board') ? 'pointer' : 'default',
                                        fontStyle: board.description ? 'normal' : 'italic',
                                        whiteSpace: 'nowrap',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        maxWidth: '450px'
                                    }}
                                >
                                    {board.description || (can('create_board') ? '+ Add description' : '')}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Right Side: Actions (keeps its size; the title on the left is what shrinks) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: '0 0 auto', marginLeft: 'auto' }}>

                {/* Search / Filter */}
                <div style={{ position: 'relative' }}>
                    {/* Search removed per user request */}
                </div>

                <div className="bh-members-divider" style={{ height: '24px', width: '1px', background: 'hsl(var(--color-border))', margin: '0 8px' }} />

                {/* Members Display (NHG leaves it out: Share lists the members and invites) */}
                <div className="bh-members" style={{ display: 'flex', marginRight: '8px', alignItems: 'center' }}>
                    {activeBoardMembers.length > 0 ? (
                        <>
                            {displayMembers.map((member, index) => {
                                const isOwner = member.role === 'owner';
                                 const profileData = Array.isArray(member.profiles) ? member.profiles[0] : member.profiles;
                                const profile = profileData || {};
                                const name = profile.full_name || member.full_name || profile.email || member.email || '?';
                                const avatar = profile.avatar_url || member.avatar_url;
                                const initials = name.substring(0, 2).toUpperCase();

                                return (
                                    <div
                                        key={member.user_id || index}
                                        title={`${name} (${member.role})`}
                                        style={{
                                            width: '28px', height: '28px', borderRadius: '28%',
                                            background: isOwner ? 'hsl(var(--color-brand-primary))' : '#9ca3af',
                                            color: 'white',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            fontSize: '11px', border: '2px solid white', marginLeft: index === 0 ? 0 : '-8px',
                                            cursor: 'pointer',
                                            position: 'relative',
                                            overflow: 'hidden',
                                            zIndex: 10 - index
                                        }}
                                    >
                                        {avatar ? (
                                            <img
                                                src={avatar}
                                                alt={initials}
                                                referrerPolicy="no-referrer"
                                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                            />
                                        ) : (
                                            initials
                                        )}
                                    </div>
                                );
                            })}
                            {remainingMembers > 0 && (
                                <div style={{
                                    width: '28px', height: '28px', borderRadius: '28%',
                                    background: '#e5e7eb', color: '#6b7280',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: '10px', border: '2px solid white', marginLeft: '-6px',
                                    fontWeight: 600
                                }}>
                                    +{remainingMembers}
                                </div>
                            )}

                            {/* Invitation Button (+) */}
                            <button
                                onClick={() => can('invite_members') && setShowShareModal(true)}
                                style={{
                                    width: '28px', height: '28px', borderRadius: '28%',
                                    background: 'hsl(var(--color-bg-subtle))',
                                    color: 'hsl(var(--color-text-secondary))',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: '14px', border: '2px solid white', marginLeft: '-6px',
                                    cursor: can('invite_members') ? 'pointer' : 'not-allowed',
                                    zIndex: 0
                                }}
                                title={`Invite to ${t.board}`}
                            >
                                <Plus size={16} />
                            </button>
                        </>
                    ) : (
                        <div style={{ fontSize: '12px', color: 'hsl(var(--color-text-tertiary))', fontStyle: 'italic' }}>
                            No members
                        </div>
                    )}
                </div>

                {/* Activity Log */}
                <div style={{ position: 'relative' }}>
                    <motion.button
                        className="btn-ghost bh-icon-btn"
                        onClick={() => setShowActivityLog(!showActivityLog)}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '8px 12px',
                            borderRadius: '6px',
                            background: showActivityLog ? 'hsl(var(--color-bg-subtle))' : 'transparent',
                            color: showActivityLog ? 'hsl(var(--color-brand-primary))' : 'hsl(var(--color-text-secondary))'
                        }}
                    >
                        <Activity size={16} />
                    </motion.button>

                    <PopupPanel
                        isOpen={showActivityLog}
                        onClose={() => setShowActivityLog(false)}
                        eyebrow={board.title}
                        title={`${t.Board} Activity`}
                    >
                        <ActivityLogList
                            scope="board"
                            targetId={boardId}
                            showHeader={false}
                            onClose={() => setShowActivityLog(false)}
                        />
                    </PopupPanel>
                </div>

                <button
                    className="board-share-btn bh-share glass-chip"
                    onClick={() => can('invite_members') && setShowShareModal(true)}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        backgroundColor: 'var(--color-action-2, #6b4cc3)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontWeight: 500,
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                        cursor: can('invite_members') ? 'pointer' : 'not-allowed',
                        opacity: can('invite_members') ? 1 : 0.7,
                        marginLeft: '4px',
                        boxShadow: '0 2px 4px rgba(107, 76, 195, 0.15)'
                    }}
                >
                    <Share2 size={16} />
                    Invite / Share
                </button>

                {/* More Menu */}
                <div style={{ position: 'relative' }} ref={menuRef}>
                    <button
                        className="btn-ghost bh-icon-btn"
                        style={{ padding: '8px', background: showMenu ? 'hsl(var(--color-bg-subtle))' : 'transparent' }}
                        onClick={() => setShowMenu(!showMenu)}
                    >
                        <MoreHorizontal size={16} />
                    </button>

                    {showMenu && (
                        <div style={{
                            position: 'absolute',
                            top: '100%',
                            right: 0,
                            marginTop: '8px',
                            backgroundColor: 'hsl(var(--color-bg-surface))',
                            border: '1px solid hsl(var(--color-border))',
                            borderRadius: '8px',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                            zIndex: 100,
                            minWidth: '160px',
                            padding: '4px 0'
                        }}>
                            <button
                                onClick={() => { setIsEditing(true); setShowMenu(false); }}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: '8px',
                                    width: '100%', padding: '8px 16px',
                                    textAlign: 'left', background: 'none', border: 'none',
                                    fontSize: '14px', color: 'hsl(var(--color-text-primary))',
                                    cursor: 'pointer'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--color-bg-hover))'}
                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                            >
                                <Edit2 size={14} /> Rename
                            </button>

                            <div style={{ height: '1px', background: 'hsl(var(--color-border))', margin: '4px 0' }} />

                            <button
                                onClick={() => { handleDeleteBoard(); setShowMenu(false); }}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: '8px',
                                    width: '100%', padding: '8px 16px',
                                    textAlign: 'left', background: 'none', border: 'none',
                                    fontSize: '14px', color: '#9159FF',
                                    cursor: 'pointer'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--color-bg-hover))'}
                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                            >
                                <Trash2 size={14} />{` Delete ${t.Board}`}
                            </button>

                            <div style={{ height: '1px', background: 'hsl(var(--color-border))', margin: '4px 0' }} />

                            <button
                                onClick={() => {
                                    setShowImportModal(true);
                                    setShowMenu(false);
                                }}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: '8px',
                                    width: '100%', padding: '8px 16px',
                                    textAlign: 'left', background: 'none', border: 'none',
                                    fontSize: '14px', color: 'hsl(var(--color-text-secondary))',
                                    cursor: 'pointer'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--color-bg-hover))'}
                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                            >
                                <FileSpreadsheet size={14} />{` Import ${t.Board}`}
                            </button>

                            <div style={{ height: '1px', background: 'hsl(var(--color-border))', margin: '4px 0' }} />

                            <button
                                onClick={() => {
                                    setShowExportModal(true);
                                    setShowMenu(false);
                                }}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: '8px',
                                    width: '100%', padding: '8px 16px',
                                    textAlign: 'left', background: 'none', border: 'none',
                                    fontSize: '14px', color: 'hsl(var(--color-text-secondary))',
                                    cursor: 'pointer'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--color-bg-hover))'}
                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                            >
                                <Download size={14} />{` Export ${t.Board} to Excel/CSV`}
                            </button>
                        </div>
                    )}
                </div>

                {/* Divider & Global Actions */}
                <div style={{ width: '1px', height: '24px', backgroundColor: 'hsl(var(--color-border))', margin: '0 4px' }} />
                <GlobalTopActions />

            </div>

            {showShareModal && (
                <ShareBoardModal
                    boardId={boardId}
                    onClose={() => setShowShareModal(false)}
                />
            )}

            {showExportModal && (
                <ExportBoardModal
                    isOpen={showExportModal}
                    onClose={() => setShowExportModal(false)}
                    defaultFilename={board.title}
                    onExport={(filename, format) => {
                        import('../../services/backupService').then(({ backupService }) => {
                            backupService.exportBoardData(boardId, filename, format);
                        });
                    }}
                />
            )}

            {showImportModal && <ImportBoardModal onClose={() => setShowImportModal(false)} />}
            </header>
            {/* NHG draws the views inside the command bar (BoardViewsToolbar) */}
            {!newUi && <BoardViewsTabs />}
        </div>
    );
};
