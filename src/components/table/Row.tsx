import React, { useRef, useEffect, useState } from 'react';
import type { Item, Column } from '../../types';
import { Cell } from './Cell';
import { GripVertical, MessageSquare, MessageCircle, ChevronRight, ChevronDown } from 'lucide-react';
import { usePermission } from '../../hooks/usePermission';
import { useBoardStore } from '../../store/useBoardStore';
import { itemUpdateSummary } from '../../lib/utils';
import { Check } from 'lucide-react';
import { useNewUi } from '../../lib/brand';

const CheckboxState = ({ itemId }: { itemId: string }) => {
    const isSelected = useBoardStore(state => state.selectedItemIds.includes(itemId));

    return (
        <div style={{
            width: '100%',
            height: '100%',
            backgroundColor: isSelected ? 'hsl(var(--color-brand-primary))' : 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '2px' // Inner radius
        }}>
            {isSelected && <Check size={12} color="white" strokeWidth={3} />}
        </div>
    );
};

export const Row = React.memo(({
    item,
    columns,
    groupColor,
    itemColumnWidth = 370,
    dragHandleProps,
    isSubItem,
    isExpanded,
    onToggleExpand
}: {
    item: Item,
    columns: Column[],
    groupColor?: string,
    itemColumnWidth?: number,
    dragHandleProps?: any,
    isSubItem?: boolean,
    isExpanded?: boolean,
    onToggleExpand?: () => void
}) => {
    const { can } = usePermission();
    // NHG draws no colour bar beside a group's rows (its header is tinted instead)
    const newUi = useNewUi();
    const rowRef = useRef<HTMLDivElement>(null);
    const highlightedItemId = useBoardStore(state => state.highlightedItemId);
    const hasSubItems = useBoardStore(state => {
        const board = state.boards.find(b => b.id === item.boardId);
        return board ? board.items.some(i => i.parentId === item.id && !i.isHidden) : false;
    });
    // The row a notification or emailed link points at glows for a moment
    const [isFlashing, setIsFlashing] = useState(false);

    useEffect(() => {
        if (highlightedItemId === item.id && rowRef.current) {
            rowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setIsFlashing(true);

            // Clear highlights immediately after scroll action is acknowledged
            const timer = setTimeout(() => {
                useBoardStore.getState().setHighlightedItem(null);
            }, 1000); // 1s reset
            return () => clearTimeout(timer);
        }
    }, [highlightedItemId, item.id]);

    useEffect(() => {
        if (!isFlashing) return;
        const timer = setTimeout(() => setIsFlashing(false), 3200);
        return () => clearTimeout(timer);
    }, [isFlashing]);

    const isSelected = useBoardStore(state => state.selectedItemIds.includes(item.id));
    // const isHighlighted = highlightedItemId === item.id; // Disabled

    const updateSummary = itemUpdateSummary(item);

    return (
        <div ref={rowRef} className={`table-row ${isSelected ? 'selected' : ''}${isFlashing ? ' row-flash' : ''}`} style={{
            height: '30px',
            maxHeight: '30px',
            boxSizing: 'border-box',
            position: 'relative',
            display: 'flex',
            opacity: item.isHidden ? 0.5 : 1,
            backgroundColor: isSelected
                ? 'hsl(var(--color-brand-primary-subtle))'
                : (item.isHidden ? 'hsl(var(--color-bg-subtle))' : 'transparent'),
            transition: 'background-color 0.5s ease'
        }}>
            {/* Visual Left Border */}
            {groupColor && !newUi && (
                <div style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: '6px',
                    backgroundColor: groupColor,
                    zIndex: 80
                }} />
            )}

            {/* Frozen First Column: Item Name */}
            <div className="table-cell sticky-col" data-item-col="true" style={{
                width: `${itemColumnWidth}px`,
                position: 'sticky', left: 0, zIndex: 70,
                backgroundColor: 'hsl(var(--color-bg-canvas))',
                borderRight: 'none',
                paddingLeft: groupColor ? (isSubItem ? '86px' : '14px') : (isSubItem ? '76px' : '8px'),
                display: 'flex', alignItems: 'center', gap: '8px',
                boxShadow: 'none'
            }}>
                {/* Drag Handle (Visible on Hover via CSS) */}
                {can('edit_items') && (
                    <div
                        {...dragHandleProps}
                        className="drag-handle"
                        style={{
                            cursor: 'grab',
                            color: 'hsl(var(--color-text-tertiary))',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            opacity: 0, // Hidden by default, shown on hover via CSS
                            transition: 'opacity 0.2s',
                            width: '16px',
                            marginLeft: '-4px' // Pull slightly left to align with group border area
                        }}
                    >
                        <GripVertical size={14} />
                    </div>
                )}

                {/* Row Checkbox */}
                <div
                    className="row-checkbox"
                    // Shift-click would otherwise also select the text between the two rows
                    onMouseDown={(e) => { if (e.shiftKey) e.preventDefault(); }}
                    onClick={(e) => {
                        e.stopPropagation();
                        const shift = e.shiftKey;
                        import('../../store/useBoardStore').then(({ useBoardStore }) => {
                            if (shift) {
                                window.getSelection()?.removeAllRanges();
                                useBoardStore.getState().selectItemRange(item.id);
                                return;
                            }
                            const isSelected = useBoardStore.getState().selectedItemIds.includes(item.id);
                            useBoardStore.getState().toggleItemSelection(item.id, !isSelected);
                        });
                    }}
                    style={{
                        width: '14px',
                        height: '14px',
                        border: '1px solid hsl(var(--color-border))',
                        borderRadius: '3px',
                        cursor: 'pointer',
                        backgroundColor: 'transparent',
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginLeft: '4px' // Space from drag handle
                    }}
                >
                    <CheckboxState itemId={item.id} />
                </div>

                {/* Expand Chevron (Visible on hover if has subitems or when expanded) */}
                {!isSubItem && (
                    <div
                        className="expand-chevron"
                        onClick={(e) => {
                            e.stopPropagation();
                            onToggleExpand?.();
                        }}
                        style={{
                            cursor: 'pointer',
                            color: 'hsl(var(--color-text-tertiary))',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            opacity: (isExpanded || hasSubItems) ? 1 : 0, // Show if has subitems or expanded. Will be shown on hover via CSS.
                            transition: 'opacity 0.2s, transform 0.2s, color 0.2s',
                            zIndex: 100,
                            width: '20px',
                            height: '30px',
                            marginLeft: '4px' // Space from checkbox
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.color = 'hsl(var(--color-brand-primary))'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.color = 'hsl(var(--color-text-tertiary))'; }}
                    >
                        {isExpanded ? <ChevronDown size={14} strokeWidth={3} /> : <ChevronRight size={14} strokeWidth={3} />}
                    </div>
                )}

                <div style={{ flex: 1, overflow: 'hidden', position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                        defaultValue={item.title}
                        readOnly={!can('edit_items')}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.currentTarget.blur();
                            }
                        }}
                        style={{
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            border: 'none',
                            background: 'transparent',
                            width: '100%',
                            fontSize: '13px',
                            color: isSubItem ? 'hsl(var(--color-text-secondary))' : 'inherit',
                            outline: 'none',
                            cursor: can('edit_items') ? 'text' : 'default',
                            pointerEvents: 'auto',
                            zIndex: 100,
                            position: 'relative'
                        }}
                        onFocus={(e) => {
                            if (can('edit_items')) {
                                e.currentTarget.parentElement!.style.backgroundColor = 'hsl(var(--color-bg-surface))';
                                e.currentTarget.style.paddingLeft = '4px';
                            }
                        }}
                        onBlur={(e) => {
                            // UI Cleanup
                            e.currentTarget.parentElement!.style.backgroundColor = 'transparent';
                            e.currentTarget.style.paddingLeft = '0';
                            
                            // Save Logic
                            if (!can('edit_items')) return;
                            const val = e.target.value.trim();
                            if (val && val !== item.title) {
                                import('../../store/useBoardStore').then(({ useBoardStore }) => {
                                    useBoardStore.getState().updateItemTitle(item.id, val, true);
                                });
                            } else {
                                // Reset if empty
                                e.target.value = item.title;
                            }
                        }}
                    />

                </div>

                {/* Chat/Open Icon (Always Visible) - Moved outside overflow container */}
                <div
                    onClick={(e) => {
                        e.stopPropagation();
                        import('../../store/useBoardStore').then(({ useBoardStore }) => {
                            useBoardStore.getState().setActiveItem(item.id);
                        });
                    }}
                    title={'Open comments'}
                    style={{
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        // NHG writes the count beside the bubble, so it takes the room it needs
                        width: newUi ? 'auto' : '24px',
                        minWidth: newUi ? '24px' : undefined,
                        padding: newUi ? '0 4px' : undefined,
                        height: '24px',
                        borderRadius: '4px',
                        // Blue if updates within 14 days, else gray
                        color: (() => {
                            if (!updateSummary.lastAt) return 'hsl(var(--color-text-tertiary))';
                            const daysSinceLastUpdate = Math.floor((Date.now() - new Date(updateSummary.lastAt).getTime()) / (1000 * 60 * 60 * 24));
                            return daysSinceLastUpdate <= 14
                                ? 'hsl(var(--color-brand-primary))'
                                : 'hsl(var(--color-text-tertiary))';
                        })(),
                        transition: 'background-color 0.2s, color 0.2s',
                        zIndex: 10,
                        flexShrink: 0, // Prevent shrinking
                        marginRight: '8px' // Right spacing
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = 'hsl(var(--color-bg-hover))';
                        if (!updateSummary.count) e.currentTarget.style.color = 'hsl(var(--color-brand-primary))';
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent';
                        if (!updateSummary.count) e.currentTarget.style.color = 'hsl(var(--color-text-tertiary))';
                    }}
                >
                    {newUi ? (
                        // NHG: a round speech bubble with the count written beside it
                        <span className="nhg-comment-btn">
                            <MessageCircle size={16} />
                            {updateSummary.count > 0 && <span className="nhg-comment-btn__count">{updateSummary.count}</span>}
                        </span>
                    ) : (
                        <div style={{ position: 'relative', display: 'flex' }}>
                            <MessageSquare size={18} />

                            {/* Update Count Badge */}
                            {updateSummary.count > 0 && (
                                <div style={{
                                    position: 'absolute',
                                    top: '-4px', // Adjusted top
                                    right: '-4px', // Adjusted right to be closer
                                    backgroundColor: 'hsl(var(--color-brand-primary))',
                                    color: 'white',
                                    fontSize: '8px', // Smaller font
                                    fontWeight: 700,
                                    width: '12px', // Fixed equal width
                                    height: '12px', // Fixed equal height
                                    borderRadius: '50%', // Perfect Circle
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    border: '2px solid white',
                                    boxSizing: 'content-box',
                                    zIndex: 20,
                                    lineHeight: '1' // Center vertically
                                }}>
                                    {updateSummary.count}
                                </div>
                            )}
                        </div>
                    )}
                </div>


            </div>

            {
                columns.map((col) => (
                    <div key={col.id} data-col-id={col.id} className="table-col" style={{
                        width: `${col.width || 150}px`,
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column'
                    }}>
                        <Cell 
                            itemId={item.id} 
                            boardId={item.boardId}
                            column={col} 
                            value={item.values[col.id]}
                            groupColor={groupColor} 
                            isSubItem={isSubItem}
                            item={col.type === 'formula' ? item : undefined}
                        />
                    </div>
                ))
            }

            <div className="table-cell" style={{ width: '50px' }}></div>

            {/* Inline Style for Hover Effect (simpler than global CSS for now) */}
            <style>{`
                .table-row:hover .drag-handle {
                    opacity: 1 !important;
                }
                .table-row:hover .expand-chevron {
                    opacity: 1 !important;
                }
                .table-row:hover .open-btn {
                    opacity: 1 !important;
                    display: flex !important;
                }
            `}</style>
        </div>
    );
});
