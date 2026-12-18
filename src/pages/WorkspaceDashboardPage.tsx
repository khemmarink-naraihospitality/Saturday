import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ActivityLogItem, type ActivityLog } from '../components/common/ActivityLogList';
import { buildCatCushions, NO_STATUS_KEY, NEUTRAL_CUSHION_COLOR, type CatFarmGroup } from '../lib/catFarmLayout';
import { useBoardStore } from '../store/useBoardStore';
import { BarChart2, BarChart3, BatteryMedium, ChevronDown, Clock, Filter, GripVertical } from 'lucide-react';
import { 
    DndContext, 
    closestCenter, 
    KeyboardSensor, 
    PointerSensor, 
    useSensor, 
    useSensors, 
    DragOverlay,
    type DragEndEvent
} from '@dnd-kit/core';
import { 
    arrayMove, 
    SortableContext, 
    sortableKeyboardCoordinates, 
    useSortable,
    rectSortingStrategy
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { supabase } from '../lib/supabase';
import { useTerms } from '../lib/terms';
import { WorkspaceTimeline } from '../components/dashboard/WorkspaceTimeline';
import { SpacesDashboard, type TileLayout } from '../components/dashboard/SpacesDashboard';
import { useNewUi } from '../lib/brand';
import { useUserStore } from '../store/useUserStore';
import { workspaceRole } from '../mobile/screens/data';
import { useIsMobile } from '../hooks/useIsMobile';
import { fetchAllRows } from '../lib/fetchAllRows';
import { tintLabel } from '../lib/labelTint';

const SvgCat = ({ size, color, pose = 'walk' }: { size: number, color: string, pose?: string }) => {
    const isWalking = pose === 'walk';
    const isSleeping = pose === 'sleep';
    const isSitting = pose === 'sit';

    return (
        <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={`cute-anim-cat ${pose}`}>
            {/* Tail */}
            <path className="cat-tail" d="M 75 45 C 95 30, 95 60, 85 70" stroke={color} strokeWidth="8" strokeLinecap="round" fill="none" style={{ transformOrigin: '75px 45px' }} />
            
            {/* Back Legs */}
            <g className={`cat-leg back-leg ${isWalking ? 'wiggle' : ''} ${isSitting ? 'sitting' : ''}`} style={{ transformOrigin: '65px 75px' }}>
                <rect x="60" y={isSitting ? 75 : 70} width="12" height={isSitting ? 12 : 18} rx="6" fill={color} opacity="0.8" />
                <path d="M 60 85 Q 66 88, 72 85" stroke="rgba(0,0,0,0.1)" strokeWidth="2" fill="none" />
            </g>
            <g className={`cat-leg front-leg ${isWalking ? 'wiggle-alt' : ''} ${isSitting ? 'sitting' : ''}`} style={{ transformOrigin: '35px 75px' }}>
                <rect x="30" y={isSitting ? 75 : 70} width="12" height={isSitting ? 12 : 18} rx="6" fill={color} opacity="0.8" />
                <path d="M 30 85 Q 36 88, 42 85" stroke="rgba(0,0,0,0.1)" strokeWidth="2" fill="none" />
            </g>

            {/* Body */}
            <rect x="25" y={isSitting ? 30 : 35} width="55" height={isSitting ? 50 : 45} rx="22" fill={color} />
            
            {/* Front Legs (closest to viewer) */}
            <g className={`cat-leg front-leg-alt ${isWalking ? 'wiggle' : ''}`} style={{ transformOrigin: '45px 75px' }}>
                <rect x="40" y={isSitting ? 77 : 72} width="14" height={isSitting ? 15 : 20} rx="7" fill={color} />
                <path d="M 40 88 Q 47 91, 54 88" stroke="rgba(0,0,0,0.1)" strokeWidth="2" fill="none" />
            </g>
            <g className={`cat-leg back-leg-alt ${isWalking ? 'wiggle-alt' : ''}`} style={{ transformOrigin: '55px 75px' }}>
                <rect x="50" y={isSitting ? 77 : 72} width="14" height={isSitting ? 15 : 20} rx="7" fill={color} />
                <path d="M 50 88 Q 57 91, 64 88" stroke="rgba(0,0,0,0.1)" strokeWidth="2" fill="none" />
            </g>

            {/* Head */}
            <circle cx="35" cy={isSitting ? 33 : 38} r="22" fill={color} />
            
            {/* Ears */}
            <path d={`M 18 ${isSitting ? 19 : 24} L 14 ${isSitting ? 1 : 6} L 28 ${isSitting ? 13 : 18}`} fill={color} />
            <path d={`M 42 ${isSitting ? 13 : 18} L 56 ${isSitting ? 1 : 6} L 52 ${isSitting ? 22 : 24}`} fill={color} />
            
            {/* Inner Ears */}
            <path d={`M 20 ${isSitting ? 17: 22} L 17 ${isSitting ? 7 : 12} L 25 ${isSitting ? 13 : 18}`} fill="#ffd1dc" />
            <path d={`M 45 ${isSitting ? 13: 18} L 53 ${isSitting ? 7 : 12} L 50 ${isSitting ? 17 : 22}`} fill="#ffd1dc" />

            {/* Eyes */}
            <g className="cat-eyes">
                {isSleeping ? (
                    <>
                        <path d="M 22 38 Q 26 42, 30 38" stroke="#1e1e1e" strokeWidth="2" strokeLinecap="round" fill="none" />
                        <path d="M 40 38 Q 44 42, 48 38" stroke="#1e1e1e" strokeWidth="2" strokeLinecap="round" fill="none" />
                    </>
                ) : (
                    <>
                        <circle cx="26" cy={isSitting ? 35 : 38} r="5" fill="#1e1e1e" />
                        <circle cx="44" cy={isSitting ? 35 : 38} r="5" fill="#1e1e1e" />
                        {/* Highlights */}
                        <circle cx="24" cy={isSitting ? 33 : 36} r="2" fill="#fff" />
                        <circle cx="42" cy={isSitting ? 33 : 36} r="2" fill="#fff" />
                        <circle cx="27.5" cy={isSitting ? 37 : 40} r="1" fill="#fff" />
                        <circle cx="45.5" cy={isSitting ? 37 : 40} r="1" fill="#fff" />
                    </>
                )}
            </g>

            {/* Blushes */}
            <circle cx="20" cy={isSitting ? 42 : 45} r="4" fill="#ffb6c1" fillOpacity="0.6" />
            <circle cx="50" cy={isSitting ? 42 : 45} r="4" fill="#ffb6c1" fillOpacity="0.6" />

            {/* Mouth / Nose */}
            <path d={`M 32 ${isSitting ? 41 : 44} Q 35 ${isSitting ? 44 : 47}, 38 ${isSitting ? 41 : 44}`} stroke="#1e1e1e" strokeWidth="2" strokeLinecap="round" fill="none" />
            <path d={`M 33 ${isSitting ? 39 : 42} Q 35 ${isSitting ? 40 : 43}, 37 ${isSitting ? 39 : 42}`} stroke="#1e1e1e" strokeWidth="1" fill="none" />
        </svg>
    );
};

/**
 * The Cat Farm's contents: a cushion per status with that status's cats piled
 * on top, each cushion as wide as its share of the tasks.
 *
 * A component of its own rather than part of renderWidget because it has to
 * measure itself: how many cushions fit, and how many cats each can seat,
 * depends on the card's real width, which varies with the dashboard layout.
 */
const CatCushionFarm = ({ groups }: { groups: CatFarmGroup[] }) => {
    const rowRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);
    const hasTasks = groups.some(group => group.items.length > 0);

    // Keyed on hasTasks: while the farm is empty the row isn't rendered, so the
    // observer has to attach again once the first task shows up.
    useEffect(() => {
        const row = rowRef.current;
        if (!row) return;
        const observer = new ResizeObserver(entries => {
            setWidth(Math.floor(entries[0].contentRect.width));
        });
        observer.observe(row);
        return () => observer.disconnect();
    }, [hasTasks]);

    const { cushions } = useMemo(() => buildCatCushions(groups, { width }), [groups, width]);

    if (!hasTasks) {
        return (
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: '24px', zIndex: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                <div style={{ animation: 'catSleep 5s ease-in-out infinite' }}>
                    <SvgCat size={40} color={NEUTRAL_CUSHION_COLOR} pose="sleep" />
                </div>
                <span style={{ fontSize: '12px', color: '#64748b' }}>No tasks yet</span>
            </div>
        );
    }

    return (
        <div
            ref={rowRef}
            style={{ position: 'absolute', left: '16px', right: '16px', bottom: '12px', height: '116px', zIndex: 3, display: 'flex', alignItems: 'stretch', gap: '6px' }}
        >
            {cushions.map((cushion, index) => {
                // The outer tooltips hug their own edge so a wide one isn't cut
                // off by the card, which clips its overflow.
                const edge = cushions.length > 1 && index === 0 ? ' edge-left'
                    : cushions.length > 1 && index === cushions.length - 1 ? ' edge-right'
                        : '';

                return (
                    <div key={cushion.key} style={{ width: `${cushion.width}px`, flex: 'none', position: 'relative' }}>
                        {/* The pile, sitting on the cushion's top edge */}
                        <div style={{ position: 'absolute', left: 0, right: 0, bottom: '34px', height: '64px' }}>
                            {cushion.cats.map(cat => (
                                <div
                                    key={cat.id}
                                    className="cat-container"
                                    style={{
                                        position: 'absolute',
                                        // Centred with calc rather than a transform:
                                        // .cat-container:hover sets transform to scale
                                        // it up, which would wipe out a translateX.
                                        left: `calc(${cat.leftPct}% - ${cat.size / 2}px)`,
                                        bottom: `${cat.bottomPx}px`,
                                        width: `${cat.size}px`,
                                        height: `${cat.size}px`,
                                        zIndex: cat.zIndex,
                                        cursor: 'pointer'
                                    }}
                                >
                                    <div className="cat-tooltip">{cat.taskName}</div>
                                    <div className="cat-visual" style={{
                                        animation: cat.pose === 'sleep'
                                            ? 'catSleep 5s ease-in-out infinite'
                                            : 'catBob 1.2s ease-in-out infinite alternate',
                                        animationDelay: `${cat.delay}s`
                                    }}>
                                        {/* Own element, since the animation above
                                            already drives this one's transform.
                                            SvgCat's sleep pose only shuts the eyes,
                                            so sleepers are squashed a little to read
                                            as lying on the cushion rather than
                                            dozing on their feet. */}
                                        <div style={{
                                            transform: `scaleX(${cat.flip ? -1 : 1})${cat.pose === 'sleep' ? ' scaleY(0.82)' : ''}`,
                                            transformOrigin: 'center bottom'
                                        }}>
                                            <SvgCat size={cat.size} color={cat.color} pose={cat.pose} />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Cushion and label — hovering either explains the cushion */}
                        <div className="cushion-hit" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '34px' }}>
                            <div className={`cat-tooltip${edge}`}>
                                {cushion.members ? (
                                    <>
                                        <div style={{ fontWeight: 600, marginBottom: '2px' }}>
                                            {cushion.count} tasks · {cushion.percent}%
                                        </div>
                                        {cushion.members.map(member => (
                                            <div key={member.label}>{member.label} · {member.count}</div>
                                        ))}
                                    </>
                                ) : (
                                    <>{cushion.label} · {cushion.count} {cushion.count === 1 ? 'task' : 'tasks'} · {cushion.percent}%</>
                                )}
                            </div>
                            <div style={{
                                height: '14px',
                                borderRadius: '999px',
                                // A pastel tint of the status colour, so the cats,
                                // drawn in the full colour, stand out on it rather
                                // than melting into it.
                                background: `linear-gradient(rgba(255,255,255,0.55), rgba(255,255,255,0.3)), ${cushion.color}`,
                                boxShadow: 'inset 0 -3px 0 rgba(0,0,0,0.08), 0 4px 8px rgba(0,0,0,0.10)'
                            }} />
                            <div style={{ marginTop: '5px', display: 'flex', justifyContent: 'center', gap: '4px', fontSize: '11px', color: '#475569', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{cushion.label}</span>
                                <strong style={{ color: '#1e293b', flexShrink: 0 }}>{cushion.count}</strong>
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

const GRID_GAP = 24;
const MIN_WIDGET_HEIGHT = 120;

const DraggableDashboardWidget = ({ id, children, span, height, compact = false, fixed = false, onResize }: {
    id: string,
    children: React.ReactNode,
    span: number,
    // Pixels once the user has dragged the corner; undefined sizes to content.
    height?: number,
    // Folds to its header (the Timeline), so no minimum height.
    compact?: boolean,
    // The phone layout: one column, no drag grip, no resize corner.
    fixed?: boolean,
    onResize: (next: { span: number, height: number }) => void
}) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id });

    const style = {
        transform: CSS.Translate.toString(transform),
        // Neighbours glide aside on an ease-out curve; the dragged one has no
        // transition so it tracks the pointer exactly.
        transition: transition ? 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)' : undefined,
        willChange: transform ? 'transform' : undefined,
        zIndex: isDragging ? 100 : 1,
        position: 'relative' as const,
        opacity: isDragging ? 0.75 : 1,
        filter: isDragging ? 'drop-shadow(0 12px 24px rgba(15, 23, 42, 0.18))' : undefined,
        gridColumn: `span ${span}`,
        // A wide widget that scrolls inside itself (the Timeline) has to be allowed
        // to be narrower than its content, or it stretches the grid instead.
        minWidth: 0,
        minHeight: compact ? 0 : '200px',
        height: height ? `${height}px` : '100%',
        // Dragging a widget by touch needs the browser to leave the touch alone —
        // but on a phone (fixed: no dragging) that stopped the page from
        // scrolling whenever the finger landed on a widget, i.e. almost always.
        touchAction: fixed ? undefined : 'none'
    };

    // Dragging the bottom-right corner: height follows the pointer freely, width
    // snaps to whole grid columns (1–3).
    const startResize = (e: React.PointerEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        const handle = e.currentTarget;
        const widget = handle.closest('.dashboard-draggable-wrapper') as HTMLElement | null;
        const grid = widget?.parentElement;
        if (!widget || !grid) return;
        handle.setPointerCapture(e.pointerId);

        const startX = e.clientX;
        const startY = e.clientY;
        const startW = widget.offsetWidth;
        const startH = widget.offsetHeight;
        const colW = (grid.clientWidth - 2 * GRID_GAP) / 3;

        // The widget is sized straight on its DOM node while the pointer moves,
        // once per frame, and React only hears about the result on release.
        // Reporting every move re-rendered the whole dashboard (every chart and
        // the cat farm) per pixel, which is what made resizing stutter.
        let frame = 0;
        let latest = { span: Math.min(3, Math.max(1, Math.round((startW + GRID_GAP) / (colW + GRID_GAP)))), height: startH };
        const move = (ev: PointerEvent) => {
            const width = startW + ev.clientX - startX;
            latest = {
                span: Math.min(3, Math.max(1, Math.round((width + GRID_GAP) / (colW + GRID_GAP)))),
                height: Math.max(MIN_WIDGET_HEIGHT, Math.round(startH + ev.clientY - startY))
            };
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                widget.style.gridColumn = `span ${latest.span}`;
                widget.style.height = `${latest.height}px`;
            });
        };
        const end = () => {
            cancelAnimationFrame(frame);
            handle.removeEventListener('pointermove', move);
            handle.removeEventListener('pointerup', end);
            handle.removeEventListener('pointercancel', end);
            widget.style.transition = prevTransition;
            document.body.style.userSelect = prevUserSelect;
            onResize(latest);
        };
        const prevTransition = widget.style.transition;
        const prevUserSelect = document.body.style.userSelect;
        widget.style.transition = 'none';
        document.body.style.userSelect = 'none';
        handle.addEventListener('pointermove', move);
        handle.addEventListener('pointerup', end);
        handle.addEventListener('pointercancel', end);
    };

    return (
        <div ref={setNodeRef} style={style} className="dashboard-draggable-wrapper">
            <div className="widget-drag-handle-container" style={{ position: 'relative', height: '100%', width: '100%' }}>
                {/* Drag Handle - Slimmer, positioned further left */}
                {!fixed && <div 
                    {...attributes} 
                    {...listeners}
                    style={{
                        position: 'absolute',
                        top: '28px', // The middle of the widget's 56px title row (.dash-widget__head)
                        left: '10px', 
                        transform: 'translateY(-50%)',
                        cursor: 'grab',
                        padding: '4px',
                        borderRadius: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: 0,
                        transition: 'all 0.2s ease',
                        zIndex: 20,
                        color: 'hsl(var(--color-text-tertiary))'
                    }}
                    className="grip-handle"
                    title="Drag to reorder"
                >
                    <GripVertical size={14} />
                </div>}

                {children}

                {!fixed && <div
                    onPointerDown={startResize}
                    className="resize-handle"
                    title="Drag to resize"
                    style={{
                        // Inset from the corner, so it sits inside the card's rounded edge.
                        position: 'absolute', right: 6, bottom: 6, width: '18px', height: '18px',
                        cursor: 'nwse-resize', opacity: 0, transition: 'opacity 0.2s ease', zIndex: 20,
                        touchAction: 'none',
                        // Two diagonal strokes in the corner.
                        background: 'linear-gradient(135deg, transparent 0 55%, hsl(var(--color-text-tertiary)) 55% 62%, transparent 62% 72%, hsl(var(--color-text-tertiary)) 72% 79%, transparent 79%)',
                        borderBottomRightRadius: '6px'
                    }}
                />}
            </div>

            <style>{`
                .dashboard-draggable-wrapper:hover .grip-handle,
                .dashboard-draggable-wrapper:hover .resize-handle {
                    opacity: 1 !important;
                }
                .grip-handle:hover {
                    background: hsl(var(--color-bg-base, #f1f5f9));
                    color: hsl(var(--color-text-primary)) !important;
                    transform: scale(1.1);
                }
                .grip-handle:active {
                    cursor: grabbing;
                    transform: scale(0.95);
                }
            `}</style>
        </div>
    );
};

interface StatusColumnOption {
    key: string;
    label: string;
    columnIds: Set<string>;
}

/**
 * Picks which Status column the status widgets count.
 *
 * A board can carry more than one Status column (a delivery status and an
 * approval status, say). Counting them together produces a chart of two
 * unrelated vocabularies and a "% Done" whose denominator is one row counted
 * twice, so the column has to be selectable.
 */
const StatusColumnFilter = ({ options, value, onChange, isOpen, onToggle, onClose }: {
    options: StatusColumnOption[];
    value: string | null;
    onChange: (key: string | null) => void;
    isOpen: boolean;
    onToggle: () => void;
    onClose: () => void;
}) => {
    const buttonRef = useRef<HTMLButtonElement>(null);

    if (options.length < 2) return null; // nothing to disambiguate

    const active = options.find(o => o.key === value);

    // Fixed to the viewport and hung off the button's rect rather than absolutely
    // positioned inside it: the cat widget clips its own overflow, which would
    // otherwise cut the menu off at the edge of the card.
    const menuPosition = () => {
        const rect = buttonRef.current?.getBoundingClientRect();
        if (!rect) return { top: 0, left: 0 };
        const WIDTH = 220;
        const HEIGHT = 260;
        const top = rect.bottom + HEIGHT > window.innerHeight
            ? Math.max(8, rect.top - HEIGHT - 6)
            : rect.bottom + 6;
        const left = Math.max(8, Math.min(rect.left, window.innerWidth - WIDTH - 8));
        return { top, left };
    };

    return (
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <button
                ref={buttonRef}
                onClick={onToggle}
                title={active ? `Showing: ${active.label}` : 'Showing: all status columns'}
                style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    color: value ? 'hsl(var(--color-brand-primary))' : 'hsl(var(--color-text-tertiary))'
                }}
            >
                <Filter size={16} />
                {active && (
                    <span style={{ fontSize: '12px', fontWeight: 500, maxWidth: '110px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {active.label}
                    </span>
                )}
            </button>

            {isOpen && createPortal(
                <>
                    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 60 }} />
                    <div style={{
                        position: 'fixed',
                        ...menuPosition(),
                        minWidth: '220px',
                        backgroundColor: 'white',
                        border: '1px solid hsl(var(--color-border))',
                        borderRadius: '8px',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                        zIndex: 61,
                        overflow: 'hidden'
                    }}>
                        <div style={{ padding: '8px 12px', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.4px', color: '#94a3b8', borderBottom: '1px solid #f1f5f9' }}>
                            Status column
                        </div>
                        {[{ key: null as string | null, label: 'All status columns' }, ...options].map(option => (
                            <button
                                key={option.key ?? '__all__'}
                                onClick={() => { onChange(option.key); onClose(); }}
                                style={{
                                    width: '100%',
                                    textAlign: 'left',
                                    padding: '8px 12px',
                                    border: 'none',
                                    background: option.key === value ? 'hsl(var(--color-bg-hover, #f1f5f9))' : 'transparent',
                                    cursor: 'pointer',
                                    fontSize: '13px',
                                    color: '#0f172a',
                                    fontWeight: option.key === value ? 600 : 400,
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap'
                                }}
                                onMouseEnter={(e) => { if (option.key !== value) e.currentTarget.style.backgroundColor = '#f8fafc'; }}
                                onMouseLeave={(e) => { if (option.key !== value) e.currentTarget.style.backgroundColor = 'transparent'; }}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </>,
                document.body
            )}
        </div>
    );
};

/**
 * Which part of the workspace a widget counts.
 *
 * `null` means everything. Otherwise there is one entry per board in scope:
 * `null` for the whole board, or the specific group ids picked inside it.
 *
 * "Whole board" is kept distinct from a list that happens to name all of its
 * groups, and "everything" from a map naming every board. That way a group or
 * board created later joins an untouched filter automatically, instead of
 * being left out of an "all" the user never narrowed.
 */
type ScopeSelection = Record<string, string[] | null> | null;

interface ScopeGroup {
    id: string;
    title: string;
    color?: string;
}

const itemInScope = (item: { board_id: string; group_id?: string | null }, scope: ScopeSelection) => {
    if (!scope) return true;
    if (!(item.board_id in scope)) return false;
    const groups = scope[item.board_id];
    return groups === null || (!!item.group_id && groups.includes(item.group_id));
};

// Reads both the current format and the board-only one it replaced (a plain
// array of board ids), so a filter saved before groups existed still loads —
// as those boards, whole.
const parseStoredScope = (raw: string | null): ScopeSelection => {
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
        return parsed.length > 0 ? Object.fromEntries(parsed.map((id: string) => [id, null])) : null;
    }
    return parsed && typeof parsed === 'object' ? parsed : null;
};

// A saved scope can outlive what it names: boards deleted or archived, groups
// removed. Those are dropped; a board left with no live groups drops out, and a
// scope left empty falls back to everything rather than an empty widget.
// Groups are only checked once they've loaded — before that, they're kept as-is.
const sanitizeScope = (
    scope: ScopeSelection,
    boardIds: Set<string>,
    groupIdsByBoard: Map<string, Set<string>> | null
): ScopeSelection => {
    if (!scope) return null;
    const out: Record<string, string[] | null> = {};
    for (const [boardId, groups] of Object.entries(scope)) {
        if (!boardIds.has(boardId)) continue;
        if (groups === null || !groupIdsByBoard) {
            out[boardId] = groups;
            continue;
        }
        const known = groupIdsByBoard.get(boardId);
        const live = known ? groups.filter(id => known.has(id)) : groups;
        if (live.length > 0) out[boardId] = live;
    }
    return Object.keys(out).length > 0 ? out : null;
};

/**
 * A board → group tree for picking a widget's scope. A board's checkbox takes
 * the whole board; its chevron opens the groups underneath to pick some of
 * them instead, and the board then shows a dash. Starts on everything.
 */
const BoardGroupFilter = ({ boards, groupsByBoard, value, onChange, isOpen, onToggle, onClose, variant = 'icon' }: {
    boards: { id: string; title: string }[];
    groupsByBoard: Map<string, ScopeGroup[]>;
    value: ScopeSelection;
    onChange: (next: ScopeSelection) => void;
    isOpen: boolean;
    onToggle: () => void;
    onClose: () => void;
    // 'icon' is the bare funnel in a widget's header; 'toolbar' is a labelled
    // button for a row of tools (the Timeline's).
    variant?: 'icon' | 'toolbar';
}) => {
    const t = useTerms();
    const buttonRef = useRef<HTMLButtonElement>(null);
    const [expanded, setExpanded] = useState<Set<string>>(new Set());

    // Opening the menu unfolds any board that's only partly picked, so it's
    // visible which of its groups are in.
    useEffect(() => {
        if (!isOpen || !value) return;
        setExpanded(new Set(Object.entries(value).filter(([, groups]) => groups !== null).map(([boardId]) => boardId)));
    }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

    const onlyBoardGroups = boards.length === 1 ? (groupsByBoard.get(boards[0].id)?.length ?? 0) : 0;
    if (boards.length === 0 || (boards.length === 1 && onlyBoardGroups < 2)) return null; // nothing to choose between

    const everything = (): Record<string, string[] | null> => Object.fromEntries(boards.map(b => [b.id, null]));
    const boardState = (boardId: string): 'all' | 'some' | 'none' => {
        if (!value) return 'all';
        if (!(boardId in value)) return 'none';
        return value[boardId] === null ? 'all' : 'some';
    };
    const groupChecked = (boardId: string, groupId: string) => {
        if (!value) return true;
        if (!(boardId in value)) return false;
        const groups = value[boardId];
        return groups === null || groups.includes(groupId);
    };

    const commit = (next: Record<string, string[] | null>) => {
        // Something always stays in scope: an empty one could only ever show 0,
        // which reads as broken rather than filtered.
        if (Object.keys(next).length === 0) return;
        // Every board whole again means back to "everything", so new boards count.
        const allWhole = boards.every(b => b.id in next && next[b.id] === null);
        onChange(allWhole ? null : next);
    };

    const toggleBoard = (boardId: string) => {
        const next = { ...(value ?? everything()) };
        if (boardState(boardId) === 'all') delete next[boardId];
        else next[boardId] = null;
        commit(next);
    };

    const toggleGroup = (boardId: string, groupId: string) => {
        const next = { ...(value ?? everything()) };
        const allGroupIds = (groupsByBoard.get(boardId) || []).map(g => g.id);
        const current = !(boardId in next) ? [] : (next[boardId] ?? allGroupIds);
        const updated = current.includes(groupId) ? current.filter(id => id !== groupId) : [...current, groupId];

        if (updated.length === 0) delete next[boardId];
        // Every group picked again is the whole board, which also picks up
        // groups added later.
        else if (allGroupIds.length > 0 && allGroupIds.every(id => updated.includes(id))) next[boardId] = null;
        else next[boardId] = updated;
        commit(next);
    };

    const toggleExpanded = (boardId: string) => {
        setExpanded(prev => {
            const next = new Set(prev);
            if (next.has(boardId)) next.delete(boardId); else next.add(boardId);
            return next;
        });
    };

    const summary = (() => {
        if (!value) return null;
        const entries = Object.entries(value);
        if (entries.length > 1) return `${entries.length} ${t.boards}`;
        const [boardId, groups] = entries[0];
        const boardTitle = boards.find(b => b.id === boardId)?.title ?? '1 space';
        if (groups === null) return boardTitle;
        if (groups.length === 1) return groupsByBoard.get(boardId)?.find(g => g.id === groups[0])?.title ?? `${boardTitle} · 1 task group`;
        return `${boardTitle} · ${groups.length} ${t.groups}`;
    })();

    const menuPosition = () => {
        const rect = buttonRef.current?.getBoundingClientRect();
        if (!rect) return { top: 0, left: 0 };
        const WIDTH = 260;
        const HEIGHT = 420;
        const top = rect.bottom + HEIGHT > window.innerHeight
            ? Math.max(8, rect.top - HEIGHT - 6)
            : rect.bottom + 6;
        const left = Math.max(8, Math.min(rect.left, window.innerWidth - WIDTH - 8));
        return { top, left };
    };

    const checkbox = (state: 'all' | 'some' | 'none') => (
        <span style={{
            width: '14px',
            height: '14px',
            flexShrink: 0,
            borderRadius: '3px',
            border: state === 'none' ? '1.5px solid #cbd5e1' : 'none',
            backgroundColor: state === 'all' ? 'hsl(var(--color-brand-primary))'
                : state === 'some' ? 'hsl(var(--color-brand-primary) / 0.55)'
                    : 'white',
            color: 'white',
            fontSize: '10px',
            lineHeight: '14px',
            textAlign: 'center',
            fontWeight: 700
        }}>
            {state === 'all' ? '✓' : state === 'some' ? '–' : ''}
        </span>
    );

    const rowStyle = (indent: number, active = false): React.CSSProperties => ({
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        textAlign: 'left',
        padding: `7px 12px 7px ${indent}px`,
        border: 'none',
        background: 'transparent',
        cursor: 'pointer',
        fontSize: '13px',
        color: '#0f172a',
        fontWeight: active ? 600 : 400
    });
    const hover = {
        onMouseEnter: (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.backgroundColor = '#f8fafc'; },
        onMouseLeave: (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.backgroundColor = 'transparent'; }
    };
    const truncate: React.CSSProperties = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };

    return (
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <button
                ref={buttonRef}
                onClick={onToggle}
                title={value ? `Showing: ${summary}` : `Showing: all ${t.boards}`}
                style={variant === 'toolbar' ? {
                    background: 'none',
                    border: 'none',
                    height: '32px',
                    padding: '4px 8px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '14px',
                    color: value ? 'hsl(var(--color-brand-primary))' : 'hsl(var(--color-text-secondary))'
                } : {
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    color: value ? 'hsl(var(--color-brand-primary))' : 'hsl(var(--color-text-tertiary))'
                }}
            >
                <Filter size={16} />
                {variant === 'toolbar' ? (
                    <>
                        <span style={{ maxWidth: '160px', ...truncate }}>{summary ?? 'Filter'}</span>
                        <ChevronDown size={14} />
                    </>
                ) : summary && (
                    <span style={{ fontSize: '12px', fontWeight: 500, maxWidth: '130px', ...truncate }}>
                        {summary}
                    </span>
                )}
            </button>

            {isOpen && createPortal(
                <>
                    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 60 }} />
                    <div style={{
                        position: 'fixed',
                        ...menuPosition(),
                        width: '260px',
                        backgroundColor: 'white',
                        border: '1px solid hsl(var(--color-border))',
                        borderRadius: '8px',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                        zIndex: 61,
                        overflow: 'hidden'
                    }}>
                        <div style={{ padding: '8px 12px', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.4px', color: '#94a3b8', borderBottom: '1px solid #f1f5f9' }}>
                            {`${t.Boards} & ${t.groups}`}
                        </div>
                        <button onClick={() => onChange(null)} style={{ ...rowStyle(12, !value), borderBottom: '1px solid #f1f5f9' }} {...hover}>
                            {checkbox(value ? 'none' : 'all')}
                            {`All ${t.boards}`}
                        </button>

                        {/* Scrolls: a workspace can hold dozens of boards and groups. */}
                        <div style={{ maxHeight: '320px', overflowY: 'auto' }}>
                            {boards.map(board => {
                                const groups = groupsByBoard.get(board.id) || [];
                                const isExpanded = expanded.has(board.id);
                                return (
                                    <div key={board.id}>
                                        <div style={{ display: 'flex', alignItems: 'center' }}>
                                            {/* Own button, so unfolding a board never ticks it. */}
                                            <button
                                                onClick={() => toggleExpanded(board.id)}
                                                disabled={groups.length === 0}
                                                title={groups.length === 0 ? `No ${t.groups}` : isExpanded ? `Hide ${t.groups}` : `Show ${t.groups}`}
                                                style={{
                                                    width: '24px',
                                                    alignSelf: 'stretch',
                                                    flexShrink: 0,
                                                    border: 'none',
                                                    background: 'transparent',
                                                    cursor: groups.length === 0 ? 'default' : 'pointer',
                                                    color: groups.length === 0 ? 'transparent' : '#94a3b8',
                                                    fontSize: '10px',
                                                    padding: '0 0 0 8px'
                                                }}
                                            >
                                                {isExpanded ? '▼' : '▶'}
                                            </button>
                                            <button onClick={() => toggleBoard(board.id)} style={{ ...rowStyle(4), flex: 1, minWidth: 0 }} {...hover}>
                                                {checkbox(boardState(board.id))}
                                                <span style={truncate}>{board.title}</span>
                                            </button>
                                        </div>

                                        {isExpanded && groups.map(group => (
                                            <button key={group.id} onClick={() => toggleGroup(board.id, group.id)} style={rowStyle(40)} {...hover}>
                                                {checkbox(groupChecked(board.id, group.id) ? 'all' : 'none')}
                                                <span style={{ width: '8px', height: '8px', borderRadius: '2px', flexShrink: 0, backgroundColor: group.color || '#cbd5e1' }} />
                                                <span style={truncate}>{group.title}</span>
                                            </button>
                                        ))}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </>,
                document.body
            )}
        </div>
    );
};

const WIDGET_IDS = ['totalTasks', 'totalStatus', 'catFarm', 'workStatusChart', 'boardUpdates', 'timeline'];
const DEFAULT_SPAN: Record<string, number> = { workStatusChart: 2, timeline: 3 };

interface DashboardLayout {
    order: string[];
    sizes: Record<string, { span: number; height: number }>;
    // NHG's dashboard (SpacesDashboard): where its blocks sit. Kept beside Saturday's, never in place of it.
    spaces?: TileLayout;
}
const DEFAULT_LAYOUT: DashboardLayout = { order: WIDGET_IDS, sizes: {} };

// A saved layout can be stale or damaged: widgets added since are appended,
// ones that no longer exist are dropped, and sizes are clamped.
const parseStoredLayout = (raw: string | null): DashboardLayout => {
    if (!raw) return DEFAULT_LAYOUT;
    try {
        const parsed = JSON.parse(raw);
        const saved: string[] = Array.isArray(parsed?.order) ? parsed.order.filter((id: unknown) => typeof id === 'string' && WIDGET_IDS.includes(id)) : [];
        const order = [...new Set([...saved, ...WIDGET_IDS])];
        const sizes: DashboardLayout['sizes'] = {};
        if (parsed?.sizes && typeof parsed.sizes === 'object') {
            for (const id of WIDGET_IDS) {
                const size = parsed.sizes[id];
                if (size && Number.isFinite(size.span) && Number.isFinite(size.height)) {
                    sizes[id] = { span: Math.min(3, Math.max(1, Math.round(size.span))), height: Math.max(MIN_WIDGET_HEIGHT, Math.round(size.height)) };
                }
            }
        }
        // NHG's blocks: Space ids and 'timeline', each with a column span (of 6) and an optional pixel height.
        let spaces: TileLayout | undefined;
        const rawSpaces = parsed?.spaces;
        if (rawSpaces && typeof rawSpaces === 'object') {
            const spaceOrder: string[] = Array.isArray(rawSpaces.order) ? rawSpaces.order.filter((id: unknown) => typeof id === 'string') : [];
            const spaceSizes: TileLayout['sizes'] = {};
            // Saved when the grid had six columns (no `cols`): twice as wide in twelfths.
            const scale = rawSpaces.cols === 12 ? 1 : 2;
            if (rawSpaces.sizes && typeof rawSpaces.sizes === 'object') {
                for (const [id, size] of Object.entries(rawSpaces.sizes as Record<string, any>)) {
                    if (size && Number.isFinite(size.span)) {
                        spaceSizes[id] = {
                            span: Math.min(12, Math.max(1, Math.round(size.span * scale))),
                            ...(Number.isFinite(size.height) ? { height: Math.max(MIN_WIDGET_HEIGHT, Math.round(size.height)) } : {}),
                        };
                    }
                }
            }
            spaces = { cols: 12, order: spaceOrder, sizes: spaceSizes };
        }
        return { order, sizes, ...(spaces ? { spaces } : {}) };
    } catch {
        return DEFAULT_LAYOUT;
    }
};

export const WorkspaceDashboardPage = () => {
    const t = useTerms();
    // NHG reads the Space Folder as its Spaces (SpacesDashboard); Saturday keeps the draggable widgets.
    const newUi = useNewUi();
    const currentUser = useUserStore(state => state.currentUser);
    const userWorkspaceRoles = useBoardStore(state => state.userWorkspaceRoles);
    const renameWorkspace = useBoardStore(state => state.renameWorkspace);
    const activeWorkspaceId = useBoardStore(state => state.activeWorkspaceId);
    const workspaces = useBoardStore(state => state.workspaces);
    const allBoards = useBoardStore(state => state.boards);
    
    // Track widget order
    // Order, width (grid columns) and height of each widget, per workspace.
    // Kept on the account (profiles.dashboard_layouts) so it follows the user to
    // any browser, with localStorage as the instant copy shown before that
    // arrives. Saved from the setter rather than an effect, so switching
    // workspace can never write one workspace's layout over another's.
    const layoutKey = `dashboardLayout:${activeWorkspaceId || 'none'}`;
    const [layout, setLayout] = useState<DashboardLayout>(DEFAULT_LAYOUT);
    const [remoteReady, setRemoteReady] = useState(false);
    const remoteLayouts = useRef<Record<string, unknown> | null>(null); // every workspace's saved layout; null until fetched
    const userIdRef = useRef<string | null>(null);
    const touchedLayout = useRef(false); // changed before the account copy arrived
    const saveTimer = useRef<ReturnType<typeof setTimeout>>();

    useEffect(() => {
        let cancelled = false;
        (async () => {
            const { data: auth } = await supabase.auth.getUser();
            if (!auth.user || cancelled) return;
            userIdRef.current = auth.user.id;
            const { data } = await supabase.from('profiles').select('dashboard_layouts').eq('id', auth.user.id).single();
            if (cancelled || !data) return;
            remoteLayouts.current = (data.dashboard_layouts && typeof data.dashboard_layouts === 'object') ? data.dashboard_layouts : {};
            setRemoteReady(true);
        })();
        return () => { cancelled = true; };
    }, []);

    useEffect(() => {
        const remote = remoteLayouts.current?.[activeWorkspaceId || 'none'];
        if (remote && !touchedLayout.current) {
            setLayout(parseStoredLayout(JSON.stringify(remote)));
            return;
        }
        try {
            setLayout(parseStoredLayout(localStorage.getItem(layoutKey)));
        } catch {
            setLayout(DEFAULT_LAYOUT);
        }
        touchedLayout.current = false;
    }, [layoutKey, remoteReady]); // eslint-disable-line react-hooks/exhaustive-deps

    const updateLayout = (change: (current: DashboardLayout) => DashboardLayout) => {
        const next = change(layout);
        setLayout(next);
        touchedLayout.current = true;
        try { localStorage.setItem(layoutKey, JSON.stringify(next)); } catch { /* private mode */ }

        // A resize fires on every pointer move, so the account copy waits for it to settle.
        const workspaceKey = activeWorkspaceId || 'none';
        clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => {
            const all = remoteLayouts.current;
            const userId = userIdRef.current;
            if (!all || !userId) return; // not fetched yet: saving now would erase the other workspaces' layouts
            all[workspaceKey] = next;
            supabase.from('profiles').update({ dashboard_layouts: all }).eq('id', userId).then(({ error }) => {
                if (error) console.error('Failed to save dashboard layout:', error);
            });
        }, 600);
    };
    const widgetOrder = layout.order;

    // On a phone the widgets stack in one column and don't drag or resize; an
    // empty sensor set leaves the DnD context inert there.
    const isMobile = useIsMobile();
    const noSensors = useSensors();

    // Configure DnD Sensors
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 5, // 5px movement required to start drag
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        
        if (over && active.id !== over.id) {
            updateLayout(current => ({
                ...current,
                order: arrayMove(current.order, current.order.indexOf(active.id as string), current.order.indexOf(over.id as string))
            }));
        }
    };

    const workspace = workspaces.find(w => w.id === activeWorkspaceId);
    const workspaceBoards = useMemo(() => 
        allBoards.filter(b => b.workspaceId === activeWorkspaceId && !b.is_archived),
    [allBoards, activeWorkspaceId]);

    // What the dashboard's fetches actually depend on: which boards, not the
    // board objects. `boards` is replaced on every store write (a realtime edit
    // anywhere, the 5-minute poll), and keying the fetches on workspaceBoards
    // itself re-ran them all each time — the feed blanked to "Loading…" and
    // came back, and the cats re-shuffled, whenever anything changed anywhere.
    const workspaceBoardIdsKey = useMemo(
        () => workspaceBoards.map(b => b.id).sort().join(','),
        [workspaceBoards]
    );

    // The feed spans every board in the workspace, so each entry names its board.
    const boardTitleById = useMemo(
        () => new Map(workspaceBoards.map(b => [b.id, b.title])),
        [workspaceBoards]
    );


    // Optimization: Fetch all needed data for the workspace in bulk
    const [workspaceData, setWorkspaceData] = useState<{ items: any[], columns: any[], groups: any[] | null }>({ items: [], columns: [], groups: null });

    // Each board's groups, in board order, for the board → group filter.
    const groupsByBoard = useMemo(() => {
        const map = new Map<string, ScopeGroup[]>();
        (workspaceData.groups || []).forEach((g: any) => {
            const list = map.get(g.board_id) || [];
            list.push({ id: g.id, title: g.title, color: g.color });
            map.set(g.board_id, list);
        });
        return map;
    }, [workspaceData.groups]);

    const scopeFor = (widgetId: string): ScopeSelection => {
        const groupIds = workspaceData.groups
            ? new Map(Array.from(groupsByBoard, ([boardId, groups]) => [boardId, new Set(groups.map(g => g.id))]))
            : null;
        return sanitizeScope(scopeFilters[widgetId] ?? null, new Set(boardTitleById.keys()), groupIds);
    };
    const [recentLogs, setRecentLogs] = useState<ActivityLog[]>([]);
    const [logsLoading, setLogsLoading] = useState(true);
    // Which workspace the rows in recentLogs belong to.
    const logsWorkspaceRef = useRef<string | null>(null);
    const [workspaceMemberProfiles, setWorkspaceMemberProfiles] = useState<Record<string, string>>({});

    // Which Status column each widget counts; null keeps the original behaviour
    // of counting every one of them together. Held per widget, not per board:
    // one shared choice meant picking a column for the Work Status chart
    // silently re-scoped Total Status and the cats along with it. Remembered
    // per workspace, since the choice is about that workspace's own columns.
    const STATUS_FILTER_WIDGETS = ['totalStatus', 'workStatusChart', 'catFarm'];
    const statusFilterKey = (widgetId: string) =>
        `dashboardStatusColumn:${activeWorkspaceId || 'none'}:${widgetId}`;
    const legacyStatusFilterKey = `dashboardStatusColumn:${activeWorkspaceId || 'none'}`;

    const [statusColFilters, setStatusColFilters] = useState<Record<string, string | null>>({});
    const [statusMenuFor, setStatusMenuFor] = useState<string | null>(null);

    // Which boards and groups each widget counts; null = the whole workspace.
    // Per widget and per workspace, the same as the status-column choice.
    const SCOPE_FILTER_WIDGETS = ['totalTasks', 'timeline'];
    const scopeFilterKey = (widgetId: string) =>
        `dashboardBoardFilter:${activeWorkspaceId || 'none'}:${widgetId}`;
    const [scopeFilters, setScopeFilters] = useState<Record<string, ScopeSelection>>({});

    useEffect(() => {
        try {
            // One-time migration of the old shared key: whatever was selected
            // becomes each widget's own starting point, so nobody's dashboard
            // silently resets. Removed afterwards so clearing a widget's filter
            // later isn't undone by the old value reappearing on reload.
            const legacy = localStorage.getItem(legacyStatusFilterKey);
            if (legacy !== null) {
                STATUS_FILTER_WIDGETS.forEach(id => {
                    if (localStorage.getItem(statusFilterKey(id)) === null) {
                        localStorage.setItem(statusFilterKey(id), legacy);
                    }
                });
                localStorage.removeItem(legacyStatusFilterKey);
            }

            const stored: Record<string, string | null> = {};
            STATUS_FILTER_WIDGETS.forEach(id => {
                stored[id] = localStorage.getItem(statusFilterKey(id));
            });
            setStatusColFilters(stored);

            const storedScopes: Record<string, ScopeSelection> = {};
            SCOPE_FILTER_WIDGETS.forEach(id => {
                storedScopes[id] = parseStoredScope(localStorage.getItem(scopeFilterKey(id)));
            });
            setScopeFilters(storedScopes);
        } catch {
            setStatusColFilters({});
            setScopeFilters({});
        }
    }, [activeWorkspaceId]);

    const applyScopeFilter = (widgetId: string, scope: ScopeSelection) => {
        setScopeFilters(prev => ({ ...prev, [widgetId]: scope }));
        try {
            if (scope) localStorage.setItem(scopeFilterKey(widgetId), JSON.stringify(scope));
            else localStorage.removeItem(scopeFilterKey(widgetId));
        } catch { /* private mode — the choice just won't persist */ }
    };

    const applyStatusColFilter = (widgetId: string, key: string | null) => {
        setStatusColFilters(prev => ({ ...prev, [widgetId]: key }));
        try {
            if (key) localStorage.setItem(statusFilterKey(widgetId), key);
            else localStorage.removeItem(statusFilterKey(widgetId));
        } catch { /* private mode — the choice just won't persist */ }
    };

    /**
     * The selectable Status columns, as the reader thinks of them rather than
     * as raw rows: the same column exists once per board, so they're grouped by
     * title and counted together across boards. A board with two columns of the
     * same name (the case that prompted this) disambiguates by position — the
     * second "Status" becomes "Status (2)".
     */
    const statusColumnOptions = useMemo<StatusColumnOption[]>(() => {
        const byBoard = new Map<string, any[]>();
        workspaceData.columns
            .filter(c => c?.type === 'status')
            .forEach(c => {
                const list = byBoard.get(c.board_id) || [];
                list.push(c);
                byBoard.set(c.board_id, list);
            });

        const identities = new Map<string, StatusColumnOption>();
        byBoard.forEach(cols => {
            const seen = new Map<string, number>();
            cols.forEach(col => {
                const title = (col.title || 'Status').trim();
                const normalized = title.toLowerCase();
                const occurrence = (seen.get(normalized) || 0) + 1;
                seen.set(normalized, occurrence);

                const key = `${normalized}#${occurrence}`;
                const existing = identities.get(key);
                if (existing) {
                    existing.columnIds.add(col.id);
                } else {
                    identities.set(key, {
                        key,
                        label: occurrence === 1 ? title : `${title} (${occurrence})`,
                        columnIds: new Set([col.id])
                    });
                }
            });
        });

        return Array.from(identities.values());
    }, [workspaceData.columns]);

    useEffect(() => {
        if (!activeWorkspaceId || workspaceBoards.length === 0) return;

        async function fetchWorkspaceData() {
            const boardIds = workspaceBoards.map(b => b.id);

            try {
                // Batch fetch columns and items for all boards in the workspace
                const [colsRes, itemsRes, groupsRes] = await Promise.all([
                    // A page at a time (fetchAllRows): a folder can hold far more than the API's 1,000 rows.
                    fetchAllRows((from, to) => supabase.from('columns').select('*').in('board_id', boardIds).eq('is_archived', false).order('order').order('id').range(from, to)),
                    // title is what each cat's hover tooltip shows. It was missing from
                    // this list, so every cat said "Untitled Task".
                    // Deleted tasks sit in items with is_archived set until they're
                    // purged. The board view already leaves them out; without the
                    // same filter here every dashboard figure counted them too.
                    fetchAllRows((from, to) => supabase.from('items').select('id, title, board_id, group_id, values, is_hidden, parent_id, order').in('board_id', boardIds).eq('is_archived', false).order('id').range(from, to)),
                    // For the board → group filter. Boards opened on the dashboard
                    // aren't loaded into the store, so their groups aren't there.
                    fetchAllRows((from, to) => supabase.from('groups').select('id, title, color, board_id, order').in('board_id', boardIds).eq('is_archived', false).order('order').order('id').range(from, to))
                ]);

                // Sub-item-only columns hold nothing the dashboard counts (it counts
                // top-level items), and a Status among them would otherwise show up
                // as a second, always-empty "Status" in the column pickers.
                const columns = (colsRes.data || []).filter((c: any) => c.scope !== 'subitem');
                const items = itemsRes.data || [];

                console.log("Dashboard: Data Fetched", { 
                    colCount: columns.length, 
                    itemCount: items.length, 
                    sampleItem: items[0] ? { ...items[0], values: '...' } : null 
                });

                setWorkspaceData({ items, columns, groups: groupsRes.data || [] });

                // Optimize Profile Fetching using the newly loaded items
                const userIds = new Set<string>();
                const peopleCols = columns.filter(c => c.type === 'people');
                
                items.forEach(item => {
                    peopleCols.forEach(pCol => {
                        const pVal = item.values?.[pCol.id];
                        const assignedPeople = Array.isArray(pVal) ? pVal : (pVal ? [pVal] : []);
                        assignedPeople.forEach(p => {
                            if (typeof p === 'string') userIds.add(p);
                            else if (p && typeof p === 'object') {
                                const pId = p.id || p.user_id;
                                if (pId) userIds.add(pId);
                            }
                        });
                    });
                });

                if (userIds.size > 0) {
                    const { data: profiles } = await supabase
                        .from('profiles')
                        .select('id, full_name, email')
                        .in('id', Array.from(userIds));

                    if (profiles) {
                        const map: Record<string, string> = {};
                        profiles.forEach((p: any) => {
                            map[p.id] = p.full_name || p.email?.split('@')[0] || 'Member';
                        });
                        setWorkspaceMemberProfiles(map);
                    }
                }
            } catch (err) {
                console.error("Failed to fetch space folder summary data:", err);
            }
        }

        fetchWorkspaceData();
        // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the board ids on purpose, see workspaceBoardIdsKey
    }, [activeWorkspaceId, workspaceBoardIdsKey]);

    useEffect(() => {
        if (!activeWorkspaceId) return;
        if (workspaceBoards.length === 0) {
            setRecentLogs([]);
            setLogsLoading(false);
            return;
        }

        let cancelled = false;
        async function fetchLogs() {
            // Only blank the list when switching workspace. A refresh of the one
            // already on screen keeps showing it until the new rows land.
            if (logsWorkspaceRef.current !== activeWorkspaceId) {
                setRecentLogs([]);
                setLogsLoading(true);
            }

            // Server-side, through get_workspace_activity: it narrows to this
            // workspace's rows with indexes and only then applies the RLS rule,
            // where querying the table directly made Postgres check the rule on
            // every log in the system first (1 s for an admin, 6 s for a member).
            const { data, error } = await supabase.rpc('get_workspace_activity', {
                p_workspace_id: activeWorkspaceId,
                p_limit: 30
            });

            if (cancelled) return;
            if (error) {
                console.error('Dashboard: failed to load space folder activity', error);
            } else {
                setRecentLogs((data || []).map((row: any) => ({
                    ...row,
                    actor_name: row.actor_name || row.actor_email?.split('@')[0] || 'System'
                })));
                logsWorkspaceRef.current = activeWorkspaceId;
            }
            setLogsLoading(false);
        }

        fetchLogs();
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the board ids on purpose, see workspaceBoardIdsKey
    }, [activeWorkspaceId, workspaceBoardIdsKey]);

    // The board activity panel only highlights a row, because a board is already
    // open there. From the dashboard nothing is, so a click opens the task on its
    // own board instead — the same board + item route notifications take.
    const openTaskFromActivity = (itemId: string) => {
        const boardId = workspaceData.items.find(i => i.id === itemId)?.board_id;
        if (!boardId) return;
        const store = useBoardStore.getState();
        store.setActiveBoard(boardId);
        store.setActiveItem(itemId);
    };

    // Note: loadBoardData is no longer needed here as we use workspaceData for stats
    // This dramatically improves performance in the dashboard view.
    useEffect(() => {
        // Only load data if specifically requested by other components or store actions
    }, []);

    // Parameterised by the filter rather than closing over one shared value, so
    // each widget can be costed for its own selection.
    const computeStats = useCallback((statusColFilter: string | null) => {
        // Defensive check for missing or empty data
        if (!workspaceData?.items || !workspaceData?.columns || workspaceData.columns.length === 0) {
            console.log("Dashboard: No data to render stats", { items: workspaceData?.items?.length, cols: workspaceData?.columns?.length });
            return { 
                totalTasks: 0, 
                statusCounts: {}, 
                totalStatusValues: 0, 
                completionPercent: "0", 
                catGroups: [] as CatFarmGroup[], 
                peopleMap: {} 
            };
        }

        const statusCounts: Record<string, { label: string, color: string, count: number, workloadCount: number, people: Record<string, { count: number, name: string }> }> = {};
        const peopleMap: Record<string, { name: string, color: string, totalTasks: number }> = {};
        
        const stringToColor = (str: string) => {
            let hash = 0;
            for (let i = 0; i < (str || '').length; i++) {
                hash = str.charCodeAt(i) + ((hash << 5) - hash);
            }
            const h = Math.abs(hash) % 360;
            return `hsl(${h}, 85%, 55%)`;
        };

        // When a specific Status column is selected, every figure below — the
        // bar, the % Done, the workload chart, the cats' colours — is computed
        // from that column alone.
        const selectedStatusIdentity = statusColFilter
            ? statusColumnOptions.find(o => o.key === statusColFilter)
            : null;
        const statusCols = workspaceData.columns.filter(c =>
            c?.type === 'status' && (!selectedStatusIdentity || selectedStatusIdentity.columnIds.has(c.id))
        );
        const peopleCols = workspaceData.columns.filter(c => c?.type === 'people');

        // 1. Initialize statusCounts map from all status columns
        statusCols.forEach(col => {
            if (!col) return;
            try {
                // schema uses 'options', code also supports 'settings' for flexibility
                const labels = col.options || col.settings ? (typeof col.settings === 'string' ? JSON.parse(col.settings) : (col.settings || col.options)) : {};
                
                const entries = Array.isArray(labels) ? labels.map((l, idx) => [l.id || idx.toString(), l]) : Object.entries(labels);

                (entries as any[]).forEach(([key, label]: [string, any]) => {
                    if (!key || !label) return;
                    
                    const parsedLabel = typeof label === 'string' ? label : (label.text || label.label || label.title || 'Unknown');
                    
                    // Exclude "Unknown" status from being calculated in the dashboard
                    if (parsedLabel.toLowerCase() === 'unknown') return;

                    if (!statusCounts[key]) {
                        statusCounts[key] = {
                            label: parsedLabel,
                            color: tintLabel(label.color || '#cbd5e1'),
                            count: 0,
                            workloadCount: 0,
                            people: {}
                        };
                    }
                });
            } catch (e) {
                console.error("Dashboard: Error parsing status settings", e);
            }
        });

        let totalTasks = workspaceData.items.length;
        let doneCount = 0;
        let totalStatusValues = 0;

        // Filter out Subitems (items that have a parent_id)
        const mainItems = workspaceData.items.filter(item => !item.parent_id);

        // Which status each main item shows under in the Cat Farm: its first
        // matched status, same precedence the old cat loop used. Keyed by option
        // id here, merged by label once the loop is done.
        const firstStatusKeyByItem = new Map<string, string>();

        // 2. Count statuses and workload (Only for main items)
        mainItems.forEach(item => {
            if (!item || !item.values) return;

            statusCols.forEach(sCol => {
                const val = item.values[sCol.id];
                if (!val) return;

                // Handle both option ID and object-based status values
                let matchedKey = null;
                if (typeof val === 'string' && statusCounts[val]) {
                    matchedKey = val;
                } else {
                    // Try to match by label text if it's an object
                    const labelText = typeof val === 'string' ? val : (val.label || val.text || '');
                    if (labelText) {
                        matchedKey = Object.keys(statusCounts).find(k => statusCounts[k].label === labelText);
                    }
                }

                if (matchedKey) {
                    if (item.id && !firstStatusKeyByItem.has(item.id)) {
                        firstStatusKeyByItem.set(item.id, matchedKey);
                    }
                    const status = statusCounts[matchedKey];
                    status.count++;
                    status.workloadCount++;
                    totalStatusValues++;
                    
                    const labelLower = (status.label || "").toLowerCase();
                    if (labelLower === 'done' || labelLower === 'completed') {
                        doneCount++;
                    }

                    // People/Workload per status
                    peopleCols.forEach(pCol => {
                        const pVal = item.values[pCol.id];
                        const rawPeople = Array.isArray(pVal) ? pVal : (pVal ? [pVal] : []);
                        
                        const assignedPeopleIds = rawPeople.map((p: any) => {
                            if (!p) return null;
                            if (typeof p === 'string') return p;
                            return p.id || p.user_id;
                        }).filter(Boolean) as string[];
                        
                        assignedPeopleIds.forEach((pId: string) => {
                            const pName = workspaceMemberProfiles[pId] || 'Member';
                            if (!status.people[pId]) {
                                status.people[pId] = { count: 0, name: pName };
                            }
                            status.people[pId].count++;

                            if (!peopleMap[pId]) {
                                peopleMap[pId] = { name: pName, color: stringToColor(pName), totalTasks: 0 };
                            }
                            peopleMap[pId].totalTasks++;
                        });
                    });
                }
            });
        });

        // Clean up empty statuses so they don't appear in the graphs
        Object.keys(statusCounts).forEach(key => {
            if (statusCounts[key].workloadCount === 0) {
                delete statusCounts[key];
            }
        });

        const completionPercent = totalStatusValues > 0 ? ((doneCount / totalStatusValues) * 100).toFixed(1) : "0";
        
        // 3. Cat Farm: one cushion per status. Grouped by label rather than by
        // option id: every board has its own copy of a column's options, so
        // "Done" on three boards is three ids — as separate cushions that would
        // read as three different statuses. Items with no status get their own
        // "No status" cushion instead of borrowing the first status's colour,
        // which made them look like a real status they weren't.
        const catGroups = new Map<string, CatFarmGroup>();
        mainItems.forEach(item => {
            if (!item) return;
            const statusKey = item.id ? firstStatusKeyByItem.get(item.id) : undefined;
            const status = statusKey ? statusCounts[statusKey] : undefined;

            const groupKey = status ? status.label.trim().toLowerCase() : NO_STATUS_KEY;
            let group = catGroups.get(groupKey);
            if (!group) {
                group = status
                    ? { key: groupKey, label: status.label, color: status.color || NEUTRAL_CUSHION_COLOR, items: [] }
                    : { key: NO_STATUS_KEY, label: 'No status', color: NEUTRAL_CUSHION_COLOR, items: [] };
                catGroups.set(groupKey, group);
            }
            group.items.push({ id: item.id, taskName: item.title || 'Untitled Task' });
        });

        // Shuffled once here, where the result is cached per filter selection, so
        // a big status shows a fair sample of its tasks and the same ones keep
        // showing across re-renders. Which of them fit is decided at render
        // time, once the card's width is known.
        const catFarmGroups = Array.from(catGroups.values()).map(group => {
            const items = [...group.items];
            for (let i = items.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [items[i], items[j]] = [items[j], items[i]];
            }
            return { ...group, items };
        });

        return { totalTasks, statusCounts, totalStatusValues, completionPercent, catGroups: catFarmGroups, peopleMap };
    }, [workspaceData, workspaceBoards, workspaceMemberProfiles, statusColumnOptions]);

    // Cached per distinct selection, so two widgets showing the same column
    // still cost one pass, and the cats keep their positions between renders
    // instead of being re-scattered.
    const statsFor = useMemo(() => {
        const cache = new Map<string, ReturnType<typeof computeStats>>();
        return (filterKey: string | null) => {
            const k = filterKey ?? '';
            let hit = cache.get(k);
            if (!hit) {
                hit = computeStats(filterKey);
                cache.set(k, hit);
            }
            return hit;
        };
    }, [computeStats]);

    // The Timeline's rows come from the same fetch as everything else, narrowed
    // to its own board/group filter. Memoised so a re-render for an unrelated
    // reason (a menu opening) doesn't rebuild every row.
    const timelineScope = scopeFor('timeline');
    const timelineItems = useMemo(
        () => timelineScope ? workspaceData.items.filter(item => itemInScope(item, timelineScope)) : workspaceData.items,
        // eslint-disable-next-line react-hooks/exhaustive-deps -- timelineScope is rebuilt each render; its content is what matters
        [workspaceData.items, JSON.stringify(timelineScope)]
    );

    if (!workspace) {
        return (
            <div style={{ padding: '60px', textAlign: 'center', color: 'hsl(var(--color-text-secondary))' }}>
                <h2 style={{ fontSize: '24px', marginBottom: '8px', color: 'hsl(var(--color-text-primary))' }}>{`${t.Workspace} Not Found`}</h2>
                <button 
                    onClick={() => useBoardStore.getState().navigateTo('home')}
                    className="btn-primary" 
                    style={{ marginTop: '24px', padding: '8px 16px', borderRadius: '6px' }}
                >
                    Return to Home
                </button>
            </div>
        );
    }

    const renderTimeline = (fill: boolean) => (
                    <WorkspaceTimeline
                        items={timelineItems}
                        columns={workspaceData.columns}
                        boards={workspaceBoards}
                        groupsByBoard={groupsByBoard}
                        // The fetch doesn't run for a workspace with no boards, so groups would stay null forever.
                        isLoading={workspaceData.groups === null && workspaceBoards.length > 0}
                        onOpenItem={openTaskFromActivity}
                        fillHeight={fill}
                        storageKey={`dashboardTimelineCollapsed:${activeWorkspaceId || 'none'}`}
                        filterControl={
                            <BoardGroupFilter
                                variant="toolbar"
                                boards={workspaceBoards}
                                groupsByBoard={groupsByBoard}
                                value={timelineScope}
                                onChange={(next) => applyScopeFilter('timeline', next)}
                                isOpen={statusMenuFor === 'timeline:boards'}
                                onToggle={() => setStatusMenuFor(prev => (prev === 'timeline:boards' ? null : 'timeline:boards'))}
                                onClose={() => setStatusMenuFor(null)}
                            />
                        }
                    />
    );

    const renderWidget = (id: string) => {
        // Every widget reads the figures for its own filter. Ones without a
        // filter control fall through to null, i.e. all status columns counted
        // together, which is what they showed before filters existed.
        const stats = statsFor(statusColFilters[id] ?? null);


        switch (id) {
            case 'totalTasks': {
                const scope = scopeFor('totalTasks');
                // Same counting rule as before — every row in scope — just narrowed
                // to the chosen boards and groups.
                const taskCount = scope
                    ? workspaceData.items.filter(item => itemInScope(item, scope)).length
                    : stats.totalTasks;

                return (
                    <div className="card-surface dash-widget">
                        <div className="dash-widget__head widget-header-with-space">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                                <h3 className="dash-widget__title">Total Work Task</h3>
                                <BoardGroupFilter
                                    boards={workspaceBoards}
                                    groupsByBoard={groupsByBoard}
                                    value={scope}
                                    onChange={(next) => applyScopeFilter('totalTasks', next)}
                                    isOpen={statusMenuFor === 'totalTasks:boards'}
                                    onToggle={() => setStatusMenuFor(prev => (prev === 'totalTasks:boards' ? null : 'totalTasks:boards'))}
                                    onClose={() => setStatusMenuFor(null)}
                                />
                            </div>
                            <span className="dash-widget__icon" aria-hidden="true"><BarChart2 size={16} /></span>
                        </div>
                        <div className="dash-widget__figure">
                            {taskCount}
                        </div>
                    </div>
                );
            }
            case 'totalStatus':
                return (
                    <div className="card-surface dash-widget" style={{ display: 'flex', flexDirection: 'column' }}>
                        <div className="dash-widget__head widget-header-with-space">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <h3 className="dash-widget__title">Total Status</h3>
                                <StatusColumnFilter
                                    options={statusColumnOptions}
                                    value={statusColFilters['totalStatus'] ?? null}
                                    onChange={(key) => applyStatusColFilter('totalStatus', key)}
                                    isOpen={statusMenuFor === 'totalStatus'}
                                    onToggle={() => setStatusMenuFor(prev => (prev === 'totalStatus' ? null : 'totalStatus'))}
                                    onClose={() => setStatusMenuFor(null)}
                                />
                            </div>
                            <span className="dash-widget__icon" aria-hidden="true"><BatteryMedium size={16} /></span>
                        </div>
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '16px 20px 20px' }}>
                            <div style={{ height: '110px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                                <div style={{ position: 'relative', width: '260px', height: '70px', display: 'flex', alignItems: 'center' }}>
                                    <div style={{ 
                                        flex: 1, 
                                        height: '74px', 
                                        border: '4px solid hsl(var(--color-border))', 
                                        borderRadius: '10px', 
                                        padding: '5px', 
                                        display: 'flex', 
                                        overflow: 'hidden',
                                        backgroundColor: 'var(--card-solid)',
                                        boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.05)'
                                    }}>
                                        {Object.values(stats.statusCounts).map((status, i) => (
                                            <div 
                                                key={i} 
                                                title={`${status.label}: ${status.count} tasks`}
                                                style={{ 
                                                    width: `${(status.count / Math.max(1, stats.totalStatusValues)) * 100}%`, 
                                                    backgroundColor: status.color,
                                                    cursor: 'pointer',
                                                    transition: 'filter 0.2s ease',
                                                    borderRadius: i === 0 ? '4px 0 0 4px' : (i === Object.values(stats.statusCounts).length - 1 && stats.totalStatusValues > 0 ? '0 4px 4px 0' : '0')
                                                }}
                                            />
                                        ))}
                                        {stats.totalStatusValues === 0 && <div style={{ width: '100%', backgroundColor: 'hsl(var(--color-border))', borderRadius: '4px' }}></div>}
                                    </div>
                                    <div style={{ width: '10px', height: '38px', backgroundColor: 'hsl(var(--color-border))', borderRadius: '0 6px 6px 0', marginLeft: '-1px' }} />
                                </div>
                                <div style={{ marginTop: '12px', fontSize: '15px', color: 'hsl(var(--color-text-primary))', fontWeight: 600 }}>
                                    {stats.completionPercent}% Done
                                </div>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '24px', flexWrap: 'wrap' }}>
                                {Object.values(stats.statusCounts).map((status, i) => (
                                    <div key={i} title={status.label} style={{ width: '24px', height: '10px', borderRadius: '3px', backgroundColor: status.color, cursor: 'pointer' }} className="legend-pill" />
                                ))}
                            </div>
                        </div>
                    </div>
                );
            case 'catFarm':
                return (
                    <div className="card-surface dash-widget" style={{
                        background: '#fff', // White house floor: a picture, the same in every palette
                        padding: '20px',
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'flex-end',
                        minHeight: '220px'
                    }}>
                         <div style={{ position: 'absolute', top: '20px', left: 0, right: 0, display: 'flex', justifyContent: 'center', zIndex: 10 }}>
                            <div className="widget-header-with-space" style={{ backgroundColor: 'rgba(255,255,255,0.9)', padding: '6px 20px', borderRadius: '30px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', border: '1px solid rgba(126, 34, 206, 0.2)', display: 'flex', alignItems: 'center' }}>
                                <h3 style={{ fontSize: '13px', fontWeight: 800, margin: 0, color: 'var(--dash-window-text, #7e22ce)', whiteSpace: 'nowrap' }}>
                                    {stats.totalTasks} tasks · {stats.completionPercent}% Done
                                </h3>
                                <div style={{ marginLeft: '10px', display: 'flex', alignItems: 'center' }}>
                                    <StatusColumnFilter
                                        options={statusColumnOptions}
                                        value={statusColFilters['catFarm'] ?? null}
                                        onChange={(key) => applyStatusColFilter('catFarm', key)}
                                        isOpen={statusMenuFor === 'catFarm'}
                                        onToggle={() => setStatusMenuFor(prev => (prev === 'catFarm' ? null : 'catFarm'))}
                                        onClose={() => setStatusMenuFor(null)}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* House Wall Background */}
                        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: '55%', backgroundColor: 'var(--dash-wall, #f3e8ff)', borderBottom: '6px solid var(--dash-wall-edge, #e9d5ff)', zIndex: 1 }}>
                            {/* Simple Window - Explicitly Styled */}
                            <div style={{ 
                                position: 'absolute', 
                                right: '40px', 
                                top: '15px', 
                                width: '60px', 
                                height: '50px', 
                                backgroundColor: '#ffffff', 
                                border: '4px solid var(--dash-window, #a855f7)', 
                                borderRadius: '6px', 
                                overflow: 'hidden', 
                                boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
                                display: 'flex',
                                flexDirection: 'column'
                            }}>
                                <div style={{ flex: 1, backgroundColor: '#7dd3fc' }} />
                                <div style={{ height: '3px', backgroundColor: 'var(--dash-window, #a855f7)' }} />
                                <div style={{ flex: 1, backgroundColor: '#0ea5e9' }} />
                                {/* Window Panes */}
                                <div style={{ position: 'absolute', top: 0, bottom: 0, left: '50%', width: '3px', backgroundColor: 'var(--dash-window, #a855f7)', transform: 'translateX(-50%)' }} />
                            </div>
                        </div>

                        <CatCushionFarm groups={stats.catGroups} />
                    </div>
                );
            case 'workStatusChart':
                return (
                    <div className="card-surface dash-widget" style={{
                        padding: '0 20px 20px',
                        minHeight: '340px' // slightly taller to accommodate legend
                    }}>
                        <div className="dash-widget__head widget-header-with-space" style={{ margin: '0 -20px 16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <h3 className="dash-widget__title">Work Status</h3>
                                <StatusColumnFilter
                                    options={statusColumnOptions}
                                    value={statusColFilters['workStatusChart'] ?? null}
                                    onChange={(key) => applyStatusColFilter('workStatusChart', key)}
                                    isOpen={statusMenuFor === 'workStatusChart'}
                                    onToggle={() => setStatusMenuFor(prev => (prev === 'workStatusChart' ? null : 'workStatusChart'))}
                                    onClose={() => setStatusMenuFor(null)}
                                />
                            </div>
                            <span className="dash-widget__icon" aria-hidden="true"><BarChart3 size={16} /></span>
                        </div>
                        
                        <div style={{ height: '260px', position: 'relative', marginTop: '20px' }}>
                            {(() => {
                                const maxValue = Math.max(...Object.values(stats.statusCounts).map(s => s.workloadCount), 5);
                                const rawStep = Math.ceil(maxValue / 5);
                                const niceSteps = [1, 2, 3, 4, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 250, 500];
                                const stepSize = niceSteps.find(n => n >= rawStep) || Math.ceil(rawStep / 50) * 50;
                                
                                const yCeiling = stepSize * 5;
                                const ySteps = [yCeiling, yCeiling - stepSize, yCeiling - stepSize * 2, yCeiling - stepSize * 3, yCeiling - stepSize * 4, 0];

                                return (
                                    <>
                                        {/* Background Grid Lines (Fixed) */}
                                        <div style={{ position: 'absolute', top: 0, left: '40px', right: 0, bottom: '40px', pointerEvents: 'none', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', zIndex: 0 }}>
                                            {ySteps.map(val => (
                                                <div key={val} style={{ width: '100%', borderTop: '1px solid var(--card-grid)', position: 'relative' }}></div>
                                            ))}
                                        </div>

                                        {/* Y-axis labels (Fixed) */}
                                        <div style={{ position: 'absolute', left: 0, top: 0, bottom: '40px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', fontSize: '11px', color: 'hsl(var(--color-text-tertiary))', textAlign: 'right', width: '30px', zIndex: 10 }}>
                                            {ySteps.map(val => (
                                                <span key={val}>{val}</span>
                                            ))}
                                        </div>

                                        {/* Chart Area wrapper with scroll */}
                                        <div className="interesting-scroll" style={{ 
                                            height: '100%', 
                                            marginLeft: '40px', 
                                            borderLeft: '1px solid hsl(var(--color-border))', 
                                            borderBottom: '1px solid hsl(var(--color-border))', 
                                            position: 'relative',
                                            overflowX: 'auto',
                                            overflowY: 'hidden',
                                            display: 'flex',
                                            alignItems: 'flex-end',
                                            paddingBottom: '40px', // Extra padding for x-labels
                                            paddingTop: '20px' // Space for bar top numbers
                                        }}>
                                            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '20px', paddingRight: '20px', paddingLeft: '16px', height: '100%', minWidth: 'min-content' }}>
                                                {/* Stacked Bars */}
                                                {Object.entries(stats.statusCounts)
                                                    .sort((a, b) => a[1].workloadCount - b[1].workloadCount)
                                                    .map(([label, status], i) => {
                                                        const barHeight = (status.workloadCount / yCeiling) * 200; // Adjusted for padding
                                                        const sortedPeople = Object.entries(status.people).sort((a, b) => b[1].count - a[1].count);

                                                        return (
                                                            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', width: '60px', position: 'relative' }}>
                                                                <div style={{ fontSize: '13px', fontWeight: 'bold', color: 'hsl(var(--color-text-primary))', marginBottom: '2px', position: 'absolute', bottom: `${Math.max(2, barHeight) + 4}px` }}>
                                                                    {status.workloadCount > 0 ? status.workloadCount : ''}
                                                                </div>
                                                                <div style={{ width: '100%', height: `${Math.max(2, barHeight)}px`, display: 'flex', flexDirection: 'column-reverse', borderRadius: '3px 3px 0 0', overflow: 'hidden', backgroundColor: 'var(--card-grid)', zIndex: 2 }}>
                                                                    {sortedPeople.map(([pName, pData], j) => (
                                                                        <div 
                                                                            key={j}
                                                                            title={`${label} - ${pName}: ${pData.count} tasks`}
                                                                            style={{
                                                                                width: '100%',
                                                                                height: `${(pData.count / status.workloadCount) * 100}%`,
                                                                                backgroundColor: (stats.peopleMap as Record<string, any>)[pName]?.color || '#cbd5e1',
                                                                                borderBottom: j < sortedPeople.length - 1 ? '1px solid rgba(255,255,255,0.1)' : 'none',
                                                                                display: 'flex',
                                                                                alignItems: 'center',
                                                                                justifyContent: 'center',
                                                                                color: 'white',
                                                                                fontSize: '10px',
                                                                                fontWeight: 'bold'
                                                                            }}
                                                                        >
                                                                            {(pData.count / status.workloadCount) * 100 > 15 ? pData.count : ''}
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                                <span title={status.label} style={{ position: 'absolute', top: '100%', marginTop: '10px', fontSize: '11px', color: 'hsl(var(--color-text-tertiary))', fontWeight: 600, textAlign: 'center', width: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                    {status.label}
                                                                </span>
                                                            </div>
                                                        );
                                                    })}
                                            </div>
                                        </div>
                                    </>
                                );
                            })()}
                        </div>

                        {/* People Legend */}
                        <div style={{ display: 'flex', gap: '16px', marginTop: '32px', padding: '12px 20px', borderTop: '1px solid var(--card-border)', flexWrap: 'wrap', justifyContent: 'center' }}>
                            {Object.values(stats.peopleMap)
                                .filter(person => person.name !== 'Unassigned')
                                .sort((a, b) => b.totalTasks - a.totalTasks)
                                .map((person, i) => (
                                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: person.color }}></div>
                                    <span style={{ fontSize: '11px', fontWeight: 500, color: 'hsl(var(--color-text-secondary))' }}>
                                        {person.name} <span style={{ color: 'hsl(var(--color-text-tertiary))', fontSize: '10px' }}>({person.totalTasks})</span>
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            case 'timeline':
                return renderTimeline(!!layout.sizes['timeline']);
            case 'boardUpdates':
                return (
                    <div className="card-surface dash-widget" style={{ display: 'flex', flexDirection: 'column' }}>
                        <div className="dash-widget__head widget-header-with-space">
                            <h3 className="dash-widget__title">{`${t.Board} Activity`}</h3>
                            <span className="dash-widget__icon" aria-hidden="true"><Clock size={16} /></span>
                        </div>
                        {/* Capped and scrolled rather than left to grow: grid rows size to
                            their tallest widget, so an unbounded feed would stretch the
                            Work Status chart beside it to match. */}
                        <div style={{ flex: 1, minHeight: 0, maxHeight: layout.sizes['boardUpdates'] ? undefined : '400px', overflowY: 'auto', padding: '8px 16px 12px' }}>
                            {logsLoading ? (
                                <div style={{ padding: '24px 0', textAlign: 'center', fontSize: '13px', color: 'hsl(var(--color-text-tertiary))' }}>
                                    Loading activity…
                                </div>
                            ) : recentLogs.length === 0 ? (
                                <div style={{ padding: '24px 0', textAlign: 'center', fontSize: '13px', color: 'hsl(var(--color-text-tertiary))' }}>
                                    No activity in this space folder yet.
                                </div>
                            ) : (
                                recentLogs.map(log => (
                                    <ActivityLogItem
                                        key={log.id}
                                        log={log}
                                        onClickTask={openTaskFromActivity}
                                        boardName={boardTitleById.get(log.metadata?.board_id || log.target_id || '')}
                                    />
                                ))
                            )}
                        </div>
                    </div>
                );
            default:
                return null;
        }
    };

    const activityFeed = logsLoading ? (
        <div className="sd__rail-empty">Loading activity…</div>
    ) : recentLogs.length === 0 ? (
        <div className="sd__rail-empty">{`No activity in this ${t.workspace} yet.`}</div>
    ) : (
        recentLogs.map(log => (
            <ActivityLogItem
                key={log.id}
                log={log}
                onClickTask={openTaskFromActivity}
                boardName={boardTitleById.get(log.metadata?.board_id || log.target_id || '')}
            />
        ))
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', backgroundColor: 'hsl(var(--color-bg-base, #f8fafc))' }}>
            
            {/* No page heading here: the top bar already shows "{space folder} Dashboard",
                so repeating it above the widgets only pushed them down. */}

            {newUi ? (
                <div style={{ flex: 1, overflowY: 'auto', padding: isMobile ? '8px 12px calc(var(--m-tabbar-h, 66px) + 36px)' : '28px 32px 40px' }}>
                    <SpacesDashboard
                        folderTitle={workspace.title}
                        // Same rule as the phone's Rename: the folder's owner or an admin, or a system admin.
                        canRename={(() => {
                            const role = workspaceRole({ workspace, userId: currentUser?.id, userWorkspaceRoles, systemRole: currentUser?.system_role });
                            return role === 'owner' || role === 'admin' || currentUser?.system_role === 'super_admin' || currentUser?.system_role === 'it_admin';
                        })()}
                        onRename={(next) => renameWorkspace(workspace.id, next)}
                        boards={workspaceBoards}
                        items={workspaceData.items}
                        columns={workspaceData.columns}
                        memberNames={workspaceMemberProfiles}
                        isLoading={workspaceData.groups === null && workspaceBoards.length > 0}
                        layout={layout.spaces}
                        onLayout={(spaces) => updateLayout(current => ({ ...current, spaces }))}
                        fixed={isMobile}
                        renderTimeline={renderTimeline}
                        activity={activityFeed}
                        onOpenBoard={(boardId) => useBoardStore.getState().setActiveBoard(boardId)}
                    />
                </div>
            ) : (
            /* Content Scrollable Area with DnD Context */
            <DndContext 
                sensors={isMobile ? noSensors : sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
            >
                <div style={{ flex: 1, overflowY: 'auto', padding: isMobile ? '8px 12px calc(var(--m-tabbar-h, 66px) + 36px)' : '32px' }}>
                    <div style={{ 
                        display: 'grid', 
                        gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : 'repeat(3, 1fr)', 
                        // Rows size to their content; each widget supplies its own minimum height
                        // (see DraggableDashboardWidget), so the Timeline can fold down to its header.
                        gridAutoRows: 'auto',
                        gap: isMobile ? '16px' : '24px' 
                    }}>
                        <SortableContext 
                            items={widgetOrder}
                            strategy={rectSortingStrategy}
                        >
                            {widgetOrder.map((id) => (
                                <DraggableDashboardWidget 
                                    key={id} 
                                    id={id} 
                                    span={isMobile ? 1 : layout.sizes[id]?.span ?? DEFAULT_SPAN[id] ?? 1}
                                    height={isMobile ? undefined : layout.sizes[id]?.height}
                                    compact={id === 'timeline'}
                                    fixed={isMobile}
                                    onResize={(size) => updateLayout(current => ({ ...current, sizes: { ...current.sizes, [id]: size } }))}
                                >
                                    {renderWidget(id)}
                                </DraggableDashboardWidget>
                            ))}
                        </SortableContext>
                    </div>
                </div>
                
                {/* Overlay for smoother dragging experience */}
                <DragOverlay adjustScale={true}>
                    {/* Simplified overlay logic can be added here if needed */}
                </DragOverlay>
            </DndContext>
            )}

            <style>{`
                @keyframes catSleep {
                    0%, 100% { transform: scale(1); opacity: 0.8; }
                    50% { transform: scale(1.05); opacity: 0.6; }
                }
                @keyframes catBob {
                    0% { transform: translateY(0) rotate(0deg); }
                    100% { transform: translateY(-4px) rotate(2deg); }
                }
                @keyframes wiggleLeg {
                    0% { transform: rotate(0deg); }
                    50% { transform: rotate(25deg); }
                    100% { transform: rotate(0deg); }
                }
                @keyframes wiggleLegAlt {
                    0% { transform: rotate(0deg); }
                    50% { transform: rotate(-25deg); }
                    100% { transform: rotate(0deg); }
                }

                .cat-leg.wiggle {
                    animation: wiggleLeg 0.3s infinite ease-in-out;
                }
                .cat-leg.wiggle-alt {
                    animation: wiggleLegAlt 0.3s infinite ease-in-out;
                    animation-delay: 0.15s;
                }
                
                .interesting-scroll::-webkit-scrollbar {
                    width: 6px;
                }
                .interesting-scroll::-webkit-scrollbar-thumb {
                    background: hsl(var(--color-border));
                    border-radius: 10px;
                }

                .cat-container {
                    transition: transform 0.2s ease;
                }
                .cat-container:hover {
                    transform: scale(1.15);
                    z-index: 100 !important;
                }
                .cat-tooltip {
                    position: absolute;
                    bottom: 100%;
                    left: 50%;
                    transform: translateX(-50%);
                    background: rgba(30, 41, 59, 0.95);
                    color: white;
                    padding: 6px 10px;
                    border-radius: 6px;
                    font-size: 11px;
                    white-space: nowrap;
                    pointer-events: none;
                    opacity: 0;
                    transition: opacity 0.2s ease, transform 0.2s ease;
                    margin-bottom: 8px;
                    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
                    z-index: 101;
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    max-width: 150px;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .cat-container:hover .cat-tooltip {
                    opacity: 1;
                    transform: translateX(-50%) translateY(-5px);
                }
                /* Cushion tooltips reuse the cat tooltip's look, but wrap (the
                   "+N more" one lists several statuses) and are raised above the
                   pile on hover so the cats sitting on top don't cover them. */
                .cushion-hit .cat-tooltip {
                    white-space: normal;
                    width: max-content;
                    max-width: 200px;
                    line-height: 1.5;
                    text-align: left;
                }
                .cushion-hit:hover {
                    z-index: 50;
                }
                .cushion-hit:hover .cat-tooltip {
                    opacity: 1;
                    transform: translateX(-50%) translateY(-5px);
                }
                .cushion-hit .cat-tooltip.edge-left {
                    left: 0;
                    transform: none;
                }
                .cushion-hit .cat-tooltip.edge-right {
                    left: auto;
                    right: 0;
                    transform: none;
                }
                .cushion-hit:hover .cat-tooltip.edge-left,
                .cushion-hit:hover .cat-tooltip.edge-right {
                    transform: translateY(-5px);
                }
                .cat-tooltip.edge-left::after,
                .cat-tooltip.edge-right::after {
                    display: none;
                }
                .cat-tooltip::after {
                    content: '';
                    position: absolute;
                    top: 100%;
                    left: 50%;
                    transform: translateX(-50%);
                    border-width: 5px;
                    border-style: solid;
                    border-color: rgba(30, 41, 59, 0.95) transparent transparent transparent;
                }
            `}</style>
        </div>
    );
};
