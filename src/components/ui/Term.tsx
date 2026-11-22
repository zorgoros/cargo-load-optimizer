import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type TermId, TERMS } from '../../i18n/terms';
import type { Language } from '../../i18n/translations';
import type { AppTheme } from '../modals/SettingsModal';

/** A word with a dotted underline that explains itself: on mouse hover, keyboard focus and tap. Escape, blur or scroll closes it.
 *  The note is fixed to the viewport in a portal, so the panels' scroll boxes cannot clip it. */
export const Term: React.FC<{ id: TermId; lang: Language; children: React.ReactNode }> = ({ id, lang, children }) => {
  const [pos, setPos] = useState<React.CSSProperties | null>(null);
  const ref = useRef<HTMLButtonElement>(null);
  const tip = useId();
  const g = TERMS[lang];

  const show = () => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const w = Math.min(288, window.innerWidth - 16);
    const left = Math.max(8, Math.min((lang === 'fa' ? r.right - w : r.left), window.innerWidth - w - 8));
    const below = r.bottom + 170 < window.innerHeight;
    setPos({ left, width: w, ...(below ? { top: r.bottom + 6 } : { bottom: window.innerHeight - r.top + 6 }) });
  };
  const hide = () => setPos(null);

  useEffect(() => {
    if (!pos) return;
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => { window.removeEventListener('scroll', hide, true); window.removeEventListener('resize', hide); };
  }, [pos]);

  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-describedby={tip}
        title={pos ? undefined : g.more}
        className="inline p-0 m-0 border-0 bg-transparent text-inherit font-inherit cursor-help underline decoration-dotted decoration-[1.5px] underline-offset-[3px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-500 rounded-sm"
        style={{ font: 'inherit', color: 'inherit', textAlign: 'inherit' }}
        onPointerEnter={(e) => e.pointerType === 'mouse' && show()}
        onPointerLeave={(e) => e.pointerType === 'mouse' && hide()}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && show()}
        onBlur={hide}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); show(); }} // inside a <label>: explain, don't tick the box
        onKeyDown={(e) => e.key === 'Escape' && hide()}
      >
        {children}
      </button>
      {pos && createPortal(
        <span
          role="tooltip"
          id={tip}
          dir={lang === 'fa' ? 'rtl' : 'ltr'}
          style={{ position: 'fixed', zIndex: 1000, ...pos }}
          className="block px-3 py-2.5 rounded-lg text-[11px] leading-relaxed font-normal normal-case tracking-normal text-start text-slate-50 bg-slate-900 border border-slate-600 shadow-xl print:hidden"
        >
          <b className="block mb-0.5">{g.items[id].name}</b>
          {g.items[id].text}
        </span>,
        document.body,
      )}
    </>
  );
};

/** Every term in one place, closed by default; not printed. */
export const Glossary: React.FC<{ lang: Language; theme: AppTheme }> = ({ lang, theme }) => {
  const g = TERMS[lang];
  const muted = theme === 'light' ? 'text-slate-600' : theme === 'contrast' ? 'text-yellow-200' : 'text-slate-400';
  return (
    <details className={`rounded-lg border px-2.5 text-[11px] print:hidden ${theme === 'light' ? 'border-slate-200' : theme === 'contrast' ? 'border-yellow-400' : 'border-slate-700'}`}>
      <summary className="cursor-pointer py-1.5 font-semibold select-none">{g.title}</summary>
      <p className={`mb-1 ${muted}`}>{g.intro}</p>
      <dl className="pb-2 space-y-1.5">
        {Object.values(g.items).map((x) => (
          <div key={x.name}>
            <dt className="font-bold">{x.name}</dt>
            <dd className={`m-0 leading-relaxed ${muted}`}>{x.text}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
};
