import { useState } from 'react';
import { createPortal } from 'react-dom';
import type { Column } from '../../types';
import { PRIORITY_LEVELS, priorityLevel } from '../../lib/priority';
import { tintLabel } from '../../lib/labelTint';

export interface CountPart {
    key: string;
    label: string;
    color: string;
    count: number;
}

/**
 * How many rows hold each status label, in the column's label order. The blank
 * "Default" label and an empty value both count as "not set", as their cells
 * read; a value no label matches is left out, as the status bar leaves it out.
 */
export const statusCounts = (column: Column, values: unknown[]): CountPart[] => {
    const counts = new Map<string, number>();
    values.forEach(v => {
        const key = v ? String(v) : 'default';
        counts.set(key, (counts.get(key) || 0) + 1);
    });
    const options = Array.isArray(column.options) ? column.options : [];
    let notSet = counts.get('default') || 0;
    const parts = options.flatMap(opt => {
        const count = (counts.get(opt.id) || 0) + (opt.label !== opt.id ? counts.get(opt.label) || 0 : 0);
        if (!count) return [];
        if (opt.label === 'Default') { notSet += count; return []; }
        return [{ key: opt.id, label: opt.label, color: opt.color, count }];
    });
    if (notSet) parts.push({ key: 'not-set', label: 'not set', color: '#c4c4c4', count: notSet });
    return parts;
};

/** How many rated rows are High, Medium and Low (src/lib/priority.ts). */
export const priorityCounts = (values: unknown[]): CountPart[] =>
    PRIORITY_LEVELS.map(level => ({
        key: level.id,
        label: level.label,
        color: level.color,
        count: values.filter(v => priorityLevel(v)?.id === level.id).length,
    })).filter(p => p.count > 0);

/**
 * NHG's summary under a group: a thin progress bar, one segment per status
 * sized by how many rows hold it, no words (user request 2-Dec-2026). Hovering
 * it lists every status with its total and share (instantly, unlike a title).
 * Saturday draws the plain status bar instead (desktop SummaryCell, phone
 * SummaryView). Kept under its old name: the formula summaries use it too.
 */
export const CountsText = ({ parts }: { parts: CountPart[] }) => {
    const [tip, setTip] = useState<{ x: number; y: number; below: boolean } | null>(null);
    if (parts.length === 0) return null;
    const total = parts.reduce((n, p) => n + p.count, 0);
    const all = parts.map(p => `${p.count} ${p.label}`).join(', ');
    const show = (e: React.MouseEvent<HTMLElement>) => {
        const r = e.currentTarget.getBoundingClientRect();
        // above the bar; below it when there is no room at the top of the window
        setTip({ x: r.left + r.width / 2, y: r.top < 170 ? r.bottom + 8 : r.top - 8, below: r.top < 170 });
    };
    return (
        <>
            <span className="nhg-summary-bar" role="img" aria-label={all} onMouseEnter={show} onMouseLeave={() => setTip(null)}>
                {parts.map(p => (
                    <span key={p.key} className="nhg-summary-seg" style={{ flexGrow: p.count, background: tintLabel(p.color) }} />
                ))}
            </span>
            {tip && createPortal(
                <div className={`nhg-summary-tip${tip.below ? ' is-below' : ''}`} style={{ left: tip.x, top: tip.y }} role="tooltip">
                    {parts.map(p => (
                        <div key={p.key} className="nhg-summary-tip__row">
                            <span className="nhg-summary-tip__dot" style={{ background: tintLabel(p.color) }} />
                            <span className="nhg-summary-tip__label">{p.label}</span>
                            <span className="nhg-summary-tip__num">{p.count}</span>
                            <span className="nhg-summary-tip__pct">{Math.round((p.count / total) * 100)}%</span>
                        </div>
                    ))}
                </div>,
                document.body
            )}
        </>
    );
};
