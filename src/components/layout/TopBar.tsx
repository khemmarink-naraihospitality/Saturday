import { GlobalTopActions } from './GlobalTopActions';
import { DashboardTitle } from '../dashboard/DashboardTitle';
import { useBoardStore } from '../../store/useBoardStore';
import { productName, useNewUi } from '../../lib/brand';

export const TopBar = () => {
    const activePage = useBoardStore(state => state.activePage);
    const activeWorkspaceId = useBoardStore(state => state.activeWorkspaceId);
    const workspaces = useBoardStore(state => state.workspaces);
    
    // Find active workspace or fallback to the first one available
    const activeWorkspace = workspaces.find(w => w.id === activeWorkspaceId) || workspaces[0];
    // NHG reads the title as a breadcrumb: "NHG WorkSpace · Home" (its dashboard titles itself)
    const newUi = useNewUi();

    return (
        <div className="top-bar" style={{
            height: '50px',
            width: '100%',
            // Same reasoning as BoardHeader: this sits at the top of the floating
            // main panel, at its rounded corner — -surface is close enough to the
            // panel's backdrop to camouflage that corner instead of reading as
            // part of the white card.
            backgroundColor: 'hsl(var(--color-bg-canvas))',
            borderBottom: '1px solid hsl(var(--color-border))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 24px',
            gap: '12px',
            flexShrink: 0,
            zIndex: 50 // Ensure above table sticky headers if any conflict
        }}>
            {/* Left side: Title (only for dashboard or home). minWidth 0 lets a long folder name end in "…"
                instead of pushing the actions out. */}
            <div style={{ display: 'flex', alignItems: 'center', flex: '1 1 auto', minWidth: 0 }}>
                {/* NHG's dashboard is titled here, on the line of "Saved": "{folder} Dashboard", renamed in place
                    by its owners and admins (user requests 18-19-Dec-2026). Keyed so switching folders starts clean. */}
                {newUi && activePage === 'dashboard' && <DashboardTitle key={activeWorkspaceId} />}
                {(activePage === 'home' || (activePage === 'dashboard' && !newUi)) && (
                    <h1 className="top-bar__title" style={{ 
                        fontSize: '18px', 
                        fontWeight: 600, 
                        color: 'hsl(var(--color-text-primary))', 
                        margin: 0 
                    }}>
                        {newUi
                            ? `NHG ${productName(true)} · Home`
                            : <>{activeWorkspace?.title || 'Finance'} Dashboard</>}
                    </h1>
                )}
            </div>

            {/* Right side: Global Actions */}
            <GlobalTopActions />
        </div>
    );
};
