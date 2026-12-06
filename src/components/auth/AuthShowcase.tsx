import { useEffect, useState } from 'react';
import { NHG_LOGO } from '../../lib/brand';

/*
 * The sign-in page's right half: NHG WorkSpace at work, drawn in code in the
 * brand's own look (no video file): a Space with a task group, a pointer that
 * marks a task Done, a new task typed in, and the AI Summary writing itself up.
 * It loops through STEPS; under reduced motion it holds the finished frame.
 * Purely decorative (aria-hidden). Styles: auth.css (.auth-show*).
 */

const STEPS = 10;
const TICK_MS = 1500;
const NEW_TASK = 'Laptop for new GM';

const prefersReducedMotion = () =>
    typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

type Status = 'work' | 'done' | 'stuck' | 'todo';
const STATUS_LABEL: Record<Status, string> = { work: 'Working on it', done: 'Done', stuck: 'Stuck', todo: 'Not started' };

const Row = ({ name, status, person, range, className = '' }: { name: string; status: Status; person: string; range: [number, number]; className?: string }) => (
    <div className={`auth-show__row ${className}`}>
        <span className="auth-show__name">{name}</span>
        <span className={`auth-show__status auth-show__status--${status}`}>{STATUS_LABEL[status]}</span>
        <span className="auth-show__person">{person}</span>
        <span className="auth-show__track"><span className="auth-show__range" style={{ left: `${range[0]}%`, width: `${range[1] - range[0]}%` }} /></span>
    </div>
);

export const AuthShowcase = () => {
    const [still] = useState(prefersReducedMotion);
    const [step, setStep] = useState(still ? STEPS - 2 : 0);

    useEffect(() => {
        if (still) return;
        const id = window.setInterval(() => setStep(s => (s + 1) % STEPS), TICK_MS);
        return () => window.clearInterval(id);
    }, [still]);

    // The story: 1 pointer to a status · 2 it turns Done · 3–5 a task typed in · 6–8 AI Summary · 9 fade and start again
    const done = step >= 2;
    const typed = step < 3 ? 0 : step === 3 ? 6 : step === 4 ? 12 : NEW_TASK.length;
    const ai = step >= 6;
    const aiLines = step >= 7 ? (step >= 8 ? 3 : 2) : 0;
    const doneCount = done ? 3 : 2;

    return (
        <div className={`auth-show${step === STEPS - 1 ? ' is-resetting' : ''}`} aria-hidden="true">
            <div className="auth-show__glow" />
            <div className="auth-show__window">
                <aside className="auth-show__side">
                    <img src={NHG_LOGO} alt="" className="auth-show__logo" />
                    <span className="auth-show__nav is-on" />
                    <span className="auth-show__nav" />
                    <span className="auth-show__folder">IT</span>
                    <span className="auth-show__nav auth-show__nav--short" />
                    <span className="auth-show__folder">OP</span>
                    <span className="auth-show__nav" />
                </aside>
                <div className="auth-show__main">
                    <p className="auth-show__eyebrow">Business Tech · Space</p>
                    <h2 className="auth-show__title">IT Ordering</h2>
                    <div className="auth-show__tabs">
                        <span className="is-on">Table</span><span>Timeline</span><span>Kanban</span><span className={ai ? 'is-lit' : ''}>✦ AI Summary</span>
                    </div>
                    <div className="auth-show__group">
                        <div className="auth-show__ghead">
                            <span className="auth-show__gname">This week</span>
                            <span className="auth-show__gcount">{`${doneCount} Done, ${typed ? 3 : 2} Working on it`}</span>
                        </div>
                        <div className="auth-show__cols"><span>Task</span><span>Status</span><span>Owner</span><span>Timeline</span></div>
                        <Row name="Firewall renewal" status="done" person="JC" range={[4, 38]} />
                        <Row name="Wi-Fi survey, Lub d" status={done ? 'done' : 'work'} person="PN" range={[22, 60]} className={step === 2 ? 'is-flash' : ''} />
                        <Row name="Email migration" status="work" person="KK" range={[40, 86]} />
                        <Row name="POS printer swap" status="stuck" person="AS" range={[55, 74]} />
                        <div className={`auth-show__row auth-show__row--new${typed ? ' is-in' : ''}`}>
                            <span className="auth-show__name">{NEW_TASK.slice(0, typed)}{typed > 0 && typed < NEW_TASK.length && <i className="auth-show__caret" />}</span>
                            <span className={`auth-show__status auth-show__status--${typed >= NEW_TASK.length ? 'work' : 'todo'}`}>{typed >= NEW_TASK.length ? STATUS_LABEL.work : ''}</span>
                            <span className="auth-show__person">{typed >= NEW_TASK.length ? 'KK' : ''}</span>
                            <span className="auth-show__track">{typed >= NEW_TASK.length && <span className="auth-show__range" style={{ left: '62%', width: '30%' }} />}</span>
                        </div>
                    </div>
                </div>

                <span className={`auth-show__pointer auth-show__pointer--s${Math.min(step, 6)}`} />

            </div>
            <div className={`auth-show__ai${ai ? ' is-in' : ''}`}>
                <p className="auth-show__ai-head"><span>✦</span> AI Summary</p>
                {[
                    '3 of 5 tasks done this week — ahead of last week.',
                    'POS printer swap is stuck: waiting on the vendor.',
                    'Suggest: give the new GM laptop a due date.',
                ].map((line, i) => (
                    <p key={line} className={`auth-show__ai-line${i < aiLines ? ' is-in' : ''}`}>{line}</p>
                ))}
            </div>
            <p className="auth-show__caption">Spaces, tasks and comments for every team — on the same page.</p>
        </div>
    );
};
