import { useState, useRef, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';

import { reword, useTerms } from '../../lib/terms';
interface RoleSelectorProps {
    value: string;
    onChange: (role: string) => void;
    disabled?: boolean;
    allowedRoles?: string[];
    type?: 'workspace' | 'board';
}

export const RoleSelector = ({ value, onChange, disabled = false, allowedRoles, type = 'board' }: RoleSelectorProps) => {
    const t = useTerms();
    const [isOpen, setIsOpen] = useState(false);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);

    const isWorkspace = type === 'workspace';
    const roles = allowedRoles || (isWorkspace ? ['member'] : ['viewer', 'member', 'admin']);

    const roleLabels: Record<string, string> = isWorkspace ? {
        member: 'Space Folder - Member',
        owner: 'Space Folder - Owner',
        guest: 'Guest'
    } : {
        viewer: 'Viewer',
        member: 'Member',
        editor: 'Editor',
        admin: 'Admin',
        owner: 'Owner'
    };

    const roleDescriptions: Record<string, string> = isWorkspace ? {
        member: 'Access all spaces & create spaces',
        owner: 'Full control',
        guest: 'Invited to one space only — manage access from that space'
    } : {
        viewer: 'Can view only',
        member: 'Can edit tasks & columns',
        editor: 'Can edit tasks & columns',
        admin: 'Can manage members & spaces',
        owner: 'Full control'
    };
    // NHG's words (src/lib/terms.ts)
    for (const map of [roleLabels, roleDescriptions]) for (const k in map) map[k] = reword(map[k], t);

    useLayoutEffect(() => {
        if (isOpen && buttonRef.current) {
            const rect = buttonRef.current.getBoundingClientRect();

            // Default position: Bottom Left aligned of the button
            let top = rect.bottom + 4;
            // Check usage of space below
            const spaceBelow = window.innerHeight - top;
            // Flip if tight (simplified logic)
            if (spaceBelow < 200) {
                // logic to flip if needed
            }

            let left = rect.left;

            // Ensure functionality on small screens
            if (left + 220 > window.innerWidth) {
                left = window.innerWidth - 230;
            }

            setCoords({ top, left });
        }
    }, [isOpen]);

    // Use portal to render dropdown outside of any transformed parents (modals)
    const dropdown = isOpen && !disabled && coords ? (
        <>
            <div
                style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 9999
                }}
                onClick={() => setIsOpen(false)}
            />
            <div className="role-select-menu" style={{
                position: 'fixed',
                top: coords.top,
                left: coords.left,
                zIndex: 10000,
                backgroundColor: 'white',
                border: '1px solid hsl(var(--color-border))',
                borderRadius: '8px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                minWidth: '220px',
                overflow: 'hidden'
            }}>
                {roles.map(role => (
                    <button
                        key={role}
                        className={value === role ? 'role-select-option is-selected' : 'role-select-option'}
                        onClick={() => {
                            onChange(role);
                            setIsOpen(false);
                        }}
                        style={{
                            width: '100%',
                            padding: '12px 16px',
                            border: 'none',
                            backgroundColor: value === role ? '#f0f7ff' : 'transparent',
                            cursor: 'pointer',
                            textAlign: 'left',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '2px',
                            borderBottom: '1px solid #f5f6f8'
                        }}
                        onMouseEnter={(e) => {
                            if (value !== role) e.currentTarget.style.backgroundColor = 'hsl(var(--color-bg-hover))';
                        }}
                        onMouseLeave={(e) => {
                            if (value !== role) e.currentTarget.style.backgroundColor = 'transparent';
                        }}
                    >
                        <div style={{ fontWeight: 500, fontSize: '14px' }}>
                            {roleLabels[role]}
                        </div>
                        <div style={{ fontSize: '12px', color: 'hsl(var(--color-text-tertiary))' }}>
                            {roleDescriptions[role]}
                        </div>
                    </button>
                ))}
            </div>
        </>
    ) : null;

    return (
        <>
            <button
                type="button"
                className="role-select"
                ref={buttonRef}
                onClick={() => !disabled && setIsOpen(!isOpen)}
                disabled={disabled}
                style={{
                    padding: '6px 12px',
                    border: disabled ? 'none' : '1px solid hsl(var(--color-border))',
                    borderRadius: '4px',
                    backgroundColor: disabled ? 'transparent' : 'white',
                    cursor: disabled ? 'not-allowed' : 'pointer',
                    fontSize: '13px',
                    color: disabled ? 'hsl(var(--color-text-tertiary))' : 'hsl(var(--color-text-primary))',
                    minWidth: '100px',
                    textAlign: 'left',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px'
                }}
            >
                <span style={{ fontWeight: disabled ? 400 : 500 }}>{roleLabels[value] || value}</span>
                {!disabled && <ChevronDown size={14} color="hsl(var(--color-text-tertiary))" />}
            </button>
            {dropdown && createPortal(dropdown, document.body)}
        </>
    );
};
