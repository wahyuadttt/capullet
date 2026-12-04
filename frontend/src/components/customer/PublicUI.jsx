import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiChevronRight, FiPlus, FiMinus } from 'react-icons/fi';
import { useContent } from '../../services/contentService';
import { btn, card, cn, linkChev, pageSub, pageTitle, sectionSub, sectionTitle } from '../../utils/ui';

/** Pembungkus halaman publik (lebar maks 1200px). */
export const Container = ({ className = '', children }) => <div className={cn('mx-auto w-full max-w-[1200px] px-4 lg:px-8', className)}>{children}</div>;
/** Halaman publik standar (jarak atas bawah). */
export const Page = ({ className = '', children }) => <Container className={cn('pt-4 pb-2 lg:pt-8', className)}>{children}</Container>;

export const PageHead = ({ title, subtitle }) => (
  <div className="mb-3 flex flex-col gap-0.5">
    <h1 className={pageTitle}>{title}</h1>
    {subtitle && <p className={pageSub}>{subtitle}</p>}
  </div>
);

export const Section = ({ className = '', children, ...rest }) => (
  <section className={cn('pt-4 lg:pt-10', className)} {...rest}>
    {children}
  </section>
);

export function SectionHead({ title, subtitle, to, linkLabel, action }) {
  return (
    <div className="mb-2.5 flex items-end justify-between gap-2.5">
      <div>
        <h2 className={sectionTitle}>{title}</h2>
        {subtitle && <p className={sectionSub}>{subtitle}</p>}
      </div>
      {to && (
        <Link to={to} className={linkChev}>
          {linkLabel} <FiChevronRight />
        </Link>
      )}
      {action}
    </div>
  );
}

export const ctaBtn = (variant) => btn(variant, 'md', 'h-9 flex-1 rounded-[18px] text-xs lg:h-11 lg:min-w-[150px] lg:flex-none lg:rounded-[22px] lg:text-sm');

/** Kartu ajakan gelap (Siap memesan? / Ingin berkolaborasi?). */
export function CtaCard({ title, text, icon: Icon, stack = false, children }) {
  return (
    <div
      className={cn(
        'relative flex flex-col gap-1 overflow-hidden rounded-2xl bg-navy p-4 text-white lg:p-7',
        !stack && 'lg:flex-row lg:items-center lg:justify-between lg:gap-6',
      )}
    >
      <span className="absolute -top-[30px] -right-[18px] size-[120px] rounded-full bg-sky/14" aria-hidden />
      <div className="relative">
        {Icon && (
          <span className="mb-2 grid size-9 place-items-center rounded-full bg-sky text-[17px] text-navy">
            <Icon />
          </span>
        )}
        <h3 className="text-[15px] font-extrabold text-white lg:text-[22px]">{title}</h3>
        <p className="mt-1 text-[11.5px] leading-4 text-foot lg:max-w-[520px] lg:text-sm lg:leading-5">{text}</p>
      </div>
      <div className="relative flex gap-2 pt-2 lg:shrink-0 lg:pt-0">{children}</div>
    </div>
  );
}

export function Faq() {
  const { faq } = useContent();
  const [open, setOpen] = useState(0);
  return (
    <div className={cn(card, 'overflow-hidden')}>
      {faq.map(({ q, a }, i) => (
        <div key={q} className={i > 0 ? 'border-t border-line-3' : ''}>
          <button
            type="button"
            className="flex w-full items-center justify-between gap-2.5 border-0 bg-transparent p-3 text-left text-[12.5px] font-bold lg:p-4 lg:text-[14.5px]"
            aria-expanded={open === i}
            onClick={() => setOpen(open === i ? -1 : i)}
          >
            {q}
            {open === i ? <FiMinus aria-hidden className="shrink-0 text-base text-subtle" /> : <FiPlus aria-hidden className="shrink-0 text-base text-subtle" />}
          </button>
          {open === i && <p className="-mt-1.5 px-3 pb-3 text-[11.5px] leading-4 text-muted lg:px-4 lg:pb-4 lg:text-[13.5px] lg:leading-5">{a}</p>}
        </div>
      ))}
    </div>
  );
}
