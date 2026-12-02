import React, { useState, useRef } from 'react';
import { itemColumns } from '../../lib/columnScope';
import { Search, Filter, ArrowUpDown, LayoutPanelLeft, ChevronDown, LayoutGrid, Eye, EyeOff, Link2, Plus, SlidersHorizontal } from 'lucide-react';
import { useBoardStore } from '../../store/useBoardStore';
import { createPortal } from 'react-dom';
import { LinkGroupModal } from './LinkGroupModal';
import { BoardViewsTabs } from './BoardViewsTabs';
import { tintLabel, LABEL_TEXT } from '../../lib/labelTint';
import { useNewUi } from '../../lib/brand';
import { useTerms } from '../../lib/terms';

export const BoardViewsToolbar = () => {
    const addItem = useBoardStore(state => state.addItem);
    const addGroup = useBoardStore(state => state.addGroup);
    const activeBoardId = useBoardStore(state => state.activeBoardId);
    const firstGroupId = useBoardStore(state => state.boards.find(b => b.id === state.activeBoardId)?.groups[0]?.id);
    const activeBoardMembers = useBoardStore(state => state.activeBoardMembers);
    // NHG puts New Item at the right-hand end of the toolbar, its menu opening
    // below it, and uses its own words (src/lib/terms.ts)
    const newUi = useNewUi();
    const t = useTerms();
    
    const [showDropdown, setShowDropdown] = useState(false);
    const [showLinkGroupModal, setShowLinkGroupModal] = useState(false);
    const [showSortDropdown, setShowSortDropdown] = useState(false);
    const [showFilterDropdown, setShowFilterDropdown] = useState(false);
    const [showGroupByDropdown, setShowGroupByDropdown] = useState(false);
    const [isSearchFocused, setIsSearchFocused] = useState(false);
    
    const dropdownBtnRef = useRef<HTMLButtonElement>(null);
    const sortBtnRef = useRef<HTMLDivElement>(null);
    const filterBtnRef = useRef<HTMLDivElement>(null);
    const groupByBtnRef = useRef<HTMLDivElement>(null);

    const handleAddItem = () => {
        if (activeBoardId && firstGroupId) {
            addItem(`New ${t.Item}`, firstGroupId);
        }
    };

    const handleAddGroup = () => {
        if (activeBoardId) {
            addGroup(`${t.Group} Title`);
            setShowDropdown(false);
        }
    };

    const handleOpenLinkGroup = () => {
        setShowDropdown(false);
        setShowLinkGroupModal(true);
    };

    const toggleFilter = (columnId: string, val: string) => {
        if (!activeBoardId) return;
        const board = useBoardStore.getState().boards.find(b => b.id === activeBoardId);
        if (!board) return;
        const currentFilters = [...(board.filters || [])];
        const existingFilterIdx = currentFilters.findIndex(f => f.columnId === columnId);

        if (existingFilterIdx !== -1) {
            const values = [...currentFilters[existingFilterIdx].values];
            if (values.includes(val)) {
                currentFilters[existingFilterIdx].values = values.filter(v => v !== val);
                if (currentFilters[existingFilterIdx].values.length === 0) {
                    currentFilters.splice(existingFilterIdx, 1);
                }
            } else {
                currentFilters[existingFilterIdx].values.push(val);
            }
        } else {
            currentFilters.push({ columnId, values: [val] });
        }
        useBoardStore.getState().setBoardFilters(activeBoardId, currentFilters);
    };

    // The primary action: New Item, with a menu for a new or linked group.
    const primaryAction = (
        <div className={newUi ? 'cmd-add' : 'board-primary-action'} style={newUi ? { position: 'relative' } : { display: 'flex', height: '32px', position: 'relative' }}>
            <button
                onClick={handleAddItem}
                style={newUi ? undefined : {
                    backgroundColor: 'hsl(var(--color-brand-primary))',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px 0 0 4px',
                    padding: '0 12px',
                    fontSize: '14px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    boxShadow: '0 2px 4px hsl(var(--color-brand-primary) / 0.15)'
                }}
            >
                {newUi && <Plus size={16} strokeWidth={2.4} aria-hidden="true" />}
                {`New ${t.Item}`}
            </button>
            <button 
                ref={dropdownBtnRef}
                className={newUi ? 'cmd-add-more' : undefined}
                aria-label={newUi ? 'More ways to add' : undefined}
                onClick={() => setShowDropdown(!showDropdown)}
                style={newUi ? undefined : {
                    backgroundColor: 'hsl(var(--color-brand-primary))',
                    color: 'white',
                    border: 'none',
                    borderLeft: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '0 4px 4px 0',
                    padding: '0 6px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                }}
            >
                <ChevronDown size={16} />
            </button>
            
            {showDropdown && dropdownBtnRef.current && createPortal(
                <>
                    <div 
                        style={{ position: 'fixed', inset: 0, zIndex: 9998 }} 
                        onClick={() => setShowDropdown(false)} 
                    />
                    <div style={newUi ? {
                        // At the right edge there is no room beside it: open below, right-aligned
                        position: 'fixed',
                        top: dropdownBtnRef.current.getBoundingClientRect().bottom + 6,
                        right: window.innerWidth - dropdownBtnRef.current.getBoundingClientRect().right,
                        backgroundColor: 'white',
                        border: '1px solid hsl(var(--color-border))',
                        borderRadius: '8px',
                        padding: '8px 0',
                        display: 'flex',
                        flexDirection: 'column',
                        boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
                        zIndex: 9999,
                        width: '220px'
                    } : {
                        position: 'fixed',
                        top: dropdownBtnRef.current.getBoundingClientRect().top, // Align with top of button
                        left: dropdownBtnRef.current.getBoundingClientRect().right + 8, // Position to the RIGHT
                        backgroundColor: 'white',
                        border: '1px solid hsl(var(--color-border))',
                        borderRadius: '8px',
                        padding: '8px 0',
                        display: 'flex',
                        flexDirection: 'column',
                        boxShadow: '4px 4px 16px rgba(0,0,0,0.15)', // Adjusted shadow for right position
                        zIndex: 9999,
                        width: '220px'
                    }}>
                        <div 
                            onClick={handleAddGroup}
                            style={dropdownItemStyle}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--color-bg-hover))'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        >
                            <LayoutGrid size={16} />
                            <span>{`New ${t.group}`}</span>
                        </div>
                        <div
                            onClick={handleOpenLinkGroup}
                            style={dropdownItemStyle}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--color-bg-hover))'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        >
                            <Link2 size={16} />
                            <span>{`Link to other ${t.group}`}</span>
                        </div>
                    </div>
                </>,
                document.body
            )}
        </div>
    );

    // NHG: Filter, Sort, Group by and Hide live in one Options menu; their pickers open beside it
    const [showToolsMenu, setShowToolsMenu] = useState(false);
    const toolsBtnRef = useRef<HTMLDivElement>(null);
    const showHiddenItems = useBoardStore(state => state.showHiddenItems);
    const boardFilters = useBoardStore(state => state.boards.find(b => b.id === state.activeBoardId)?.filters);
    const boardSort = useBoardStore(state => state.boards.find(b => b.id === state.activeBoardId)?.sort);
    const boardGroupBy = useBoardStore(state => state.boards.find(b => b.id === state.activeBoardId)?.groupByColumnId);
    const boardColumns = useBoardStore(state => state.boards.find(b => b.id === state.activeBoardId)?.columns);
    const colTitle = (id?: string | null) => boardColumns?.find(c => c.id === id)?.title || '';
    const filterCount = (boardFilters || []).reduce((n, f) => n + f.values.length, 0);
    const filterSummary = filterCount ? String(filterCount) : '';
    const sortSummary = boardSort ? colTitle(boardSort.columnId) : '';
    const groupSummary = boardGroupBy ? colTitle(boardGroupBy) : '';
    const activeToolCount = (filterCount ? 1 : 0) + (boardSort ? 1 : 0) + (boardGroupBy ? 1 : 0);
    const popTop = (el: HTMLElement) => newUi ? el.getBoundingClientRect().top : el.getBoundingClientRect().bottom + 8;
    const popLeft = (el: HTMLElement) => {
        const r = el.getBoundingClientRect();
        if (!newUi) return r.left;
        // beside the menu, on whichever side has room for a 290px picker
        return r.right + 8 + 290 > window.innerWidth ? Math.max(8, r.left - 8 - 290) : r.right + 8;
    };

    const rows = (
        <>
                <div 
                    ref={filterBtnRef}
                    className={newUi ? 'cmd-menu-row' : undefined}
                    style={newUi ? undefined : toolbarItemStyle}
                    onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                >
                    <Filter size={newUi ? 15 : 16} />
                    <span>Filter</span>{newUi && filterSummary && <em className="cmd-menu-row__val">{filterSummary}</em>}
                    {!newUi && <ChevronDown size={14} />}
                </div>

                {showFilterDropdown && filterBtnRef.current && activeBoardId && createPortal(
                    <>
                        <div 
                            style={{ position: 'fixed', inset: 0, zIndex: 9998 }} 
                            onClick={() => setShowFilterDropdown(false)} 
                        />
                        <div style={{
                            position: 'fixed',
                            top: popTop(filterBtnRef.current),
                            left: popLeft(filterBtnRef.current),
                            backgroundColor: 'white',
                            border: '1px solid hsl(var(--color-border))',
                            borderRadius: '8px',
                            padding: '12px',
                            display: 'flex',
                            flexDirection: 'column',
                            boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
                            zIndex: 9999,
                            width: '280px',
                            gap: '12px'
                        }}>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: 'hsl(var(--color-text-tertiary))', textTransform: 'uppercase' }}>Filter by</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto' }}>
                                {/* Group Filters */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                    <div style={{ fontSize: '13px', fontWeight: 500 }}>{t.Group}</div>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                        {useBoardStore.getState().boards.find(b => b.id === activeBoardId)?.groups.map(group => {
                                            const board = useBoardStore.getState().boards.find(b => b.id === activeBoardId);
                                            const currentFilters = board?.filters || [];
                                            const isActive = currentFilters.some(f => f.columnId === '__group__' && f.values.includes(group.id));
                                            
                                            return (
                                                <button
                                                    key={group.id}
                                                    onClick={() => toggleFilter('__group__', group.id)}
                                                    style={{
                                                        padding: '2px 8px',
                                                        borderRadius: '12px',
                                                        fontSize: '11px',
                                                        border: 'none',
                                                        backgroundColor: isActive ? group.color : 'hsl(var(--color-bg-subtle))',
                                                        color: isActive ? LABEL_TEXT : 'hsl(var(--color-text-secondary))',
                                                        cursor: 'pointer',
                                                        transition: 'all 0.1s'
                                                    }}
                                                >
                                                    {group.title}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                                {/* Column Filters */}
                                {itemColumns(useBoardStore.getState().boards.find(b => b.id === activeBoardId)?.columns || []).filter(c => ['status', 'dropdown', 'people'].includes(c.type)).map(col => (
                                    <div key={col.id} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                        <div style={{ fontSize: '13px', fontWeight: 500 }}>{col.title}</div>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                            {col.type === 'people' ? (
                                                activeBoardMembers.map(member => {
                                                    const board = useBoardStore.getState().boards.find(b => b.id === activeBoardId);
                                                    const currentFilters = board?.filters || [];
                                                    const val = member.user_id;
                                                    const isActive = currentFilters.some(f => f.columnId === col.id && f.values.includes(val));
                                                    const profileData = Array.isArray(member.profiles) ? member.profiles[0] : member.profiles;
                                                    const profile = profileData || {};
                                                    const name = profile.full_name || profile.email || 'Unknown';

                                                    return (
                                                        <button
                                                            key={val}
                                                            onClick={() => toggleFilter(col.id, val)}
                                                            style={{
                                                                padding: '2px 8px',
                                                                borderRadius: '12px',
                                                                fontSize: '11px',
                                                                border: 'none',
                                                                backgroundColor: isActive ? 'hsl(var(--color-brand-primary))' : 'hsl(var(--color-bg-subtle))',
                                                                color: isActive ? LABEL_TEXT : 'hsl(var(--color-text-secondary))',
                                                                cursor: 'pointer',
                                                                transition: 'all 0.1s'
                                                            }}
                                                        >
                                                            {name}
                                                        </button>
                                                    );
                                                })
                                            ) : (col.options || []).map(opt => {
                                                const board = useBoardStore.getState().boards.find(b => b.id === activeBoardId);
                                                const currentFilters = board?.filters || [];
                                                const val = opt.id || opt.label;
                                                const isActive = currentFilters.some(f => f.columnId === col.id && f.values.includes(val));

                                                return (
                                                    <button
                                                        key={opt.id}
                                                        onClick={() => toggleFilter(col.id, val)}
                                                        style={{
                                                            padding: '2px 8px',
                                                            borderRadius: '12px',
                                                            fontSize: '11px',
                                                            border: 'none',
                                                            backgroundColor: isActive ? tintLabel(opt.color) : 'hsl(var(--color-bg-subtle))',
                                                            color: isActive ? LABEL_TEXT : 'hsl(var(--color-text-secondary))',
                                                            cursor: 'pointer',
                                                            transition: 'all 0.1s'
                                                        }}
                                                    >
                                                        {opt.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <button 
                                onClick={() => activeBoardId && useBoardStore.getState().setBoardFilters(activeBoardId, [])}
                                style={{
                                    marginTop: '8px',
                                    padding: '6px',
                                    fontSize: '12px',
                                    color: 'hsl(var(--color-brand-primary))',
                                    border: 'none',
                                    background: 'none',
                                    cursor: 'pointer',
                                    textAlign: 'left'
                                }}
                            >
                                Clear all filters
                            </button>
                        </div>
                    </>,
                    document.body
                )}

                <div 
                    ref={sortBtnRef}
                    className={newUi ? 'cmd-menu-row' : undefined}
                    style={newUi ? undefined : toolbarItemStyle}
                    onClick={() => setShowSortDropdown(!showSortDropdown)}
                >
                    <ArrowUpDown size={newUi ? 15 : 16} />
                    <span>Sort</span>{newUi && sortSummary && <em className="cmd-menu-row__val">{sortSummary}</em>}
                </div>

                {showSortDropdown && sortBtnRef.current && activeBoardId && createPortal(
                    <>
                        <div 
                            style={{ position: 'fixed', inset: 0, zIndex: 9998 }} 
                            onClick={() => setShowSortDropdown(false)} 
                        />
                        <div style={{
                            position: 'fixed',
                            top: popTop(sortBtnRef.current),
                            left: popLeft(sortBtnRef.current),
                            backgroundColor: 'white',
                            border: '1px solid hsl(var(--color-border))',
                            borderRadius: '8px',
                            padding: '8px 0',
                            display: 'flex',
                            flexDirection: 'column',
                            boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
                            zIndex: 9999,
                            width: '200px'
                        }}>
                            <div style={{ padding: '8px 16px', fontSize: '11px', fontWeight: 600, color: 'hsl(var(--color-text-tertiary))', textTransform: 'uppercase' }}>Sort by</div>
                            <div 
                                onClick={() => {
                                    useBoardStore.getState().setSort(activeBoardId, null);
                                    setShowSortDropdown(false);
                                }}
                                style={dropdownItemStyle}
                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--color-bg-hover))'}
                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                            >
                                <span style={{ fontSize: '13px' }}>None</span>
                            </div>
                            {itemColumns(useBoardStore.getState().boards.find(b => b.id === activeBoardId)?.columns || []).map(col => (
                                <div 
                                    key={col.id}
                                    onClick={() => {
                                        const board = useBoardStore.getState().boards.find(b => b.id === activeBoardId);
                                        const currentSort = board?.sort;
                                        const nextDirection = (currentSort?.columnId === col.id && currentSort.direction === 'asc') ? 'desc' : 'asc';
                                        useBoardStore.getState().setSort(activeBoardId, { columnId: col.id, direction: nextDirection });
                                        setShowSortDropdown(false);
                                    }}
                                    style={dropdownItemStyle}
                                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--color-bg-hover))'}
                                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                >
                                    <span style={{ fontSize: '13px' }}>{col.title}</span>
                                    {useBoardStore.getState().boards.find(b => b.id === activeBoardId)?.sort?.columnId === col.id && (
                                        <span style={{ fontSize: '10px', marginLeft: 'auto', opacity: 0.6 }}>
                                            {useBoardStore.getState().boards.find(b => b.id === activeBoardId)?.sort?.direction === 'asc' ? 'ASC' : 'DESC'}
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </>,
                    document.body
                )}

                <div 
                    ref={groupByBtnRef}
                    className={newUi ? 'cmd-menu-row' : undefined}
                    style={newUi ? undefined : toolbarItemStyle}
                    onClick={() => setShowGroupByDropdown(!showGroupByDropdown)}
                >
                    <LayoutPanelLeft size={newUi ? 15 : 16} />
                    <span>Group by</span>{newUi && groupSummary && <em className="cmd-menu-row__val">{groupSummary}</em>}
                </div>

                {showGroupByDropdown && groupByBtnRef.current && activeBoardId && createPortal(
                    <>
                        <div 
                            style={{ position: 'fixed', inset: 0, zIndex: 9998 }} 
                            onClick={() => setShowGroupByDropdown(false)} 
                        />
                        <div style={{
                            position: 'fixed',
                            top: popTop(groupByBtnRef.current),
                            left: popLeft(groupByBtnRef.current),
                            backgroundColor: 'white',
                            border: '1px solid hsl(var(--color-border))',
                            borderRadius: '8px',
                            padding: '8px 0',
                            display: 'flex',
                            flexDirection: 'column',
                            boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
                            zIndex: 9999,
                            width: '200px'
                        }}>
                            <div style={{ padding: '8px 16px', fontSize: '11px', fontWeight: 600, color: 'hsl(var(--color-text-tertiary))', textTransform: 'uppercase' }}>Group by</div>
                            <div 
                                onClick={() => {
                                    useBoardStore.getState().setBoardGroupBy(activeBoardId, null);
                                    setShowGroupByDropdown(false);
                                }}
                                style={dropdownItemStyle}
                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--color-bg-hover))'}
                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                            >
                                <span style={{ fontSize: '13px' }}>{`Default (${t.Groups})`}</span>
                            </div>
                            {itemColumns(useBoardStore.getState().boards.find(b => b.id === activeBoardId)?.columns || []).filter(c => ['status', 'dropdown', 'people'].includes(c.type)).map(col => (
                                <div 
                                    key={col.id}
                                    onClick={() => {
                                        useBoardStore.getState().setBoardGroupBy(activeBoardId, col.id);
                                        setShowGroupByDropdown(false);
                                    }}
                                    style={dropdownItemStyle}
                                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--color-bg-hover))'}
                                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                >
                                    <span style={{ fontSize: '13px' }}>{col.title}</span>
                                    {useBoardStore.getState().boards.find(b => b.id === activeBoardId)?.groupByColumnId === col.id && (
                                        <span style={{ fontSize: '10px', marginLeft: 'auto', color: 'hsl(var(--color-brand-primary))' }}>●</span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </>,
                    document.body
                )}

                <div 
                    className={newUi ? 'cmd-menu-row' : undefined}
                    style={newUi ? undefined : toolbarItemStyle}
                    onClick={() => useBoardStore.getState().toggleShowHiddenItems()}
                >
                    {showHiddenItems ? <Eye size={newUi ? 15 : 16} /> : <EyeOff size={newUi ? 15 : 16} />}
                    <span>Hide</span>
                    {newUi && <span className={`cmd-switch${showHiddenItems ? '' : ' is-on'}`} aria-hidden="true" />}
                </div>
        </>
    );

    return (
        <>
        <div className={newUi ? 'cmd-bar' : undefined} style={newUi ? undefined : {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 0', // Removed horizontal padding to align with container, adjusted vertical
            marginTop: '16px', // Gap above toolbar
            backgroundColor: 'hsl(var(--color-bg-canvas))',
        }}>
            {/* NHG: one command bar — the views, then search, tools and New Task */}
            {newUi && <BoardViewsTabs />}
            {newUi && <div className="cmd-spacer" />}

            {/* Toolbar Items: Primary Action & Tools */}
            <div style={newUi ? { display: 'contents' } : { display: 'flex', alignItems: 'center', gap: '16px' }}>
                {!newUi && primaryAction}

                <div 
                    className={newUi ? 'cmd-search glass-chip' : undefined}
                    style={newUi ? undefined : { 
                        ...toolbarItemStyle, 
                        padding: '0 8px', 
                        gap: '4px',
                        border: isSearchFocused ? '1px solid hsl(var(--color-brand-primary))' : 'none',
                        backgroundColor: isSearchFocused ? 'white' : 'transparent',
                        boxShadow: isSearchFocused ? '0 0 0 2px rgba(var(--color-brand-primary-rgb), 0.1)' : 'none',
                        transition: 'all 0.2s'
                    }}
                >
                    <Search size={newUi ? 15 : 16} />
                    <input
                        type="text"
                        aria-label={`Search ${t.items}`}
                        placeholder={`Search ${t.items}...`}
                        value={useBoardStore(state => state.searchQuery)}
                        onChange={(e) => useBoardStore.getState().setSearchQuery(e.target.value)}
                        onFocus={() => setIsSearchFocused(true)}
                        onBlur={() => setIsSearchFocused(false)}
                        style={newUi ? undefined : {
                            border: 'none',
                            background: 'none',
                            outline: 'none',
                            fontSize: '14px',
                            color: 'hsl(var(--color-text-primary))',
                            width: '100px',
                            padding: '4px 0'
                        }}
                    />
                </div>
                

                {/* NHG: the four tools sit together in one glass capsule */}
                {newUi ? (
                    <div className="cmd-tools glass-chip">
                        <div
                            ref={toolsBtnRef}
                            className="cmd-tool"
                            role="button"
                            aria-haspopup="menu"
                            aria-expanded={showToolsMenu}
                            onClick={() => setShowToolsMenu(v => !v)}
                        >
                            <SlidersHorizontal size={15} />
                            <span>Options</span>
                            {activeToolCount > 0 && <span className="cmd-tool__badge">{activeToolCount}</span>}
                            <ChevronDown size={13} />
                        </div>
                    </div>
                ) : rows}
                {newUi && showToolsMenu && toolsBtnRef.current && createPortal(
                    <>
                        <div style={{ position: 'fixed', inset: 0, zIndex: 9996 }} onClick={() => setShowToolsMenu(false)} />
                        <div
                            className="cmd-menu glass-pop"
                            role="menu"
                            style={{ position: 'fixed', top: toolsBtnRef.current.getBoundingClientRect().bottom + 8, left: Math.max(8, toolsBtnRef.current.getBoundingClientRect().right - 232), zIndex: 9997 }}
                        >
                            {rows}
                        </div>
                    </>,
                    document.body
                )}
            </div>

            {/* Right Side: Empty (NHG: New Item) */}
            {newUi ? primaryAction : <div />}
        </div>
        {showLinkGroupModal && (
            <LinkGroupModal onClose={() => setShowLinkGroupModal(false)} />
        )}
        </>
    );
};

const toolbarItemStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '14px',
    color: 'hsl(var(--color-text-secondary))',
    cursor: 'pointer',
    padding: '4px 8px',
    borderRadius: '4px',
    transition: 'background-color 0.2s',
};

const dropdownItemStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '10px 16px',
    fontSize: '14px',
    color: 'hsl(var(--color-text-primary))',
    cursor: 'pointer',
    transition: 'background-color 0.1s',
};
