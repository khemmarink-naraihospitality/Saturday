import { LoaderIconSettings } from '../components/admin/LoaderIconSettings';
import { useState, useEffect } from 'react';
import { useUserStore } from '../store/useUserStore';
import { useBoardStore } from '../store/useBoardStore';
import { supabase } from '../lib/supabase';
import { useNewUi } from '../lib/brand';
import {
    LayoutDashboard, Users, Settings,
    ShieldCheck, Activity, ArrowLeft, Building2, Trello, Download, Upload, Mail, Palette, Sparkles, CalendarClock, Trash2, KeyRound
} from 'lucide-react';
import { UserTable } from '../components/admin/UserTable';
import { WorkspaceTable } from '../components/admin/WorkspaceTable';
import { BoardTable } from '../components/admin/BoardTable';
import { ActivityLogs } from '../components/admin/ActivityLogs';
import { DailyActiveUsersChart } from '../components/admin/DailyActiveUsersChart';
import { BasicStatsCards } from '../components/admin/BasicStatsCards';
import { ActivityLeaderboards } from '../components/admin/ActivityLeaderboards';
import { EmailSettings } from '../components/admin/EmailSettings';
import { StatusMappingSettings } from '../components/admin/StatusMappingSettings';
import { DueDateReminderSettings } from '../components/admin/DueDateReminderSettings';
import { AISettings } from '../components/admin/AISettings';
import { clearAdminTab, peekAdminTab } from '../lib/adminTab';
import { TrashManagement } from '../components/admin/TrashManagement';
import { ApiKeys } from '../components/admin/ApiKeys';

const ADMIN_TABS = ['dashboard', 'users', 'workspaces', 'boards', 'trash', 'email_templates', 'status_mapping', 'due_date_reminders', 'settings', 'ai_settings', 'api_keys'] as const;
type AdminTab = typeof ADMIN_TABS[number];

