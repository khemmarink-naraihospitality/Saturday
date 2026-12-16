import { useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { LoaderIcon } from '../common/LoaderIcon';
import {
    LOADER_ICONS, resolveLoaderIcon, seasonalIcon, setLoaderChoice, useLoaderChoice,
    type LoaderChoice,
} from '../../lib/loaderIcon';

/** Admin › System Settings: which picture spins while the app loads. */
export const LoaderIconSettings = () => {
    const choice = useLoaderChoice();
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const now = LOADER_ICONS.find(i => i.id === seasonalIcon());
    const showing = LOADER_ICONS.find(i => i.id === resolveLoaderIcon(choice));

    const pick = async (next: LoaderChoice) => {
        if (next === choice || saving) return;
        const before = choice;
        setLoaderChoice(next);
        setSaving(true);
        setError(null);
        const { error: err } = await supabase.from('system_settings').upsert({
            key: 'loader_icon',
            value: next,
            description: 'Loading screen picture: auto, logo or a festival',
            updated_at: new Date().toISOString(),
        });
        setSaving(false);
        if (err) {
            setLoaderChoice(before);
            setError(`Could not save: ${err.message}`);
        }
    };

    const tile = (id: LoaderChoice, label: string, sub: string, picture: React.ReactNode) => {
        const selected = choice === id;
        return (
            <button
                key={id}
                type="button"
                onClick={() => pick(id)}
                aria-pressed={selected}
                style={{
                    position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
                    padding: '16px 10px 12px', borderRadius: '12px', cursor: 'pointer', textAlign: 'center',
                    border: selected ? '2px solid #16a34a' : '1px solid #cbd5e1',
                    background: selected ? 'rgba(22,163,74,0.07)' : 'transparent',
                    font: 'inherit', color: 'inherit',
                }}
            >
                {selected && (
                    <span style={{ position: 'absolute', top: 8, right: 8, width: 18, height: 18, borderRadius: 9, background: '#16a34a', color: '#fff', display: 'grid', placeItems: 'center' }}>
                        <Check size={12} strokeWidth={3} />
                    </span>
                )}
                <span style={{ height: 56, display: 'grid', placeItems: 'center' }}>{picture}</span>
                <span style={{ fontSize: '13px', fontWeight: 600 }}>{label}</span>
                <span style={{ fontSize: '11px', color: '#64748b', lineHeight: 1.3 }}>{sub}</span>
            </button>
        );
    };

    return (
        <div className="card-surface" style={{ padding: '24px', marginBottom: '24px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sparkles size={20} />
                Loading Screen Icon
            </h2>
            <p style={{ color: '#64748b', marginBottom: '20px', fontSize: '14px' }}>
                The picture that spins while the app loads, for everyone. Choose one by hand, or let it follow the calendar.
                {' '}Showing now: <strong>{showing?.label}</strong>.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '12px' }}>
                {tile('auto', 'Follow the calendar', `Today: ${now?.label ?? 'NHG logo'}`,
                    <Sparkles size={34} color="#a86315" />)}
                {LOADER_ICONS.map(i => tile(i.id, i.label, i.when, <LoaderIcon id={i.id} size={48} />))}
            </div>
            {error && <p role="alert" style={{ color: '#dc2626', fontSize: '13px', marginTop: '12px' }}>{error}</p>}
        </div>
    );
};
