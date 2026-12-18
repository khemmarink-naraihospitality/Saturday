import { useRef, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';

/*
 * One movable, resizable block of NHG's dashboard (a Space's card, the
 * Timeline): dragged by its grip to reorder, sized by its bottom-right corner —
 * width snaps to whole columns of the tile grid, height follows the pointer.
 * Saturday's widgets have their own (DraggableDashboardWidget in the page).
 */

export const TILE_COLUMNS = 12;
export const TILE_GAP = 16;
export const MIN_TILE_HEIGHT = 120;

export interface TileSize { span: number; height?: number }

export const DashboardTile = ({ id, span, height, heightIsMin = false, minSpan, className, fixed, onResize, children }: {
    id: string;
    span: number;
    /** Pixels once the user has dragged the corner; undefined sizes to content. */
    height?: number;
    /** A Space card: the height is a floor, never less than what the card holds (it can only be made taller). */
    heightIsMin?: boolean;
    minSpan: number;
    className?: string;
    /** The phone: one column, nothing to drag or resize. */
    fixed?: boolean;
    onResize: (next: { span: number; height: number }) => void;
    children: ReactNode;
}) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
    const tile = useRef<HTMLDivElement | null>(null);

    const style: CSSProperties = {
        transform: CSS.Translate.toString(transform),
        transition: transition ? 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)' : undefined,
        willChange: transform ? 'transform' : undefined,
        zIndex: isDragging ? 100 : 1,
        opacity: isDragging ? 0.8 : 1,
        gridColumn: `span ${span}`,
        // A card someone sized keeps that size (or what it holds, if more) instead of stretching to its row.
        ...(height ? (heightIsMin ? { minHeight: `${height}px`, alignSelf: 'start' } : { height: `${height}px` }) : {}),
        touchAction: fixed ? undefined : 'none',
    };

    const startResize = (e: ReactPointerEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        const handle = e.currentTarget;
        const el = tile.current;
        const grid = el?.parentElement;
        if (!el || !grid) return;
        handle.setPointerCapture(e.pointerId);

        const startX = e.clientX, startY = e.clientY, startW = el.offsetWidth, startH = el.offsetHeight;
        const colW = (grid.clientWidth - (TILE_COLUMNS - 1) * TILE_GAP) / TILE_COLUMNS;
        const spanFor = (width: number) => Math.min(TILE_COLUMNS, Math.max(minSpan, Math.round((width + TILE_GAP) / (colW + TILE_GAP))));

        // Sized straight on the DOM node while the pointer moves (once a frame);
        // React only hears about the result on release.
        let frame = 0;
        let latest = { span: spanFor(startW), height: startH };
        const move = (ev: PointerEvent) => {
            latest = { span: spanFor(startW + ev.clientX - startX), height: Math.max(MIN_TILE_HEIGHT, Math.round(startH + ev.clientY - startY)) };
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                el.style.gridColumn = `span ${latest.span}`;
                if (heightIsMin) el.style.minHeight = `${latest.height}px`;
                else el.style.height = `${latest.height}px`;
            });
        };
        const prevTransition = el.style.transition;
        const prevSelect = document.body.style.userSelect;
        const end = () => {
            cancelAnimationFrame(frame);
            handle.removeEventListener('pointermove', move);
            handle.removeEventListener('pointerup', end);
            handle.removeEventListener('pointercancel', end);
            el.style.transition = prevTransition;
            document.body.style.userSelect = prevSelect;
            onResize(latest);
        };
        el.style.transition = 'none';
        document.body.style.userSelect = 'none';
        handle.addEventListener('pointermove', move);
        handle.addEventListener('pointerup', end);
        handle.addEventListener('pointercancel', end);
    };

    return (
        <div
            ref={node => { tile.current = node; setNodeRef(node); }}
            style={style}
            className={`sd-tile${className ? ` ${className}` : ''}${isDragging ? ' is-dragging' : ''}`}
        >
            {children}
            {!fixed && (
                <>
                    <div className="sd-tile__grip" {...attributes} {...listeners} title="Drag to move" aria-label="Drag to move">
                        <GripVertical size={14} />
                    </div>
                    <div className="sd-tile__resize" onPointerDown={startResize} title="Drag to resize" />
                </>
            )}
        </div>
    );
};
