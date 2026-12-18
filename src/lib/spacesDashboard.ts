import type { Column, Item } from '../types';
import { deadlineColumnsOf, deadlineOf, statusColumnsOf, statusKind } from './boardSummary';

/*
 * The NHG dashboard's numbers: one card per Space (board) of the Space Folder,
 * and the four totals above them. Pure (no React, no store), read from the rows
 * the dashboard already fetched (snake_case, so only `id`, `board_id`,
 * `parent_id`, `is_hidden` and `values` are used here).
 *
 * The rules are the AI Summary tab's, so the two never disagree: top-level,
 * non-hidden tasks only; "done" is read from the board's first Status column by
 * what the label says (statusKind); a task whose status is skipped or cancelled
 * is left out of the counts; a task's deadline is its first Due date, then a
 * Timeline's end, then a Date that isn't a start date.
 */

export interface DashItem { id: string; board_id: string; parent_id?: string | null; is_hidden?: boolean | null; values?: Record<string, unknown> | null }
export interface DashColumn { id: string; board_id: string; type: string; title?: string; order?: number | null; options?: unknown; scope?: string | null; group_id?: string | null }

export interface SpaceStat {
    boardId: string;
    title: string;
    total: number;      // tasks counted (skipped / cancelled ones left out)
    done: number;
    active: number;
    stuck: number;
    notStarted: number;
    donePercent: number;
    dueThisWeek: number;
    people: { id: string; name: string; count: number }[];
}

export interface DashTotals { total: number; done: number; stuck: number; dueThisWeek: number; donePercent: number }

const DUE_DAYS = 7;

const peopleOf = (raw: unknown): string[] => {
    const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
    return list
        .map(p => (typeof p === 'string' ? p : p && typeof p === 'object' ? ((p as any).id || (p as any).user_id) : null))
        .filter((id): id is string => typeof id === 'string' && id.length > 0);
};

export const computeSpaceStats = (
    boards: { id: string; title: string }[],
    items: DashItem[],
    columns: DashColumn[],
    nameOf: (userId: string) => string,
    today: number,
): { spaces: SpaceStat[]; totals: DashTotals } => {
    const itemsByBoard = new Map<string, DashItem[]>();
    items.forEach(item => {
        if (item.parent_id || item.is_hidden) return;
        const list = itemsByBoard.get(item.board_id) || [];
        list.push(item);
        itemsByBoard.set(item.board_id, list);
    });
    const columnsByBoard = new Map<string, DashColumn[]>();
    columns.forEach(c => {
        const list = columnsByBoard.get(c.board_id) || [];
        list.push(c);
        columnsByBoard.set(c.board_id, list);
    });

    const totals: DashTotals = { total: 0, done: 0, stuck: 0, dueThisWeek: 0, donePercent: 0 };
    const spaces: SpaceStat[] = boards.map(board => {
        const cols = (columnsByBoard.get(board.id) || []) as unknown as Column[];
        const statusColumn = statusColumnsOf(cols)[0] ?? null;
        const optionLabel = new Map<string, string>(
            (statusColumn && Array.isArray(statusColumn.options) ? statusColumn.options : []).map(o => [o.id, o.label])
        );
        const deadlineCols = deadlineColumnsOf(cols);
        const peopleColumns = cols.filter(c => c.type === 'people');

        const stat: SpaceStat = { boardId: board.id, title: board.title, total: 0, done: 0, active: 0, stuck: 0, notStarted: 0, donePercent: 0, dueThisWeek: 0, people: [] };
        const people = new Map<string, number>();

        (itemsByBoard.get(board.id) || []).forEach(item => {
            const raw = statusColumn ? item.values?.[statusColumn.id] : null;
            const label = typeof raw === 'string' ? (optionLabel.get(raw) ?? raw) : null;
            const kind = statusKind(label);
            if (kind === 'stopped') return;
            stat.total++;
            if (kind === 'done') stat.done++;
            else if (kind === 'stuck') stat.stuck++;
            else if (kind === 'not_started') stat.notStarted++;
            else stat.active++;

            if (kind !== 'done') {
                const deadline = deadlineOf(item as unknown as Item, deadlineCols);
                if (deadline !== null && deadline >= today && deadline <= today + DUE_DAYS) stat.dueThisWeek++;
            }
            peopleColumns.forEach(pc => peopleOf(item.values?.[pc.id]).forEach(id => people.set(id, (people.get(id) || 0) + 1)));
        });

        stat.donePercent = stat.total > 0 ? Math.round((stat.done / stat.total) * 100) : 0;
        stat.people = [...people.entries()]
            .sort((a, b) => b[1] - a[1])
            .map(([id, count]) => ({ id, name: nameOf(id), count }));

        totals.total += stat.total;
        totals.done += stat.done;
        totals.stuck += stat.stuck;
        totals.dueThisWeek += stat.dueThisWeek;
        return stat;
    });
    totals.donePercent = totals.total > 0 ? Math.round((totals.done / totals.total) * 100) : 0;
    return { spaces, totals };
};

/** Initials for an avatar: the first letters of the first two words. */
export const initialsOf = (name: string): string => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    return (parts[0][0] + (parts.length > 1 ? parts[1][0] : '')).toUpperCase();
};
