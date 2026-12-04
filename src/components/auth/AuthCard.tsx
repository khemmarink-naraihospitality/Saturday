import { useLayoutEffect, type ReactNode } from 'react';
import { useThemeStore } from '../../store/useThemeStore';
import { NHG_LOGO } from '../../lib/brand';
import { AuthShowcase } from './AuthShowcase';
import './auth.css';

/**
 * The sign-in page, in two halves (after monday.com's, with no menu bar): on
 * the left the Narai "N" and NHG WorkSpace, a title whose first word is bold,
 * a subtitle and whatever the screen puts inside; on the right NHG WorkSpace
 * at work (AuthShowcase), drawn in code in the brand's look. Below 960px only
 * the left half shows. Its colours are its own (Narai Green, Galangal, the
 * #FFFAF0 sheet): nobody is signed in yet, so the palette left in this
 * browser by the last person is set aside while it is shown. Styles: auth.css.
 */
export const AuthCard = ({ title, subtitle, children, logoAlt = 'NHG' }: {
    title: string;
    subtitle?: ReactNode;
    children: ReactNode;
    logoAlt?: string;
}) => {
    useLayoutEffect(() => {
        const root = document.documentElement;
        const had = root.getAttribute('data-palette');
        root.removeAttribute('data-palette');
        return () => {
            const palette = useThemeStore.getState().palette;
            if (palette === 'saturday') root.removeAttribute('data-palette');
            else root.setAttribute('data-palette', had || palette);
        };
    }, []);

    const [first, ...rest] = title.trim().split(/\s+/);

    return (
        <div className="auth-page">
            <section className="auth-pane">
                <div className="auth-pane__brand">
                    <span className="auth-card__logo"><img src={NHG_LOGO} alt={logoAlt} /></span>
                    <span className="auth-pane__name">NHG <span>WorkSpace</span></span>
                </div>

                <main className="auth-card" aria-labelledby="auth-card-title">
                    <header className="auth-card__head">
                        <h1 id="auth-card-title" className="auth-card__title">
                            <strong>{first}</strong>{rest.length ? ` ${rest.join(' ')}` : ''}
                        </h1>
                        {subtitle && <p className="auth-card__subtitle">{subtitle}</p>}
                    </header>
                    <div className="auth-card__body">{children}</div>
                </main>

                <p className="auth-pane__foot">Narai Hospitality Group</p>
            </section>

            <section className="auth-visual">
                {/* A big, faint NHG mark behind the showcase, as on people.nhgspace.com's sign-in. Decorative. */}
                <img src="/nhg-mark-large.png" alt="" aria-hidden="true" className="auth-visual__mark" />
                <AuthShowcase />
            </section>
        </div>
    );
};

/** A labelled text field in the card's style; the label is tied to the input. */
export const AuthField = ({ id, label, ...input }: { id: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="auth-field">
        <label className="auth-field__label" htmlFor={id}>{label}</label>
        <input id={id} className="auth-input" {...input} />
    </div>
);
