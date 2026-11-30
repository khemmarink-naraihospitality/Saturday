/** The most rows the API returns in one answer (PostgREST's max-rows on this project). */
export const PAGE_ROWS = 1000;

/**
 * Every row a query can reach, read a page at a time with `range`, in the shape a
 * single query answers ({ data, error }). The API stops at PAGE_ROWS rows whatever
 * `limit` asks for, so a plain `select` of a big table quietly comes back short:
 * the sidebar lost the 17 boards ordered last for an admin who can read 1,017 (an
 * imported board among them), and the system backup held at most 1,000 rows of each
 * table (30-Nov-2026). The query must be ordered by something unique last (e.g.
 * `id`) so pages neither overlap nor skip rows.
 */
export async function fetchAllRows<T = any>(
    page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: any }>,
): Promise<{ data: T[] | null; error: any }> {
    const rows: T[] = [];
    for (let from = 0; ; from += PAGE_ROWS) {
        const { data, error } = await page(from, from + PAGE_ROWS - 1);
        if (error) return { data: null, error };
        rows.push(...(data || []));
        if (!data || data.length < PAGE_ROWS) return { data: rows, error: null };
    }
}
