import { useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Bell, CheckCheck, Sun, Moon } from 'lucide-react';
import { motion } from 'framer-motion';
import { CloudStatus } from './CloudStatus';
import { useBoardStore } from '../../store/useBoardStore';
import { useThemeStore } from '../../store/useThemeStore';
import { NotificationItem } from '../notifications/NotificationItem';
import { NotificationToastStack } from '../notifications/NotificationToastStack';

const selectUnreadCount = (state: ReturnType<typeof useBoardStore.getState>) =>
    state.notifications?.filter(n => !n.is_read).length || 0;

export const GlobalTopActions = () => {
    const { user } = useAuth();
    const unreadCount = useBoardStore(selectUnreadCount);
    const loadNotifications = useBoardStore(state => state.loadNotifications);
    const navigateTo = useBoardStore(state => state.navigateTo);
    const markAllNotificationsAsRead = useBoardStore(state => state.markAllNotificationsAsRead);

    const { theme, toggleTheme } = useThemeStore();

    const [showNotifications, setShowNotifications] = useState(false);
    const notificationMenuRef = useRef<HTMLDivElement>(null);

    const notifications = useBoardStore(state => state.notifications || []);
    const recentNotifications = notifications.slice(0, 5);

    // New notifications are prepended (memberSlice.ts), so notifications[0] is
    // always the newest. Comparing its id across renders — rather than deriving
    // from unreadCount — tells a genuine new arrival apart from a read-count
    // decrease, which should never queue a toast.
    //
    // loadNotifications() is async, so the *first* real data is one render
    // behind mount (mount fires with notifications still empty, then the
    // fetch resolves and repopulates it) — that repopulation is not a real
    // arrival either. `initialLoadDone` only flips true once that fetch has
    // actually resolved, so both the empty-mount render and the fetch-resolved
    // render land before it's true and never queue a toast; only ids that show
    // up *after* that point count as arrivals.
    const latestNotificationId = notifications[0]?.id;
    const prevLatestIdRef = useRef<string | null>(null);
    const [toastQueue, setToastQueue] = useState<typeof notifications>([]);
    const [initialLoadDone, setInitialLoadDone] = useState(false);

    useEffect(() => {
        if (initialLoadDone && latestNotificationId && latestNotificationId !== prevLatestIdRef.current) {
            setToastQueue(prev => [...prev, notifications[0]].slice(-3));
        }
        prevLatestIdRef.current = latestNotificationId ?? null;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [latestNotificationId, initialLoadDone]);

    const removeToast = useCallback((id: string) => {
        setToastQueue(prev => prev.filter(n => n.id !== id));
    }, []);

    useEffect(() => {
        if (user?.id) {
            loadNotifications().finally(() => setInitialLoadDone(true));
        }
    }, [user?.id, loadNotifications]);

    // Close dropdowns when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (notificationMenuRef.current && !notificationMenuRef.current.contains(event.target as Node) && !(event.target as Element).closest('.notification-bell-btn')) {
                setShowNotifications(false);
            }
        };

        if (showNotifications) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showNotifications]);

    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Cloud Status Indicator */}
            <CloudStatus />

            <div style={{ width: '1px', height: '20px', backgroundColor: 'hsl(var(--color-border))', margin: '0 8px' }} />

            {/* Theme Toggle Button */}
            <button
                onClick={toggleTheme}
                className="theme-toggle-btn flex items-center justify-center w-9 h-9 rounded-full transition-colors hover:bg-[hsl(var(--color-bg-hover))] focus:outline-none"
                style={{
                    backgroundColor: 'transparent',
                    color: 'hsl(var(--color-text-secondary))',
                    border: 'none',
                    cursor: 'pointer'
                }}
                title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
            >
                {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
            </button>

            {/* Notification Bell */}
            <div style={{ display: 'flex', alignItems: 'center', position: 'relative' }} ref={notificationMenuRef}>
                <button
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="notification-bell-btn relative flex items-center justify-center w-9 h-9 rounded-full transition-colors hover:bg-[hsl(var(--color-bg-hover))] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    style={{
                        backgroundColor: showNotifications ? 'hsl(var(--color-bg-hover))' : 'transparent',
                        color: 'hsl(var(--color-text-primary))',
                        border: 'none',
                        cursor: 'pointer'
                    }}
                    title={unreadCount > 0 ? `${unreadCount} unread notifications` : "No new notifications"}
                >
                    <Bell size={20} />
                    {unreadCount > 0 && (
                        <>
                            {/* Ring that continuously expands out from the badge and fades,
                                looping for as long as anything is unread — stops the instant
                                this button/component unmounts the block below zero. */}
                            <motion.span
                                animate={{ scale: [1, 2.2], opacity: [0.55, 0] }}
                                transition={{ duration: 1.3, repeat: Infinity, ease: 'easeOut' }}
                                style={{
                                    position: 'absolute',
                                    top: '0px',
                                    right: '-2px',
                                    width: '20px',
                                    height: '20px',
                                    borderRadius: '50%',
                                    border: '2px solid #ff3b30',
                                    pointerEvents: 'none'
                                }}
                            />
                            <motion.div
                                animate={{ scale: [1, 1.18, 1] }}
                                transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
                                style={{
                                    position: 'absolute',
                                    top: '0px',
                                    right: '-2px',
                                    minWidth: '20px',
                                    height: '20px',
                                    padding: '0 4px',
                                    borderRadius: '999px',
                                    backgroundColor: '#ff3b30',
                                    color: 'white',
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    lineHeight: '1',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    border: '2px solid hsl(var(--color-bg-surface))',
                                    boxSizing: 'content-box',
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.25)'
                                }}
                            >
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </motion.div>
                        </>
                    )}
                </button>

                {/* Notification Popover */}
                {showNotifications && (
                    <div style={{
                        position: 'absolute',
                        top: '44px',
                        right: 0, // its right edge sits on the bell's: the page's rounded panel clips anything past it
                        width: 'min(360px, calc(100vw - 48px))',
                        backgroundColor: 'hsl(var(--color-bg-surface))', // Use surface color
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                        border: '1px solid hsl(var(--color-border))', // Use border color
                        zIndex: 1000,
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden'
                    }}>
                        <div style={{ padding: '12px 16px', borderBottom: '1px solid hsl(var(--color-border))', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 600, color: 'hsl(var(--color-text-primary))' }}>Notifications</span>
                            {unreadCount > 0 && <span style={{ fontSize: '12px', color: 'hsl(var(--color-text-secondary))' }}>{unreadCount} unread</span>}
                        </div>

                        <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                            {recentNotifications.length > 0 ? (
                                recentNotifications.map(notification => (
                                    <div key={notification.id} style={{ borderBottom: '1px solid hsl(var(--color-border))' }}>
                                        <NotificationItem notification={notification} onClose={() => setShowNotifications(false)} />
                                    </div>
                                ))
                            ) : (
                                <div style={{ padding: '24px', textAlign: 'center', color: 'hsl(var(--color-text-tertiary))', fontSize: '13px' }}>
                                    No notifications
                                </div>
                            )}
                        </div>

                        <div style={{ padding: '8px', borderTop: '1px solid hsl(var(--color-border))', backgroundColor: 'hsl(var(--color-bg-subtle))', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <button
                                onClick={() => {
                                    setShowNotifications(false);
                                    navigateTo('notifications');
                                }}
                                style={{
                                    flex: 1,
                                    padding: '8px',
                                    backgroundColor: 'transparent',
                                    border: 'none',
                                    color: 'hsl(var(--color-brand-primary))', // brand color
                                    fontSize: '13px',
                                    fontWeight: 500,
                                    cursor: 'pointer',
                                    borderRadius: '4px',
                                    textAlign: 'left'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--color-bg-hover))'}
                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                            >
                                See all notifications
                            </button>
                            {unreadCount > 0 && (
                                <button
                                    onClick={() => { void markAllNotificationsAsRead(); }}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        padding: '8px',
                                        backgroundColor: 'transparent',
                                        border: 'none',
                                        color: 'hsl(var(--color-text-secondary))',
                                        fontSize: '13px',
                                        fontWeight: 500,
                                        cursor: 'pointer',
                                        borderRadius: '4px',
                                        whiteSpace: 'nowrap'
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--color-bg-hover))'}
                                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                >
                                    <CheckCheck size={15} /> Mark all as read
                                </button>
                            )}
                        </div>
                    </div>
                )}

                <NotificationToastStack toasts={toastQueue} onRemove={removeToast} />
            </div>
        </div>
    );
};
