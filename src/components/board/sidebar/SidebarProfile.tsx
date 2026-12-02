import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronsUpDown } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useUserStore } from '../../../store/useUserStore';
import { ProfileMenu } from '../../layout/ProfileMenu';
import { ProfileSettingsModal } from '../../layout/ProfileSettingsModal';
import { TrashPanel } from '../../trash/TrashPanel';

const ROLE_LABEL: Record<string, string> = {
    super_admin: 'Super admin',
    it_admin: 'IT admin',
};

/**
 * The signed-in person, at the bottom of the sidebar (the
 * top bar has no avatar): picture, name and role, opening the account menu —
 * Profile Settings, Trash, Admin Console, Log out — upwards. `compact` is the
 * collapsed rail: the avatar alone, menu to its right.
 */
export const SidebarProfile = ({ compact = false }: { compact?: boolean }) => {
    const { user } = useAuth();
    const { currentUser } = useUserStore();
    const [open, setOpen] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [showTrash, setShowTrash] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;
        const close = (e: MouseEvent) => {
            const t = e.target as Node;
            if (ref.current && !ref.current.contains(t) && !menuRef.current?.contains(t)) setOpen(false);
        };
        document.addEventListener('mousedown', close);
        return () => document.removeEventListener('mousedown', close);
    }, [open]);

    // The same picture and initial as the top bar's avatar.
    const avatar = currentUser.avatar?.startsWith('http') ? currentUser.avatar : user?.user_metadata?.avatar_url;
    const name = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';
    const initial = name.charAt(0).toUpperCase();
    const role = ROLE_LABEL[currentUser.system_role || ''] || 'Member';

    return (
        <div className={`sidebar-profile${compact ? ' sidebar-profile--compact' : ''}`} ref={ref}>
            <button
                type="button"
                className="sidebar-profile__button"
                ref={buttonRef}
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                aria-haspopup="menu"
                title={user?.email || 'Profile'}
            >
                <span className="sidebar-profile__avatar">
                    {avatar ? <img src={avatar} alt="" referrerPolicy="no-referrer" /> : initial}
                </span>
                {!compact && (
                    <>
                        <span className="sidebar-profile__text">
                            <span className="sidebar-profile__name">{name}</span>
                            <span className="sidebar-profile__role">{role}</span>
                        </span>
                        <ChevronsUpDown size={14} className="sidebar-profile__caret" />
                    </>
                )}
            </button>

            {/* In the page, not the sidebar: it can be wider than a narrow sidebar and isn't clipped by it */}
            {open && buttonRef.current && createPortal(
                <div ref={menuRef} style={{ display: 'contents' }}>
                    <ProfileMenu
                        placement="floating"
                        anchor={{ ...buttonRef.current.getBoundingClientRect().toJSON(), compact }}
                        onClose={() => setOpen(false)}
                        onOpenSettings={() => setShowSettings(true)}
                        onOpenTrash={() => setShowTrash(true)}
                    />
                </div>,
                document.body
            )}

            {showSettings && <ProfileSettingsModal onClose={() => setShowSettings(false)} />}
            <TrashPanel isOpen={showTrash} onClose={() => setShowTrash(false)} />
        </div>
    );
};
