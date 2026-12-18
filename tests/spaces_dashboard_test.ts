/**
 * Manual verification for src/lib/spacesDashboard.ts, the NHG dashboard's
 * per-Space numbers. Run with:  npx tsx tests/spaces_dashboard_test.ts
 */
import { computeSpaceStats, initialsOf, type DashColumn, type DashItem } from '../src/lib/spacesDashboard';
import { dayFromISO } from '../src/lib/formula/engine';

let passed = 0;
let failed = 0;
const eq = (name: string, got: unknown, want: unknown) => {
    if (JSON.stringify(got) === JSON.stringify(want)) passed++;
    else { failed++; console.log(`FAIL ${name} — got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); }
};

const today = dayFromISO('2026-12-18')!;
const boards = [{ id: 'b1', title: 'IT BO' }, { id: 'b2', title: 'Empty' }];
const columns: DashColumn[] = [
    { id: 'st', board_id: 'b1', type: 'status', order: 0, scope: 'item', options: [
        { id: 'o-done', label: 'Done', color: '#0a0' }, { id: 'o-wip', label: 'Working on it', color: '#fa0' },
        { id: 'o-stuck', label: 'Stuck', color: '#f00' }, { id: 'o-skip', label: 'Cancelled', color: '#999' },
        { id: 'o-todo', label: 'Not started', color: '#ccc' }] },
    { id: 'st2', board_id: 'b1', type: 'status', order: 1, scope: 'item', options: [{ id: 'x', label: 'Stuck', color: '#f00' }] },
    { id: 'due', board_id: 'b1', type: 'due_date', order: 2, scope: 'item' },
    { id: 'who', board_id: 'b1', type: 'people', order: 3, scope: 'item' },
    { id: 'sub', board_id: 'b1', type: 'status', order: 4, scope: 'subitem', group_id: 'g' },
];
const item = (id: string, values: Record<string, unknown>, extra: Partial<DashItem> = {}): DashItem => ({ id, board_id: 'b1', values, ...extra });
const items: DashItem[] = [
    item('1', { st: 'o-done', who: ['u1'] }),
    item('2', { st: 'o-wip', due: '2026-12-20', who: ['u1', 'u2'] }),
    item('3', { st: 'o-stuck', due: '2026-12-18' }),
    item('4', { st: 'o-skip' }),                                   // cancelled: left out
    item('5', {}),                                                  // no status: not started
    item('6', { st: 'o-todo', due: '2026-12-26' }),                 // 8 days out: not "this week"
    item('7', { st: 'o-done', due: '2026-12-19' }),                 // done: never due
    item('8', { st: 'o-wip', due: '2026-12-10' }),                  // overdue: not "this week"
    item('9', { st: 'o-stuck' }, { parent_id: '1' }),               // sub-item: ignored
    item('10', { st: 'o-stuck' }, { is_hidden: true }),             // hidden: ignored
    item('11', { st: 'o-stuck' }, { board_id: 'other' }),           // other folder's board
];

const { spaces, totals } = computeSpaceStats(boards, items, columns, id => `Name ${id}`, today);
const b1 = spaces[0];
eq('counted', b1.total, 7);
eq('done', b1.done, 2);
eq('active', b1.active, 2);
eq('stuck', b1.stuck, 1);
eq('not started', b1.notStarted, 2);
eq('percent', b1.donePercent, 29);
eq('due this week', b1.dueThisWeek, 2);
eq('people ranked', b1.people.map(p => [p.id, p.count]), [['u1', 2], ['u2', 1]]);
eq('people named', b1.people[0].name, 'Name u1');
eq('empty space', [spaces[1].total, spaces[1].donePercent, spaces[1].people.length], [0, 0, 0]);
eq('totals', [totals.total, totals.done, totals.stuck, totals.dueThisWeek, totals.donePercent], [7, 2, 1, 2, 29]);
eq('initials', [initialsOf('Kitti Boriphan'), initialsOf('Member'), initialsOf('  ')], ['KB', 'M', '?']);

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
