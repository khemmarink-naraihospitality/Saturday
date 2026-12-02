import { supabase } from '../lib/supabase';
import { v4 as uuidv4 } from 'uuid';
import { parseLinkValue } from '../lib/utils';
import { splitSharedColumns } from '../lib/columnScope';
import { evaluateColumn, formulaExportValue, formulaFromRow, remapFormula, todayDay } from '../lib/formula';
import { fetchAllRows } from '../lib/fetchAllRows';
import type { Column } from '../types';
// xlsx is loaded lazily on-demand inside exportBoardData() to avoid bundling it at startup

export const backupService = {
    /**
     * Export a single board to JSON
     */
    exportBoard: async (boardId: string) => {
        try {
            // 1. Fetch Board Data
            const { data: board, error: boardError } = await supabase
                .from('boards')
                .select('*')
                .eq('id', boardId)
                .single();
            if (boardError) throw boardError;

            // 2. Fetch Groups, Columns, Items
            // Groups are ordered by `order`. This used to ask for `position`, which
            // doesn't exist, so the query failed and backups went out with no groups.
            // A page at a time (fetchAllRows): a board can hold more than the API's 1,000 rows.
            const { data: groups, error: groupsError } = await fetchAllRows((from, to) => supabase.from('groups').select('*').eq('board_id', boardId).order('order').order('id').range(from, to));
            if (groupsError) throw groupsError;
            const { data: columns, error: columnsError } = await fetchAllRows((from, to) => supabase.from('columns').select('*').eq('board_id', boardId).order('order').order('id').range(from, to));
            if (columnsError) throw columnsError;
            const { data: items, error: itemsError } = await fetchAllRows((from, to) => supabase.from('items').select('*').eq('board_id', boardId).order('id').range(from, to));
            if (itemsError) throw itemsError;

            // 3. Construct Backup Object
            const backupData = {
                version: '1.0',
                type: 'board_backup',
                timestamp: new Date().toISOString(),
                board,
                groups: groups || [],
                columns: columns || [],
                items: items || []
            };

            // 4. Download File
            const fileName = `board_${board.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${new Date().toISOString().split('T')[0]}.json`;
            const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

        } catch (error) {
            console.error('Export Space Failed:', error);
            alert('Failed to export space');
        }
    },

    /**
     * Import a board from JSON
     */
    importBoard: async (file: File, targetWorkspaceId: string, currentUser: any) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = async (e) => {
                try {
                    const json = JSON.parse(e.target?.result as string);

                    if (json.type !== 'board_backup' || !json.board) {
                        throw new Error('Invalid backup file format');
                    }

                    // 1. Create New Board (ID Regeneration)
                    const newBoardId = uuidv4();
                    const newBoard = {
                        ...json.board,
                        id: newBoardId,
                        workspace_id: targetWorkspaceId,
                        owner_id: currentUser.id, // Current user becomes owner
                        title: `${json.board.title} (Imported)`,
                        created_at: new Date().toISOString()
                    };

                    // 2. Map Old IDs to New IDs
                    const groupIdMap = new Map<string, string>();
                    const columnIdMap = new Map<string, string>();

                    // 3. Prepare Batch Data
                    const groupsToInsert = json.groups.map((g: any) => {
                        const newId = uuidv4();
                        groupIdMap.set(g.id, newId);
                        return { ...g, id: newId, board_id: newBoardId };
                    });

                    const mappedColumns = json.columns.map((c: any) => {
                        const newId = uuidv4();
                        columnIdMap.set(c.id, newId);
                        return { ...c, id: newId, board_id: newBoardId, group_id: c.group_id ? (groupIdMap.get(c.group_id) ?? null) : null };
                    });
                    // A Formula column names its columns by id: point it at the new ones.
                    mappedColumns.forEach((c: any) => {
                        if (c.formula) c.formula = remapFormula(formulaFromRow(c.formula), id => columnIdMap.get(id), undefined, g => groupIdMap.get(g)) ?? null;
                    });

                    // Sub-items point at their parent by id, and every item gets a new
                    // one, so the parent link is translated too (it used to be copied
                    // as is, pointing the restored sub-items at the original board).
                    const itemIdMap = new Map<string, string>();
                    json.items.forEach((i: any) => itemIdMap.set(i.id, uuidv4()));

                    const mappedItems = json.items.map((i: any) => {
                        // Remap values keys if they use column IDs
                        const newValues: any = {};
                        Object.keys(i.values || {}).forEach(key => {
                            if (columnIdMap.has(key)) {
                                newValues[columnIdMap.get(key)!] = i.values[key];
                            } else {
                                newValues[key] = i.values[key]; // Keep original if not a column ID (legacy?)
                            }
                        });


                        return {
                            ...i,
                            id: itemIdMap.get(i.id),
                            board_id: newBoardId,
                            group_id: groupIdMap.get(i.group_id) || i.group_id, // Fallback if no match (shouldn't happen)
                            parent_id: i.parent_id ? (itemIdMap.get(i.parent_id) ?? null) : null,
                            values: newValues,
                            created_at: new Date().toISOString()
                        };
                    });

                    // A backup from before items and sub-items had separate columns
                    // (scope 'both' or none) is brought into the current shape; a newer
                    // one passes through unchanged.
                    const { columns: columnsToInsert, items: itemsToInsert } =
                        splitSharedColumns(mappedColumns, mappedItems, groupsToInsert, uuidv4);

                    // 4. Execute Inserts (Sequential for safety)
                    const { error: bError } = await supabase.from('boards').insert(newBoard);
                    if (bError) throw bError;

                    if (groupsToInsert.length) await supabase.from('groups').insert(groupsToInsert);
                    if (columnsToInsert.length) await supabase.from('columns').insert(columnsToInsert);
                    if (itemsToInsert.length) await supabase.from('items').insert(itemsToInsert);

                    // Add current user as member
                    await supabase.from('board_members').insert({
                        board_id: newBoardId,
                        user_id: currentUser.id,
                        role: 'owner'
                    });

                    resolve(newBoardId);

                } catch (error) {
                    console.error('Import Failed:', error);
                    reject(error);
                }
            };
            reader.readAsText(file);
        });
    },

    /**
     * Admin: Export Entire System
     */
    exportSystem: async () => {
        try {
            // Every row of each table, a page at a time: a plain select stops at 1,000 rows,
            // which left this backup holding at most 1,000 items (30-Nov-2026). A table that
            // can't be read whole stops the export rather than saving a short backup.
            const all = async (table: string) => {
                const { data, error } = await fetchAllRows((from, to) => supabase.from(table).select('*').order('id').range(from, to));
                if (error || !data) throw error || new Error(`Couldn't read ${table}`);
                return data;
            };
            const workspaces = await all('workspaces');
            const boards = await all('boards');
            const groups = await all('groups');
            const columns = await all('columns');
            const items = await all('items');

            const backupData = {
                version: '1.0',
                type: 'system_backup',
                timestamp: new Date().toISOString(),
                workspaces: workspaces || [],
                boards: boards || [],
                groups: groups || [],
                columns: columns || [],
                items: items || []
            };

            const fileName = `system_backup_${new Date().toISOString().split('T')[0]}.json`;
            const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

        } catch (error) {
            console.error('System Export Failed:', error);
            alert('Failed to export system data');
        }
    },

    // ------------------------------------------------------------------
    // 3. Export Board to CSV / EXCEL
    // ------------------------------------------------------------------
    exportBoardData: async (boardId: string, customFilename?: string, format: 'csv' | 'xlsx' = 'csv') => {
        try {
            console.log(`Starting ${format.toUpperCase()} Export...`);

            // 1. Fetch Data
            const { data: board, error: boardError } = await supabase.from('boards').select('title, description').eq('id', boardId).single();
            if (boardError) throw new Error('Failed to fetch space: ' + boardError.message);

            const { data: columns, error: colsError } = await fetchAllRows((from, to) => supabase.from('columns').select('*').eq('board_id', boardId).eq('is_archived', false).order('order').order('id').range(from, to));
            if (colsError) throw new Error('Failed to fetch columns: ' + colsError.message);

            // Fetch items ordered by their position so groups/sub-items stay in board order
            // What is on the board: nothing that waits in the Trash
            const { data: items, error: itemsError } = await fetchAllRows((from, to) => supabase.from('items').select('*').eq('board_id', boardId).eq('is_archived', false).order('order', { ascending: true }).order('created_at', { ascending: true }).order('id').range(from, to));
            if (itemsError) throw new Error('Failed to fetch tasks: ' + itemsError.message);
            if (!columns || !items) throw new Error('Failed to fetch the space');

            const { data: groups, error: groupsError } = await supabase.from('groups').select('id, title, order').eq('board_id', boardId).eq('is_archived', false).order('order');
            if (groupsError) throw new Error('Failed to fetch task groups: ' + groupsError.message);

            // Fetch profiles for name mapping
            const { data: profiles } = await supabase.from('profiles').select('id, full_name, email');
            // 2. Map Helpers
            const groupMap = new Map(groups.map(g => [g.id, g.title]));
            const userMap = new Map(profiles?.map(p => [p.id, p.full_name || p.email]) || []);

            // Formula columns store no values: their cells are worked out here,
            // as the board shows them, from the row's other columns (its set).
            const asColumn = (c: any): Column => ({
                id: c.id, title: c.title, type: c.type, order: c.order,
                options: typeof c.options === 'string' ? JSON.parse(c.options || '[]') : (c.options || []),
                numberFormat: c.number_format || undefined, currencyCode: c.currency_code || undefined,
                scope: c.scope === 'subitem' ? 'subitem' : 'item', groupId: c.group_id || undefined,
                formula: formulaFromRow(c.formula),
            });
            const allColumns: Column[] = (columns || []).map(asColumn);
            const formulaCtx = { today: todayDay(), personName: (id: string) => userMap.get(id) || undefined };
            const parentGroupOf = new Map<string, string>(items.map((i: any) => [i.id, i.group_id]));
            const formulaValue = (col: any, item: any) => {
                const column = allColumns.find(c => c.id === col.id);
                if (!column) return '';
                const siblings = column.scope === 'subitem'
                    ? allColumns.filter(c => c.scope === 'subitem' && c.groupId === column.groupId)
                    : allColumns.filter(c => c.scope !== 'subitem');
                // A sub-item column only has results on its own group's sub-items.
                if (column.scope === 'subitem' && (!item.parent_id || parentGroupOf.get(item.parent_id) !== column.groupId)) return '';
                return formulaExportValue(evaluateColumn(column, { title: item.title || '', values: item.values || {} }, siblings, formulaCtx));
            };

            // Helper: Get Label for Status/Dropdown
            const getOptionLabel = (col: any, val: any) => {
                if (!val) return '';
                // Handle standard object value { id: '...' } or raw string '...'
                const rawId = (typeof val === 'object' && val !== null) ? val.id : val;
                if (!rawId) return '';
                const valId = String(rawId); // Force string for comparison

                let options = col.options;
                if (typeof options === 'string') {
                    try { options = JSON.parse(options); } catch (e) { options = []; }
                }
                if (!Array.isArray(options)) options = [];

                const option = options.find((o: any) => String(o.id) === valId);
                if (option) return option.label;
                // The "no status set" sentinel option used by the importer/UI
                if (valId === 'c4c4c4c4-c4c4-c4c4-c4c4-c4c4c4c4c4c4') return '';
                return valId;
            };

            // Helper: Get People Names
            const getPeopleNames = (val: any) => {
                if (!val) return '';
                let ids: string[] = [];

                if (Array.isArray(val)) {
                    ids = val;
                } else if (typeof val === 'string') {
                    try { ids = JSON.parse(val); } catch (e) { ids = [val]; }
                } else if (typeof val === 'object') {
                    // Sometimes saved as { personsAndTeams: [...] } or similar?
                    // Assuming array for standard case
                    return JSON.stringify(val);
                }

                if (Array.isArray(ids)) {
                    return ids.map(id => userMap.get(id) || id).join(', ');
                }
                return String(val);
            };

            // Helper: Get space-separated file URLs (matches the Import parser's expected format)
            const getFileUrls = (val: any): string => {
                if (!val) return '';
                let arr = val;
                if (typeof val === 'string') {
                    try { arr = JSON.parse(val); } catch (e) { return val; }
                }
                if (!Array.isArray(arr)) return '';
                return arr.map((f: any) => (typeof f === 'string' ? f : f?.url)).filter(Boolean).join(' ');
            };

            // A link carries a label once someone sets one, so export both rather
            // than dumping the raw {url,label} object through JSON.stringify.
            const formatLinkForExport = (val: any): string => {
                const { url, label } = parseLinkValue(val);
                if (!url) return label;
                return label ? `${label} (${url})` : url;
            };

            // Filename sanitization
            let safeTitle = '';
            if (customFilename && customFilename.trim()) {
                safeTitle = customFilename.replace(/[\/\\:*?"<>|]/g, '_');
            } else {
                safeTitle = (board?.title || 'Untitled_Board').replace(/[\/\\:*?"<>|]/g, '_');
            }
            if (!safeTitle || safeTitle.trim() === '') safeTitle = 'Board_Export';

            // ------------------------------------------------------------
            // XLSX: Build a sheet using the same layout the Import feature
            // expects (Title row, Description row, Header row, Group rows,
            // Item rows, "Subitems" sub-tables, plus an "Updates" sheet)
            // ------------------------------------------------------------
            if (format === 'xlsx') {
                console.log('Generating Excel file via SheetJS (Import-compatible layout)...');
                const filename = safeTitle.toLowerCase().endsWith('.xlsx') ? safeTitle : `${safeTitle}.xlsx`;

                interface ColMeta {
                    column: any | null;
                    isTimeline: boolean;
                    header?: string;
                    headerStart?: string;
                    headerEnd?: string;
                }

                // Items have their own columns and so do the sub-items of each group:
                // the main table uses the items', a sub-item table its group's.
                const metasFor = (cols: any[], guaranteeStatus: boolean): ColMeta[] => {
                    let usedStatus = false;
                    let usedPeople = false;
                    let usedFiles = false;
                    let usedTimeline = false;

                    const colMetas: ColMeta[] = cols.map((col: any): ColMeta => {
                        switch (col.type) {
                            case 'status':
                            case 'dropdown':
                            case 'priority':
                                if (!usedStatus) { usedStatus = true; return { column: col, isTimeline: false, header: 'Status' }; }
                                return { column: col, isTimeline: false, header: col.title };
                            case 'people':
                                if (!usedPeople) { usedPeople = true; return { column: col, isTimeline: false, header: 'Responsible' }; }
                                return { column: col, isTimeline: false, header: col.title };
                            case 'files':
                                if (!usedFiles) { usedFiles = true; return { column: col, isTimeline: false, header: 'Files' }; }
                                return { column: col, isTimeline: false, header: `${col.title} Files` };
                            case 'timeline':
                                if (!usedTimeline) {
                                    usedTimeline = true;
                                    return { column: col, isTimeline: true, headerStart: 'Timeline Start', headerEnd: 'Timeline End' };
                                }
                                return { column: col, isTimeline: true, headerStart: `${col.title} Timeline Start`, headerEnd: `${col.title} Timeline End` };
                            case 'date': {
                                const t = String(col.title || '').toLowerCase();
                                return { column: col, isTimeline: false, header: t.includes('date') ? col.title : `${col.title} Date` };
                            }
                            default:
                                return { column: col, isTimeline: false, header: col.title };
                        }
                    });

                    // The Import parser locates the header row by looking for a literal
                    // "Status"/"Champion"/"Owner"/"Person"/"Subitems" cell. Guarantee one
                    // exists even if the board has no status/dropdown column.
                    if (!usedStatus && guaranteeStatus) {
                        colMetas.push({ column: null, isTimeline: false, header: 'Status' });
                    }
                    return colMetas;
                };

                const itemMetas = metasFor(columns.filter((c: any) => c.scope !== 'subitem'), true);
                const subitemMetas = new Map<string, ColMeta[]>();
                const subitemMetasFor = (groupId: string) => {
                    if (!subitemMetas.has(groupId)) {
                        subitemMetas.set(groupId, metasFor(columns.filter((c: any) => c.scope === 'subitem' && c.group_id === groupId), false));
                    }
                    return subitemMetas.get(groupId)!;
                };

                const buildColumnHeaders = (colMetas: ColMeta[]): any[] => {
                    const out: any[] = [];
                    colMetas.forEach(m => {
                        if (m.isTimeline) out.push(m.headerStart, m.headerEnd);
                        else out.push(m.header);
                    });
                    return out;
                };

                const buildColumnValues = (colMetas: ColMeta[], item: any): any[] => {
                    const out: any[] = [];
                    const values = item.values || {};
                    colMetas.forEach(m => {
                        if (!m.column) { out.push(''); return; }
                        if (m.column.type === 'formula') { out.push(formulaValue(m.column, item)); return; }
                        const val = values[m.column.id];

                        if (m.isTimeline) {
                            const tv = (val && typeof val === 'object') ? val : {};
                            out.push(tv.from || '', tv.to || '');
                            return;
                        }

                        if (val === null || val === undefined || val === '') { out.push(''); return; }

                        switch (m.column.type) {
                            case 'status':
                            case 'dropdown':
                            case 'priority':
                                out.push(getOptionLabel(m.column, val));
                                break;
                            case 'people':
                                out.push(getPeopleNames(val));
                                break;
                            case 'files':
                                out.push(getFileUrls(val));
                                break;
                            case 'link':
                                out.push(formatLinkForExport(val));
                                break;
                            default:
                                out.push(typeof val === 'object' ? JSON.stringify(val) : String(val));
                        }
                    });
                    return out;
                };

                // Board sheet
                const aoa: any[][] = [];
                aoa.push([board?.title || 'Untitled Space']);
                // The Import parser misreads a short single-cell description row as a
                // bogus group ("hasNoDescription" heuristic). A trailing zero-width
                // space keeps the row at 2 cells so it's correctly skipped as the
                // description row instead.
                aoa.push([board?.description || '', board?.description ? '​' : '']);
                aoa.push(['Name', 'Item ID', ...buildColumnHeaders(itemMetas)]);

                const subItemsByParent = new Map<string, any[]>();
                items.forEach((i: any) => {
                    if (i.parent_id) {
                        if (!subItemsByParent.has(i.parent_id)) subItemsByParent.set(i.parent_id, []);
                        subItemsByParent.get(i.parent_id)!.push(i);
                    }
                });
                const topLevelItems = items.filter((i: any) => !i.parent_id);

                groups.forEach(group => {
                    aoa.push([group.title]);

                    topLevelItems.filter((i: any) => i.group_id === group.id).forEach((item: any) => {
                        aoa.push([item.title || '', item.id, ...buildColumnValues(itemMetas, item)]);

                        const subs = subItemsByParent.get(item.id) || [];
                        if (subs.length > 0) {
                            const subMetas = subitemMetasFor(group.id);
                            aoa.push(['Subitems', 'Name', ...buildColumnHeaders(subMetas)]);
                            subs.forEach(sub => {
                                aoa.push(['', sub.title || '', ...buildColumnValues(subMetas, sub)]);
                            });
                        }
                    });
                });

                // Updates sheet (column positions match what the Import parser expects)
                const updatesAoa: any[][] = [
                    ['Item ID', '', '', 'Content Type', 'User', 'Created At', 'Update Content', 'Post ID', 'Parent Post ID']
                ];
                items.forEach((item: any) => {
                    (item.updates || []).forEach((u: any) => {
                        updatesAoa.push([
                            item.id, '', '',
                            u.contentType || 'Update',
                            u.author || '',
                            u.createdAt || '',
                            u.content || '',
                            u.postId || '',
                            u.parentId || ''
                        ]);
                    });
                });

                const sanitizeSheetName = (name: string): string => {
                    let s = (name || 'Space').replace(/[\\/?*[\]:]/g, '_').trim();
                    if (!s) s = 'Space';
                    return s.length > 31 ? s.slice(0, 31) : s;
                };

                const XLSX = await import('xlsx');
                const wb = XLSX.utils.book_new();
                const ws = XLSX.utils.aoa_to_sheet(aoa);
                XLSX.utils.book_append_sheet(wb, ws, sanitizeSheetName(board?.title || 'Space'));

                if (updatesAoa.length > 1) {
                    const wsUpdates = XLSX.utils.aoa_to_sheet(updatesAoa);
                    XLSX.utils.book_append_sheet(wb, wsUpdates, 'Updates');
                }

                XLSX.writeFile(wb, filename);
                console.log('Excel Export Complete.');
                return;
            }

            // ------------------------------------------------------------
            // CSV: Flat one-row-per-item table
            // ------------------------------------------------------------
            console.log('Building content array...');
            // Items and each group's sub-items have their own columns. The CSV has
            // the item columns, then one "Subitem: …" column per sub-item column
            // name (and type), filled from the sub-item's own group's column.
            const csvItemColumns = columns.filter((c: any) => c.scope !== 'subitem');
            const csvSubColumns: { title: string; type: string }[] = [];
            columns.filter((c: any) => c.scope === 'subitem').forEach((c: any) => {
                if (!csvSubColumns.some(k => k.title === c.title && k.type === c.type)) csvSubColumns.push({ title: c.title, type: c.type });
            });
            const parentGroup = new Map<string, string>(items.map((i: any) => [i.id, i.group_id]));
            const headers = ['Task Name', 'Group', ...csvItemColumns.map((c: any) => c.title), ...csvSubColumns.map(k => `Subitem: ${k.title}`), 'Created At'];
            const aoa: any[][] = [headers];

            items.forEach((item: any) => {
                const groupName = groupMap.get(item.group_id) || 'Unknown Task Group';
                const subGroup = item.parent_id ? (parentGroup.get(item.parent_id) || item.group_id) : null;
                const rowColumns: (any | null)[] = item.parent_id
                    ? [...csvItemColumns.map(() => null), ...csvSubColumns.map(k => columns.find((c: any) =>
                        c.scope === 'subitem' && c.group_id === subGroup && c.title === k.title && c.type === k.type) || null)]
                    : [...csvItemColumns, ...csvSubColumns.map(() => null)];

                // Map dynamic column values
                const colValues = rowColumns.map(col => {
                    if (!col) return '';
                    if (col.type === 'formula') return formulaValue(col, item);
                    const val = (item.values || item.column_values || {})[col.id];

                    if (val === null || val === undefined) return '';

                    try {
                        if (col.type === 'status' || col.type === 'priority' || col.type === 'dropdown') {
                            return getOptionLabel(col, val);
                        }
                        if (col.type === 'people') {
                            return getPeopleNames(val);
                        }
                        if (col.type === 'link') {
                            return formatLinkForExport(val);
                        }
                        if (col.type === 'date' || col.type === 'due_date' || col.type === 'timeline') {
                            // Assuming val is string or { from, to }
                            if (typeof val === 'object' && val !== null) {
                                if (val.from && val.to) return `${val.from} - ${val.to}`;
                                if (val.date) return val.date;
                                return JSON.stringify(val);
                            }
                            return String(val);
                        }
                    } catch (e) {
                        console.error('Error formatting value', e);
                        return String(val);
                    }

                    if (typeof val === 'object') return JSON.stringify(val);
                    return String(val);
                });

                aoa.push([
                    item.title || '',
                    groupName || '',
                    ...colValues,
                    new Date(item.created_at).toLocaleString()
                ]);
            });

            console.log('Generating CSV file string...');
            const filename = safeTitle.toLowerCase().endsWith('.csv') ? safeTitle : `${safeTitle}.csv`;
            const BOM = '\uFEFF';

            // Re-escape arrays for CSV syntax
            const csvRows = aoa.map(row =>
                row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
            );
            const csvContent = csvRows.join('\n');
            const csvData = BOM + csvContent;

            let url = '';
            // Threshold for Data URI (approx 1.5MB)
            const isDataUri = csvData.length < 1500000;

            if (isDataUri) {
                // Strategy A: Data URI (octet-stream to bypass IDM CSV sniffing)
                url = 'data:application/octet-stream;charset=utf-8,' + encodeURIComponent(csvData);
                console.log('Using Data URI strategy');
            } else {
                // Strategy B: Blob URL (Fallback)
                console.log('Using Blob URL strategy');
                const blob = new Blob([csvData], { type: 'application/octet-stream;charset=utf-8;' });
                url = URL.createObjectURL(blob);
            }

            const a = document.createElement('a');
            a.href = url;
            a.setAttribute('download', filename);
            a.download = filename;

            document.body.appendChild(a);
            a.click();

            // Cleanup
            setTimeout(() => {
                document.body.removeChild(a);
                if (!isDataUri) URL.revokeObjectURL(url);
                console.log('CSV Export Complete.');
            }, 100);

        } catch (error: any) {
            console.error('Export Failed:', error);
            alert(`Failed to export ${format.toUpperCase()}: ` + (error.message || 'Unknown error'));
        }
    }
};
