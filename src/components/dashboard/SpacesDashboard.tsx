import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { DashboardTile, type TileSize } from './DashboardTile';
import { AlertTriangle, CheckCircle2, Clock3, ListChecks, Pencil } from 'lucide-react';
import { computeSpaceStats, initialsOf, type DashColumn, type DashItem, type SpaceStat } from '../../lib/spacesDashboard';
import { todayDay } from '../../lib/formula/engine';
import { useTerms } from '../../lib/terms';

/**
 * Where the blocks sit, per Space Folder (saved with the dashboard layout): board ids, 'timeline'
 * and 'activity', in order. Spans are in twelfths of the width; a layout saved when the grid had
 * six columns has no `cols` and is doubled when it is read (parseStoredLayout).
 */
export interface TileLayout { cols?: number; order: string[]; sizes: Record<string, TileSize> }

export const TIMELINE_TILE = 'timeline';
export const ACTIVITY_TILE = 'activity';
const CARD_SPAN = 3;         // of 12 columns: four Space cards a row
const TIMELINE_SPAN = 9;     // the Timeline with the feed beside it
const ACTIVITY_SPAN = 3;
const MIN_SPAN: Record<string, number> = { [TIMELINE_TILE]: 6, [ACTIVITY_TILE]: 3 };

/*
 * NHG's workspace dashboard (user request 18-Dec-2026, option "C" of three
 * mock-ups): the Space Folder read as its Spaces. Four totals, one card per
 * Space with its own progress, then the Timeline, and the activity feed down
 * the side. Saturday keeps the draggable widgets (WorkspaceDashboardPage).
 * Styles: src/styles/dashboard_spaces.css.
 */

// The brand label colours (Neon Green, Mellow Gold, Red Sun, Grey Concrete),
// fixed so a card reads the same in light and dark.
const DONE = '#397C49';
const ACTIVE = '#BD9A5F';
const STUCK = '#F26135';
const IDLE = '#B7B6AE';

const AVATAR_COLORS = ['#152A00', '#250719', '#A76400', '#397C49', '#7A6A12', '#5B3A47'];
const avatarColor = (id: string) => {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    return AVATAR_COLORS[h % AVATAR_COLORS.length];
};

