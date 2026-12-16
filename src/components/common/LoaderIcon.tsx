import type { LoaderIconId } from '../../lib/loaderIcon';

/** The loading screen's pictures, drawn in code at 48 × 48 so they stay sharp at any size. */
export const LoaderIcon = ({ id, size = 48 }: { id: LoaderIconId; size?: number }) => {
    if (id === 'logo') {
        return <img src="/logo-n.png" alt="Loading" style={{ width: size, height: size, objectFit: 'contain' }} />;
    }
    return (
        <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Loading" style={{ display: 'block' }}>
            {PICTURES[id]}
        </svg>
    );
};

const PICTURES: Record<Exclude<LoaderIconId, 'logo'>, JSX.Element> = {
    christmas: (
        <>
            <rect x="21" y="38" width="6" height="7" rx="1" fill="#7a4a21" />
            <path d="M24 13 L36 26 H12 Z" fill="#1f7a3a" />
            <path d="M24 19 L38 33 H10 Z" fill="#2a9147" />
            <path d="M24 26 L40 41 H8 Z" fill="#1f7a3a" />
            <path d="M24 4.5 l1.9 4 4.3.5 -3.2 3 .9 4.3 -3.9-2.2 -3.9 2.2 .9-4.3 -3.2-3 4.3-.5z" fill="#f5c542" />
            <circle cx="20" cy="26" r="1.9" fill="#e23b3b" />
            <circle cx="29" cy="31" r="1.9" fill="#f5c542" />
            <circle cx="17" cy="36" r="1.9" fill="#f5c542" />
            <circle cx="31" cy="38" r="1.9" fill="#e23b3b" />
            <circle cx="24" cy="34" r="1.6" fill="#e23b3b" />
        </>
    ),
    newyear: (
        <>
            <g stroke="#f5c542" strokeWidth="2" strokeLinecap="round">
                <path d="M24 6v8M24 34v8M6 24h8M34 24h8M11.3 11.3l5.7 5.7M31 31l5.7 5.7M36.7 11.3L31 17M17 31l-5.7 5.7" />
            </g>
            <circle cx="24" cy="24" r="3.5" fill="#e23b3b" />
            <circle cx="9" cy="9" r="2" fill="#e23b3b" /><circle cx="40" cy="8" r="1.6" fill="#7cc4ff" />
            <circle cx="41" cy="40" r="2" fill="#f5c542" /><circle cx="8" cy="40" r="1.6" fill="#7cc4ff" />
        </>
    ),
    valentine: (
        <path d="M24 41 C8 29 5 20 9 14 C13 8 21 9 24 16 C27 9 35 8 39 14 C43 20 40 29 24 41Z" fill="#e0457b" />
    ),
    chinese_new_year: (
        <>
            <rect x="22" y="3" width="4" height="5" fill="#f5c542" />
            <rect x="15" y="8" width="18" height="4" rx="1.5" fill="#f5c542" />
            <ellipse cx="24" cy="24" rx="15" ry="13" fill="#d62828" />
            <path d="M24 11 C18 16 18 32 24 37 C30 32 30 16 24 11Z" fill="none" stroke="#f5c542" strokeWidth="1.4" />
            <rect x="15" y="35" width="18" height="4" rx="1.5" fill="#f5c542" />
            <path d="M24 39v6M20 39v5M28 39v5" stroke="#f5c542" strokeWidth="1.6" strokeLinecap="round" />
        </>
    ),
    songkran: (
        <>
            <path d="M24 5 C24 5 11 19 11 28 a13 13 0 0 0 26 0 C37 19 24 5 24 5Z" fill="#3aa0e8" />
            <path d="M18 29 a6 6 0 0 0 5 6" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity=".7" />
            <circle cx="39" cy="12" r="2" fill="#7cc4ff" /><circle cx="8" cy="14" r="1.6" fill="#7cc4ff" />
        </>
    ),
    loy_krathong: (
        <>
            <path d="M24 8c2.2 2.6 2.2 5 0 7-2.2-2-2.2-4.4 0-7Z" fill="#f5a623" />
            <rect x="23.2" y="14" width="1.6" height="7" fill="#f4ead2" />
            <path d="M24 38 C10 38 5 30 5 27 C12 27 17 30 24 38Z" fill="#f08fb8" />
            <path d="M24 38 C38 38 43 30 43 27 C36 27 31 30 24 38Z" fill="#f08fb8" />
            <path d="M24 38 C14 33 14 24 24 20 C34 24 34 33 24 38Z" fill="#f7b6d2" />
            <path d="M5 42c5 3 9 3 14 0s9-3 14 0 9 3 10 0" fill="none" stroke="#3aa0e8" strokeWidth="2" strokeLinecap="round" />
        </>
    ),
    halloween: (
        <>
            <path d="M24 12c0-4 2-6 5-7" fill="none" stroke="#3b7d2a" strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="24" cy="28" rx="18" ry="15" fill="#f08a1c" />
            <path d="M24 13 C16 19 16 37 24 43 C32 37 32 19 24 13Z" fill="#d96f08" opacity=".55" />
            <path d="M13 24l6 5-7 1Z M35 24l-6 5 7 1Z" fill="#2a1a06" />
            <path d="M15 36c3 3 15 3 18 0l-3-3-3 2-3-2-3 2-3-2Z" fill="#2a1a06" />
        </>
    ),
};
