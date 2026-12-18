import { supabase } from './supabase';
import { v4 as uuidv4 } from 'uuid';
import type { ColumnOption } from '../types';
import { newUiActive } from './brand';

const FALLBACK_STATUS_OPTIONS: Omit<ColumnOption, 'id'>[] = [
    // The brand palette's colours (labelColors.ts): Grey Concrete, Neon Green, Red Sun, Mellow Gold
    { label: 'Default', color: '#B7B6AE' },
    { label: 'Done', color: '#397C49' },
    { label: 'Stuck', color: '#F26135' },
    { label: 'Working on it', color: '#BD9A5F' }
];

// NHG starts new boards on the plain words for the same states (src/lib/brand.ts);
// labels already in use on existing boards are left as they are.
const NHG_STATUS_WORDS: Record<string, string> = {
    'Working on it': 'In Progress',
    'Stuck': 'Blocked',
};

const inCurrentWords = (options: ColumnOption[]): ColumnOption[] => {
    if (!newUiActive()) return options;
    const labels = new Set(options.map(o => o.label));
    // A mapping that already has the plain word keeps both as they are, rather than two of it
    return options.map(o => {
        const word = NHG_STATUS_WORDS[o.label];
        return word && !labels.has(word) ? { ...o, label: word } : o;
    });
};

// Builds a new board's default Status options from the admin-configured
// Status-to-Color Mapping (Admin Console > Status Mapping, system_settings
// row keyed 'status_color_mapping') so every new board/workspace starts out
// speaking the same status vocabulary the org already uses for Excel-import
// color coding, instead of a separate hardcoded 4-option list. Falls back to
// that old list if the mapping is empty or unreachable so board creation
// never breaks on it.
export async function getDefaultStatusOptions(): Promise<ColumnOption[]> {
    try {
        const { data } = await supabase
            .from('system_settings')
            .select('value')
            .eq('key', 'status_color_mapping')
            .single();

        const mapping = data?.value as Record<string, string> | undefined;
        const entries = mapping ? Object.entries(mapping) : [];

        if (entries.length === 0) {
            return inCurrentWords(FALLBACK_STATUS_OPTIONS.map(o => ({ id: uuidv4(), ...o })));
        }

        return inCurrentWords(entries.map(([label, color]) => ({ id: uuidv4(), label, color })));
    } catch {
        return inCurrentWords(FALLBACK_STATUS_OPTIONS.map(o => ({ id: uuidv4(), ...o })));
    }
}
