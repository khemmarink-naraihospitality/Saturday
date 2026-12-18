import { Check } from 'lucide-react';
import { LABEL_PALETTE } from '../../lib/labelColors';
import { LABEL_TEXT, tintLabel } from '../../lib/labelTint';

/** Most colours one brand has; each brand's grid is this many columns wide. */
const COLUMNS = Math.max(...LABEL_PALETTE.map(b => b.colors.length));

/**
 * The label colour grid every picker shows (Status, Dropdown, a formula's
 * label, the phone's label editor): one block per brand, its name above, and a
 * column per brand colour with its three shades from dark to light.
 *
 * Inline-styled, so it reads the same in a desktop popover, a portal and the
 * phone's sheet; the caller sizes the swatches.
 */
export const LabelPalette = ({ value, onPick, size = 22, gap = 5 }: {
    value?: string | null;
    onPick: (color: string) => void;
    /** Swatch width and height in px */
    size?: number;
    gap?: number;
}) => {
    const current = value?.toUpperCase();
    return (
        <div role="listbox" aria-label="Label colours" style={{ display: 'flex', flexDirection: 'column', gap: gap + 5 }}>
            {LABEL_PALETTE.map(brand => (
                <div key={brand.brand}>
                    <div style={{
                        fontSize: 10,
                        fontWeight: 600,
                        letterSpacing: '0.08em',
                        textTransform: 'uppercase',
                        color: 'hsl(var(--color-text-tertiary))',
                        marginBottom: 5,
                    }}>
                        {brand.brand}
                    </div>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: `repeat(${COLUMNS}, ${size}px)`,
                        gridTemplateRows: `repeat(3, ${size}px)`,
                        gridAutoFlow: 'column',
                        gap,
                    }}>
                        {brand.colors.flatMap(c => c.shades.map((hex, i) => {
                            const on = current === hex.toUpperCase();
                            const name = `${c.name}, ${['dark', 'medium', 'light'][i]}`;
                            return (
                                <button
                                    key={hex}
                                    type="button"
                                    role="option"
                                    aria-selected={on}
                                    aria-label={name}
                                    title={name}
                                    onClick={() => onPick(hex)}
                                    style={{
                                        width: size,
                                        height: size,
                                        padding: 0,
                                        border: 'none',
                                        borderRadius: Math.round(size / 4),
                                        backgroundColor: tintLabel(hex),
                                        boxShadow: on
                                            ? '0 0 0 2px hsl(var(--color-bg-surface, 0 0% 100%)), 0 0 0 3.5px hsl(var(--color-text-primary))'
                                            : 'inset 0 0 0 1px rgba(0, 0, 0, 0.08)',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    {on && <Check size={Math.round(size * 0.55)} strokeWidth={3} color={LABEL_TEXT} />}
                                </button>
                            );
                        }))}
                    </div>
                </div>
            ))}
        </div>
    );
};
