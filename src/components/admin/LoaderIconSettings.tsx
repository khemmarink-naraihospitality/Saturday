import { useEffect, useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { LoaderIcon } from '../common/LoaderIcon';
import {
    DEFAULT_SCHEDULE, LOADER_ICONS, normalizeSchedule, seasonalIcon, setLoaderChoice, setLoaderSchedule,
    useLoaderState, type DayRange, type LoaderChoice, type LoaderIconId, type LoaderSchedule,
} from '../../lib/loaderIcon';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS_IN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const labelOf = (id: LoaderIconId) => LOADER_ICONS.find(i => i.id === id)?.label ?? '';
const pad = (n: number) => String(n).padStart(2, '0');
const nice = (md: string) => `${Number(md.slice(3))} ${MONTHS[Number(md.slice(0, 2)) - 1]}`;

type RangeId = 'christmas' | 'newyear' | 'valentine' | 'songkran' | 'halloween' | 'loy_krathong';
const RANGE_ROWS: { id: RangeId; note?: string }[] = [
    { id: 'christmas' }, { id: 'newyear', note: 'May run over the new year, e.g. 27 Dec to 3 Jan.' },
    { id: 'valentine' }, { id: 'songkran' }, { id: 'halloween' },
    { id: 'loy_krathong', note: 'Its date moves every year: switch it on and set it when it is near.' },
];

const selectStyle: React.CSSProperties = {
    padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', background: 'transparent', color: 'inherit',
};

const MonthDay = ({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) => {
    const month = Number(value.slice(0, 2)), day = Number(value.slice(3));
    const fix = (m: number, d: number) => `${pad(m)}-${pad(Math.min(d, DAYS_IN[m - 1]))}`;
    return (
        <span style={{ display: 'inline-flex', gap: '4px' }}>
            <select aria-label={`${label} day`} style={selectStyle} value={day} onChange={e => onChange(fix(month, Number(e.target.value)))}>
                {Array.from({ length: DAYS_IN[month - 1] }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
            </select>
            <select aria-label={`${label} month`} style={selectStyle} value={month} onChange={e => onChange(fix(Number(e.target.value), day))}>
                {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
        </span>
    );
};

/** Admin › System Settings: which picture spins while the app loads, and when "auto" shows each festival. */
export const LoaderIconSettings = () => {
    const { choice, schedule: saved } = useLoaderState();
    const [draft, setDraft] = useState<LoaderSchedule>(saved);
    const [saving, setSaving] = useState(false);
    const [savedNote, setSavedNote] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // The stored dates arrive after the page opens
    const savedKey = JSON.stringify(saved);
    useEffect(() => { setDraft(saved); }, [savedKey]); // eslint-disable-line react-hooks/exhaustive-deps

    const dirty = JSON.stringify(normalizeSchedule(draft)) !== savedKey;
    const todayAuto = seasonalIcon(new Date(), normalizeSchedule(draft));
    const showing = choice === 'auto' ? seasonalIcon(new Date(), saved) : choice;

    const write = async (key: string, value: unknown, description: string) => {
        setError(null);
        const { error: err } = await supabase.from('system_settings').upsert({ key, value, description, updated_at: new Date().toISOString() });
        if (err) setError(`Could not save: ${err.message}`);
        return !err;
    };

    const pick = async (next: LoaderChoice) => {
        if (next === choice) return;
        const before = choice;
        setLoaderChoice(next);
        if (!(await write('loader_icon', next, 'Loading screen picture: auto, logo or a festival'))) setLoaderChoice(before);
    };

    const saveDates = async () => {
        setSaving(true);
        const next = normalizeSchedule(draft);
        if (await write('loader_icon_schedule', next, 'Dates when the loading screen picture follows the calendar')) {
            setLoaderSchedule(next);
            setSavedNote(true);
            setTimeout(() => setSavedNote(false), 2500);
        }
        setSaving(false);
    };

    const setRange = (id: RangeId, r: DayRange | null) => setDraft(d => ({ ...d, [id]: r }));

    const summary = (id: LoaderIconId): string => {
        if (id === 'logo') return 'The usual mark';
        if (id === 'chinese_new_year') {
            const c = saved.chinese_new_year;
            return c ? `${c.before} days before to ${c.after} after` : 'Not shown by the calendar';
        }
        const r = saved[id as RangeId];
        return r ? `${nice(r.from)} – ${nice(r.to)}` : 'Not shown by the calendar';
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

    const cny = draft.chinese_new_year;
    const rowStyle: React.CSSProperties = { display: 'grid', gridTemplateColumns: '28px 190px 1fr', alignItems: 'center', gap: '10px', padding: '10px 0', borderTop: '1px solid #e2e8f0' };

    return (
        <div className="card-surface" style={{ padding: '24px', marginBottom: '24px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sparkles size={20} />
                Loading Screen Icon
            </h2>
            <p style={{ color: '#64748b', marginBottom: '20px', fontSize: '14px' }}>
                The picture that spins while the app loads, for everyone. Choose one by hand, or let it follow the calendar.
                {' '}Showing now: <strong>{labelOf(showing)}</strong>.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '12px' }}>
                {tile('auto', 'Follow the calendar', `Today: ${labelOf(seasonalIcon(new Date(), saved))}`,
                    <Sparkles size={34} color="#a86315" />)}
                {LOADER_ICONS.map(i => tile(i.id, i.label, summary(i.id), <LoaderIcon id={i.id} size={48} />))}
            </div>

            <h3 style={{ fontSize: '15px', fontWeight: 600, margin: '28px 0 4px' }}>Calendar dates</h3>
            <p style={{ color: '#64748b', marginBottom: '12px', fontSize: '13px' }}>
                Used by "Follow the calendar". Each range repeats every year. Outside all of them the NHG logo shows.
                {' '}With these dates, today would show <strong>{labelOf(todayAuto)}</strong>.
            </p>
            <div>
                {RANGE_ROWS.map(({ id, note }) => {
                    const r = draft[id];
                    return (
                        <div key={id} style={rowStyle}>
                            <input type="checkbox" aria-label={`Show ${labelOf(id)}`} checked={!!r}
                                onChange={e => setRange(id, e.target.checked ? (DEFAULT_SCHEDULE[id] ?? { from: '11-01', to: '11-30' }) : null)} />
                            <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 500 }}>
                                <LoaderIcon id={id} size={22} />{labelOf(id)}
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '13px' }}>
                                {r ? (
                                    <>
                                        <span style={{ color: '#64748b' }}>From</span>
                                        <MonthDay label={`${labelOf(id)} from`} value={r.from} onChange={v => setRange(id, { ...r, from: v })} />
                                        <span style={{ color: '#64748b' }}>to</span>
                                        <MonthDay label={`${labelOf(id)} to`} value={r.to} onChange={v => setRange(id, { ...r, to: v })} />
                                    </>
                                ) : <span style={{ color: '#94a3b8' }}>Off{note ? ` · ${note}` : ''}</span>}
                            </span>
                        </div>
                    );
                })}
                <div style={rowStyle}>
                    <input type="checkbox" aria-label="Show Chinese New Year lantern" checked={!!cny}
                        onChange={e => setDraft(d => ({ ...d, chinese_new_year: e.target.checked ? DEFAULT_SCHEDULE.chinese_new_year : null }))} />
                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 500 }}>
                        <LoaderIcon id="chinese_new_year" size={22} />Chinese New Year lantern
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '13px' }}>
                        {cny ? (
                            <>
                                <input type="number" min={0} max={30} aria-label="Days before Chinese New Year" style={{ ...selectStyle, width: '64px' }}
                                    value={cny.before} onChange={e => setDraft(d => ({ ...d, chinese_new_year: { before: Number(e.target.value), after: cny.after } }))} />
                                <span style={{ color: '#64748b' }}>days before the day, and</span>
                                <input type="number" min={0} max={30} aria-label="Days after Chinese New Year" style={{ ...selectStyle, width: '64px' }}
                                    value={cny.after} onChange={e => setDraft(d => ({ ...d, chinese_new_year: { before: cny.before, after: Number(e.target.value) } }))} />
                                <span style={{ color: '#64748b' }}>days after. The day itself follows the lunar calendar.</span>
                            </>
                        ) : <span style={{ color: '#94a3b8' }}>Off</span>}
                    </span>
                </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '16px' }}>
                <button type="button" disabled={!dirty || saving} onClick={saveDates}
                    style={{ padding: '9px 16px', borderRadius: '6px', border: 'none', background: dirty ? '#16a34a' : '#cbd5e1', color: '#fff', fontWeight: 600, fontSize: '13px', cursor: dirty ? 'pointer' : 'not-allowed' }}>
                    {saving ? 'Saving…' : 'Save dates'}
                </button>
                <button type="button" onClick={() => setDraft(normalizeSchedule(null))}
                    style={{ padding: '9px 14px', borderRadius: '6px', border: '1px solid #cbd5e1', background: 'transparent', color: 'inherit', fontSize: '13px', cursor: 'pointer' }}>
                    Reset to usual dates
                </button>
                {savedNote && <span style={{ color: '#16a34a', fontSize: '13px', fontWeight: 500 }}>Saved</span>}
            </div>
            {error && <p role="alert" style={{ color: '#dc2626', fontSize: '13px', marginTop: '12px' }}>{error}</p>}
        </div>
    );
};
