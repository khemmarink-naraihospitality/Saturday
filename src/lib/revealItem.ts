import { useBoardStore } from '../store/useBoardStore';

/**
 * Take someone to a task's row on its board, without opening the task: the board
 * opens on its Table, the task's group (and its parent, for a subtask) unfolds,
 * the table scrolls to the row and the row flashes (Table.tsx scrolls to
 * `highlightedItemId`, Row.tsx flashes it). Used for "you were assigned" (the
 * bell and the emailed link), where the person wants to see the task in its
 * place, not a popup they have to close to find it.
 *
 * The board's rows may not be loaded yet, so this waits for them (up to 20 s).
 */
export const revealItemRow = (boardId: string, itemId: string) => {
    const attempt = (): boolean => {
        const store = useBoardStore.getState();
        const board = store.boards.find(b => b.id === boardId);
        if (!board?.isDataLoaded) return false;

        const item = board.items.find(i => i.id === itemId);
        if (!item) return true; // deleted or archived since: the board just opens

        if ((board.activeViewId || 'main_table') !== 'main_table') store.setActiveView(boardId, 'main_table');
        // A collapsed group or parent means the row isn't in the list at all
        if (item.groupId && (board.collapsedGroups || []).includes(item.groupId)) store.toggleGroup(boardId, item.groupId);
        if (item.parentId && !(board.expandedItemIds || []).includes(item.parentId)) store.toggleItemExpansion(boardId, item.parentId);
        store.setActiveItem(null);
        store.setHighlightedItem(itemId);
        return true;
    };

    if (attempt()) return;
    const timer = setTimeout(() => unsubscribe(), 20000);
    const unsubscribe = useBoardStore.subscribe(() => {
        if (attempt()) { clearTimeout(timer); unsubscribe(); }
    });
};