const Ring = ({ percent }: { percent: number }) => {
    const size = 58, stroke = 7, r = (size - stroke) / 2, c = 2 * Math.PI * r;
    return (
        <svg className="sd-ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${percent}% done`}>
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity="0.14" strokeWidth={stroke} />
            {percent > 0 && (
                <circle
                    cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--sd-ring, #397C49)" strokeWidth={stroke} strokeLinecap="round"
                    strokeDasharray={`${(c * percent) / 100} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
            )}
            <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" className="sd-ring__text">{percent}%</text>
        </svg>
    );
};

const SpaceCard = ({ stat, alert, onOpen }: { stat: SpaceStat; alert: boolean; onOpen: () => void }) => {
    const t = useTerms();
    const seg = (n: number) => (stat.total > 0 ? (n / stat.total) * 100 : 0);
    const shown = stat.people.slice(0, 3);
    const more = stat.people.length - shown.length;
    return (
        <button type="button" className={`card-surface sd-card${alert ? ' is-alert' : ''}`} onClick={onOpen}>
            <span className="sd-card__top">
                <span className="sd-card__title">{stat.title}</span>
                <Ring percent={stat.donePercent} />
            </span>
            <span className="sd-card__sub">{`${stat.done} of ${stat.total} ${stat.total === 1 ? t.item : t.items} done`}</span>
            <span className="sd-bar" aria-hidden="true">
                <i style={{ width: `${seg(stat.done)}%`, background: DONE }} />
                <i style={{ width: `${seg(stat.active)}%`, background: ACTIVE }} />
                <i style={{ width: `${seg(stat.stuck)}%`, background: STUCK }} />
                <i style={{ width: `${seg(stat.notStarted)}%`, background: IDLE }} />
            </span>
            <span className="sd-card__foot">
                <span className="sd-avatars" aria-hidden="true">
                    {shown.map(p => <b key={p.id} title={p.name} style={{ background: avatarColor(p.id) }}>{initialsOf(p.name)}</b>)}
                    {more > 0 && <b className="sd-avatars__more">{`+${more}`}</b>}
                </span>
                {stat.stuck > 0
                    ? <span className="sd-tag sd-tag--stuck"><AlertTriangle size={12} />{`${stat.stuck} stuck`}</span>
                    : <span className="sd-tag">{stat.total === 0 ? 'No tasks yet' : 'On track'}</span>}
            </span>
        </button>
    );
};

/**
 * "{Space Folder} Dashboard" as the page's title. Owners and admins click it (or its pencil) to rename
 * the folder in place (the field holds the name alone): Enter or leaving the field saves, Escape puts it back.
 */
const FolderTitle = ({ title, canRename, onRename }: { title: string; canRename: boolean; onRename: (next: string) => Promise<void> }) => {
    const t = useTerms();
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(title);
    const [error, setError] = useState<string | null>(null);
    const input = useRef<HTMLInputElement | null>(null);
    useEffect(() => { if (!editing) setDraft(title); }, [title, editing]);
    useEffect(() => { if (editing) input.current?.select(); }, [editing]);

    const finish = async (save: boolean) => {
        setEditing(false);
        const next = draft.trim();
        if (!save || !next || next === title) { setDraft(title); return; }
        try {
            setError(null);
            await onRename(next);
        } catch {
            setError(`The ${t.workspace} could not be renamed.`);
        }
    };

    if (editing) {
        return (
            <input
                ref={input}
                className="sd__title sd__title-input"
                value={draft}
                maxLength={120}
                aria-label={`${t.Workspace} name`}
                onChange={e => setDraft(e.target.value)}
                onBlur={() => finish(true)}
                onKeyDown={e => {
                    if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); }
                    if (e.key === 'Escape') { e.preventDefault(); setDraft(title); setEditing(false); }
                }}
            />
        );
    }
    return (
        <>
            {canRename ? (
                <button type="button" className="sd__title sd__title-btn" onClick={() => setEditing(true)} title={`Rename ${t.workspace}`}>
                    <span>{`${title} Dashboard`}</span>
                    <Pencil size={16} className="sd__title-pencil" aria-hidden="true" />
                </button>
            ) : (
                <h2 className="sd__title">{`${title} Dashboard`}</h2>
            )}
            {error && <span className="sd__title-error" role="alert">{error}</span>}
        </>
    );
};

export const SpacesDashboard = ({ folderTitle, canRename, onRename, boards, items, columns, memberNames, isLoading, layout, onLayout, fixed, renderTimeline, activity, onOpenBoard }: {
    /** The Space Folder's name, the page's title. */
    folderTitle: string;
    canRename: boolean;
    onRename: (next: string) => Promise<void>;
    boards: { id: string; title: string }[];
    items: DashItem[];
    columns: DashColumn[];
    memberNames: Record<string, string>;
    isLoading: boolean;
    /** Saved order and sizes of the blocks; undefined until someone moves one. */
    layout: TileLayout | undefined;
    onLayout: (next: TileLayout) => void;
    /** The phone: no dragging or resizing. */
    fixed: boolean;
    /** The Timeline; `fill` once it has been given a height of its own. */
    renderTimeline: (fill: boolean) => ReactNode;
    activity: ReactNode;
    onOpenBoard: (boardId: string) => void;
}) => {
    const t = useTerms();
    const today = todayDay();
    const { spaces, totals } = useMemo(
        () => computeSpaceStats(boards, items, columns, id => memberNames[id] || 'Member', todayDay()),
        // eslint-disable-next-line react-hooks/exhaustive-deps -- `today` only changes at midnight; the page re-renders then anyway
        [boards, items, columns, memberNames, today]
    );

    // The Space that needs the most attention gets the dark card.
    const alertId = useMemo(() => {
        const worst = [...spaces].sort((a, b) => b.stuck - a.stuck)[0];
        return worst && worst.stuck > 0 ? worst.boardId : null;
    }, [spaces]);

    // Saved order first (minus Spaces that are gone), then Spaces it hasn't seen, the Timeline last by default.
    const order = useMemo(() => {
        const known = new Set([...boards.map(b => b.id), TIMELINE_TILE, ACTIVITY_TILE]);
        const saved = (layout?.order || []).filter(id => known.has(id));
        const rest = boards.map(b => b.id).filter(id => !saved.includes(id));
        const all = [...saved, ...rest];
        return [...all, ...[TIMELINE_TILE, ACTIVITY_TILE].filter(id => !all.includes(id))];
    }, [boards, layout]);
    const sizes = layout?.sizes || {};
    const save = (nextOrder: string[], nextSizes: Record<string, TileSize>) => onLayout({ cols: 12, order: nextOrder, sizes: nextSizes });

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );
    const onDragEnd = ({ active, over }: DragEndEvent) => {
        if (!over || active.id === over.id) return;
        save(arrayMove(order, order.indexOf(String(active.id)), order.indexOf(String(over.id))), sizes);
    };

    const spaceById = new Map(spaces.map(sp => [sp.boardId, sp]));

    const kpis = [
        { key: 'total', icon: <ListChecks size={18} />, value: totals.total, label: `Total ${t.items}`, tone: 'ink' },
        { key: 'done', icon: <CheckCircle2 size={18} />, value: `${totals.donePercent}%`, label: 'Done', tone: 'green' },
        { key: 'stuck', icon: <AlertTriangle size={18} />, value: totals.stuck, label: 'Stuck', tone: 'red' },
        { key: 'due', icon: <Clock3 size={18} />, value: totals.dueThisWeek, label: 'Due this week', tone: 'amber' },
    ];

    return (
        <div className="sd"><div className="sd__grid">
            <div className="sd__head">
                <FolderTitle title={folderTitle} canRename={canRename} onRename={onRename} />
                <span className="sd__count">{`${boards.length} ${boards.length === 1 ? t.board : t.boards}`}</span>
            </div>

            <div className="sd__kpis">
                {kpis.map(k => (
                    <div key={k.key} className="card-surface sd-kpi">
                        <span className={`sd-kpi__icon sd-kpi__icon--${k.tone}`} aria-hidden="true">{k.icon}</span>
                        <span className="sd-kpi__text">
                            <span className="sd-kpi__value">{isLoading ? '–' : k.value}</span>
                            <span className="sd-kpi__label">{k.label}</span>
                        </span>
                    </div>
                ))}
            </div>

            <DndContext sensors={fixed ? [] : sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                <SortableContext items={order} strategy={rectSortingStrategy}>
                    <div className="sd__tiles">
                        {boards.length === 0 && <div className="card-surface sd-empty">{`No ${t.boards} in this ${t.workspace} yet.`}</div>}
                        {order.map(id => {
                            const isTimeline = id === TIMELINE_TILE;
                            const isActivity = id === ACTIVITY_TILE;
                            const stat = spaceById.get(id);
                            if (!isTimeline && !isActivity && !stat) return null;
                            const size = sizes[id];
                            return (
                                <DashboardTile
                                    key={id}
                                    id={id}
                                    span={size?.span ?? (isTimeline ? TIMELINE_SPAN : isActivity ? ACTIVITY_SPAN : CARD_SPAN)}
                                    height={size?.height}
                                    heightIsMin={!isTimeline && !isActivity}
                                    minSpan={MIN_SPAN[id] ?? 3}
                                    className={isTimeline ? 'sd-tile--timeline' : isActivity ? `sd-tile--activity${size?.height ? ' has-height' : ''}` : undefined}
                                    fixed={fixed}
                                    onResize={next => save(order, { ...sizes, [id]: next })}
                                >
                                    {isTimeline
                                        ? renderTimeline(!!size?.height)
                                        : isActivity
                                            ? (
                                                <aside className="card-surface sd__rail">
                                                    <h3 className="sd__rail-title">Activity</h3>
                                                    <div className="sd__rail-body">{activity}</div>
                                                </aside>
                                            )
                                            : <SpaceCard stat={stat!} alert={id === alertId} onOpen={() => onOpenBoard(id)} />}
                                </DashboardTile>
                            );
                        })}
                    </div>
                </SortableContext>
            </DndContext>

        </div></div>
    );
};
