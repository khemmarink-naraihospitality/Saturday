import { LoaderIcon } from './LoaderIcon';
import { resolveLoaderIcon, useLoaderChoice } from '../../lib/loaderIcon';

export const LoadingScreen = ({ message }: { message?: string }) => {
    // Admin › System Settings picks the picture; "auto" follows the calendar
    const icon = resolveLoaderIcon(useLoaderChoice());
    return (
        <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'hsl(var(--color-bg-base))', flexDirection: 'column', gap: '16px' }}>
            <div style={{ perspective: '400px' }}>
                <div className="logo-spin" style={{ width: '48px', height: '48px' }}>
                    <LoaderIcon id={icon} />
                </div>
            </div>
            {message && <span style={{ color: 'hsl(var(--color-text-secondary))', fontSize: '14px' }}>{message}</span>}
            <style>{`
                @keyframes logo-spin { to { transform: rotateY(360deg); } }
                .logo-spin { animation: logo-spin 1.2s linear infinite; }
                @media (prefers-reduced-motion: reduce) { .logo-spin { animation-duration: 4s; } }
            `}</style>
        </div>
    );
};
