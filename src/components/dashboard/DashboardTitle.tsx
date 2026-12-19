import { useEffect, useRef, useState } from 'react';
import { Pencil } from 'lucide-react';
import { useBoardStore } from '../../store/useBoardStore';
import { useUserStore } from '../../store/useUserStore';
import { canRenameWorkspace } from '../../mobile/screens/data';
import { useTerms } from '../../lib/terms';

/**
 * NHG's dashboard names itself in the top bar, on the line of "Saved" (user request 19-Dec-2026, after
 * it sat as a big heading in the page): "{Space Folder} Dashboard" and how many Spaces the folder holds.
 * Its owners and admins click the name (or its pencil) to rename the folder in place: the field holds the
 * name alone, Enter or leaving the field saves, Escape puts it back. Styles: dashboard_spaces.css (.dt-*).
 */
export const DashboardTitle = () => {
    const t = useTerms();
    const workspace = useBoardStore(state => state.workspaces.find(w => w.id === state.activeWorkspaceId));
    // The same Spaces the page's cards are made from (WorkspaceDashboardPage's workspaceBoards)
    const spaceCount = useBoardStore(state => state.boards.filter(b => b.workspaceId === state.activeWorkspaceId && !b.is_archived).length);
    const userWorkspaceRoles = useBoardStore(state => state.userWorkspaceRoles);
    const renameWorkspace = useBoardStore(state => state.renameWorkspace);
    const currentUser = useUserStore(state => state.currentUser);

    const title = workspace?.title ?? '';
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(title);
    const [error, setError] = useState<string | null>(null);
    const input = useRef<HTMLInputElement | null>(null);
    const cancelled = useRef(false);
    useEffect(() => { if (!editing) setDraft(title); }, [title, editing]);
    useEffect(() => {
        if (!editing) return;
        cancelled.current = false;
        input.current?.select();
    }, [editing]);

    if (!workspace) return null;
    const canRename = canRenameWorkspace({ workspace, userId: currentUser?.id, userWorkspaceRoles, systemRole: currentUser?.system_role });

    const finish = async (save: boolean) => {
        setEditing(false);
        const next = draft.trim();
        if (cancelled.current || !save || !next || next === workspace.title) { setDraft(workspace.title); return; }
        try {
            setError(null);
            await renameWorkspace(workspace.id, next);
        } catch {
            setError(`The ${t.workspace} could not be renamed.`);
        }
    };

    const fullTitle = `${title} Dashboard`;
    return (
        <div className="dt">
            {editing ? (
                <input
                    ref={input}
                    className="dt-title dt-input"
                    value={draft}
                    maxLength={120}
                    aria-label={`${t.Workspace} name`}
                    onChange={e => setDraft(e.target.value)}
                    onBlur={() => finish(true)}
                    onKeyDown={e => {
                        if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); }
                        if (e.key === 'Escape') { e.preventDefault(); cancelled.current = true; setDraft(title); setEditing(false); }
                    }}
                />
            ) : canRename ? (
                <button type="button" className="dt-title dt-title-btn" onClick={() => setEditing(true)} title={`${fullTitle} (click to rename)`}>
                    <span className="dt-title__text">{fullTitle}</span>
                    <Pencil size={15} className="dt-title__pencil" aria-hidden="true" />
                </button>
            ) : (
                <h1 className="dt-title" title={fullTitle}>{fullTitle}</h1>
            )}
            {!editing && <span className="dt-count">{`${spaceCount} ${spaceCount === 1 ? t.board : t.boards}`}</span>}
            {error && <span className="dt-error" role="alert">{error}</span>}
        </div>
    );
};
