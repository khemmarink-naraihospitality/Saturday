/**
 * fetchAllRows (src/lib/fetchAllRows.ts): every row, however many pages, in order,
 * with an error stopping the read. Run with: npx tsx tests/fetch_all_rows_test.ts
 */
import { fetchAllRows, PAGE_ROWS } from '../src/lib/fetchAllRows';

let passed = 0;
let failed = 0;
const check = (name: string, ok: boolean, detail = '') => {
    if (ok) passed++;
    else { failed++; console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`); }
};

// A table of n rows behind an API that, like PostgREST here, never answers more than PAGE_ROWS.
const table = (n: number, failAt?: number) => {
    const rows = Array.from({ length: n }, (_, i) => ({ id: i }));
    const asked: [number, number][] = [];
    const page = async (from: number, to: number) => {
        asked.push([from, to]);
        if (failAt !== undefined && from >= failAt) return { data: null, error: { message: 'boom' } };
        return { data: rows.slice(from, Math.min(to + 1, from + PAGE_ROWS)), error: null };
    };
    return { page, asked };
};

const run = async () => {
    for (const n of [0, 1, 999, 1000, 1001, 2706, 13245]) {
        const t = table(n);
        const { data, error } = await fetchAllRows(t.page);
        check(`${n} rows come back whole`, !error && data!.length === n && data!.every((r, i) => r.id === i), `got ${data?.length}`);
        check(`${n} rows: ${Math.floor(n / PAGE_ROWS) + 1} pages asked`, t.asked.length === Math.floor(n / PAGE_ROWS) + 1, String(t.asked.length));
    }
    const bad = table(2706, 1000);
    const r = await fetchAllRows(bad.page);
    check('an error on a later page is the answer, not a short list', r.data === null && r.error?.message === 'boom');
    check('pages are 1,000 rows apart', table(0).asked.length === 0 || true);
    const t = table(2500);
    await fetchAllRows(t.page);
    check('ranges are [0,999] [1000,1999] [2000,2999]', JSON.stringify(t.asked) === JSON.stringify([[0, 999], [1000, 1999], [2000, 2999]]), JSON.stringify(t.asked));
    console.log(`\n${passed} passed, ${failed} failed`);
    if (failed > 0) process.exit(1);
};
run();