export const AdminPage = () => {
    const { currentUser } = useUserStore();
    const { navigateTo } = useBoardStore();
    const newUi = useNewUi();
    const [activeTab, setActiveTab] = useState<AdminTab>(() => {
        const asked = peekAdminTab();
        return (ADMIN_TABS as readonly string[]).includes(asked ?? '') ? asked as AdminTab : 'dashboard';
    });
    useEffect(clearAdminTab, []);

    // Real Stats State
    const [stats, setStats] = useState([
        { label: 'Total Users', value: '-', icon: Users, color: '#6366f1' },
        { label: 'Active Space Folders', value: '-', icon: LayoutDashboard, color: '#10b981' },
        { label: 'System Health', value: '100%', icon: Activity, color: '#f59e0b' },
    ]);

    useEffect(() => {
        const fetchStats = async () => {
            // Two independent counts: ask for both at once rather than one after the other.
            const [{ count: userCount }, { count: workspaceCount }] = await Promise.all([
                supabase.from('profiles').select('*', { count: 'exact', head: true }),
                supabase.from('workspaces').select('*', { count: 'exact', head: true })
            ]);

            setStats([
                { label: 'Total Users', value: userCount?.toString() || '0', icon: Users, color: '#6366f1' },
                { label: 'Active Space Folders', value: workspaceCount?.toString() || '0', icon: LayoutDashboard, color: '#10b981' },
                { label: 'System Health', value: '100%', icon: Activity, color: '#f59e0b' },
            ]);
        };

        if (activeTab === 'dashboard') {
            fetchStats();
        }
    }, [activeTab]);

    if (currentUser.system_role !== 'super_admin' && currentUser.system_role !== 'it_admin') {
        return (
            <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '16px' }}>
                <ShieldCheck size={48} color="#ef4444" />
                <h2>Access Denied</h2>
                <p>You do not have permission to access the System Administration Console.</p>
                <button onClick={() => navigateTo('home')}>Go Home</button>
            </div>
        );
    }

    return (
        <div className="admin-console" style={{ display: 'flex', height: '100vh', backgroundColor: '#f8fafc', fontFamily: 'Inter, sans-serif' }}>
            {/* Sidebar */}
            <aside style={{
                width: '260px',
                backgroundColor: '#1e293b',
                color: 'white',
                display: 'flex',
                flexDirection: 'column',
                padding: '24px 0'
            }}>
                <div style={{ padding: '0 24px', marginBottom: '32px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '32px', height: '32px', background: 'linear-gradient(160deg, #818cf8, #4f46e5)', borderRadius: '28%', boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 6px 14px -6px rgba(79, 70, 229, 0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <ShieldCheck size={20} color="white" />
                        </div>
                        <span className="admin-brand" style={{ fontSize: '16px', fontWeight: 600, letterSpacing: '0.5px' }}>{newUi ? 'Admin Console' : 'ADMIN CONSOLE'}</span>
                    </div>
                    <div style={{ marginTop: '8px', fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px' }}>
                        Super Admin Access
                    </div>
                </div>

                <nav style={{ flex: 1 }}>
                    {[
                        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                        { id: 'users', label: 'User Management', icon: Users },
                        { id: 'workspaces', label: 'Space Folders', icon: Building2 },
                        { id: 'boards', label: 'Spaces', icon: Trello },
                        { id: 'trash', label: 'Trash', icon: Trash2 },
                        { id: 'email_templates', label: 'Email & SMTP', icon: Mail },
                        { id: 'status_mapping', label: 'Status Mapping', icon: Palette },
                        { id: 'due_date_reminders', label: 'Due Date Reminders', icon: CalendarClock },
                        { id: 'settings', label: 'System Settings', icon: Settings },
                        { id: 'ai_settings', label: 'AI Settings', icon: Sparkles },
                        { id: 'api_keys', label: 'API Keys', icon: KeyRound },
                    ].map((item) => (
                        <div
                            key={item.id}
                            onClick={() => setActiveTab(item.id as any)}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                padding: '12px 24px',
                                cursor: 'pointer',
                                backgroundColor: activeTab === item.id ? '#334155' : 'transparent',
                                color: activeTab === item.id ? 'white' : '#cbd5e1',
                                borderLeft: activeTab === item.id ? '3px solid #6366f1' : '3px solid transparent',
                                transition: 'all 0.2s'
                            }}
                        >
                            <item.icon size={18} />
                            <span style={{ fontSize: '14px', fontWeight: 500 }}>{item.label}</span>
                        </div>
                    ))}
                </nav>

                <div style={{ padding: '0 24px', borderTop: '1px solid #334155', paddingTop: '16px' }}>
                    <div
                        onClick={() => navigateTo('home')}
                        style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#94a3b8', cursor: 'pointer', fontSize: '13px' }}
                    >
                        <ArrowLeft size={16} />
                        {newUi ? 'Back to NHG WorkSpace' : 'Back to NHG Saturday.com'}
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            {/* The top padding sits on the header rather than here, so a table header that
                sticks while this scrolls (User Management) sticks flush at the top; the bottom
                leaves room for the page bar to scroll clear of the Contact support button. */}
            <main style={{ flex: 1, overflow: 'auto', padding: '0 48px 104px' }}>
                <header style={{ paddingTop: '32px', marginBottom: '32px' }}>
                    <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a' }}>
                        {activeTab === 'dashboard' ? 'Overview' : activeTab === 'users' ? 'User Management' : activeTab === 'workspaces' ? 'Space Folder Management' : activeTab === 'boards' ? 'Space Management' : activeTab === 'trash' ? 'Trash' : activeTab === 'email_templates' ? 'Email Settings' : activeTab === 'status_mapping' ? 'Status Mapping' : activeTab === 'due_date_reminders' ? 'Due Date Reminders' : activeTab === 'ai_settings' ? 'AI Settings' : activeTab === 'api_keys' ? 'API Keys' : 'Settings'}
                    </h1>
                    <p style={{ color: '#64748b', marginTop: '8px' }}>
                        Welcome back, {currentUser.name}. managing system as {currentUser.system_role}.
                    </p>
                </header>

                {activeTab === 'dashboard' && (
                    <div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px', marginBottom: '24px' }}>
                            {stats.map((stat, i) => (
                                <div key={i} className="card-surface" style={{
                                    padding: '24px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '20px'
                                }}>
                                    <div className="admin-tile" style={{ width: '48px', height: '48px', '--tile-color': stat.color } as React.CSSProperties}>
                                        <stat.icon size={24} />
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '14px', color: '#64748b', fontWeight: 500 }}>{stat.label}</div>
                                        <div style={{ fontSize: '24px', color: '#0f172a', fontWeight: 700, marginTop: '4px' }}>{stat.value}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <BasicStatsCards />

                        <DailyActiveUsersChart />

                        <ActivityLeaderboards />

                        <ActivityLogs />
                    </div>
                )}

                {activeTab === 'users' && (
                    <UserTable />
                )}

                {activeTab === 'workspaces' && (
                    <div style={{ height: '600px' }}>
                        <WorkspaceTable />
                    </div>
                )}

                {activeTab === 'boards' && (
                    <div style={{ height: '600px' }}>
                        <BoardTable />
                    </div>
                )}

                {activeTab === 'trash' && (
                    <TrashManagement />
                )}

                {activeTab === 'email_templates' && (
                    <EmailSettings />
                )}

                {activeTab === 'status_mapping' && (
                    <StatusMappingSettings />
                )}

                {activeTab === 'due_date_reminders' && (
                    <DueDateReminderSettings />
                )}

                {activeTab === 'ai_settings' && (
                    <AISettings />
                )}

                {activeTab === 'api_keys' && (
                    <ApiKeys />
                )}

                {activeTab === 'settings' && (
                    <div style={{ maxWidth: '800px' }}>
                        <LoaderIconSettings />
                        <div className="card-surface" style={{ padding: '24px', marginBottom: '24px' }}>
                            <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Settings size={20} />
                                System Backup & Restore
                            </h2>
                            <p style={{ color: '#64748b', marginBottom: '24px', fontSize: '14px' }}>
                                Manage full system backups. Regular backups are recommended before major updates.
                            </p>

                            <div style={{ display: 'flex', gap: '16px' }}>
                                <button
                                    onClick={() => {
                                        import('../services/backupService').then(({ backupService }) => {
                                            backupService.exportSystem();
                                        });
                                    }}
                                    style={{
                                        display: 'flex', alignItems: 'center', gap: '8px',
                                        padding: '10px 16px',
                                        backgroundColor: '#f8fafc',
                                        border: '1px solid #cbd5e1',
                                        borderRadius: '6px',
                                        color: '#0f172a',
                                        fontWeight: 500,
                                        cursor: 'pointer',
                                        fontSize: '14px'
                                    }}
                                >
                                    <Download size={16} />
                                    Export All Data (JSON)
                                </button>

                                {/* Placeholder for System Import - To be implemented safely */}
                                <button
                                    onClick={() => alert('System Restore is not yet fully implemented for safety reasons.')}
                                    style={{
                                        display: 'flex', alignItems: 'center', gap: '8px',
                                        padding: '10px 16px',
                                        backgroundColor: '#f8fafc',
                                        border: '1px solid #cbd5e1',
                                        borderRadius: '6px',
                                        color: '#94a3b8',
                                        fontWeight: 500,
                                        cursor: 'not-allowed',
                                        fontSize: '14px'
                                    }}
                                    title="Coming Soon"
                                >
                                    <Upload size={16} />
                                    Import System Data
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
