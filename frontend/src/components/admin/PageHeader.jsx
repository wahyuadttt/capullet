import { Link } from 'react-router-dom';
import { FiChevronRight, FiArrowLeft } from 'react-icons/fi';

/** Breadcrumb "Admin > ..." */
export const Breadcrumb = ({ items, root = { label: 'Admin', to: '/admin' } }) => (
  <nav className="mb-1 flex flex-wrap items-center gap-1 text-[11px] text-subtle" aria-label="Jejak halaman">
    {[root, ...items].map((c, i, all) => (
      <span key={c.label} className="contents">
        {i > 0 && <FiChevronRight aria-hidden />}
        {c.to && i < all.length - 1 ? (
          <Link to={c.to} className="text-subtle hover:text-link">
            {c.label}
          </Link>
        ) : (
          <strong className="font-semibold text-link">{c.label}</strong>
        )}
      </span>
    ))}
  </nav>
);

/** Header halaman admin: breadcrumb, judul, subjudul, tombol aksi. */
export const PageHeader = ({ title, subtitle, actions, crumbs, back }) => (
  <div className="mb-3.5 flex items-end justify-between gap-3">
    <div className="flex min-w-0 items-start gap-2.5">
      {back && (
        <Link to={back} className="grid size-9 shrink-0 place-items-center rounded-[10px] border border-line bg-white text-[17px] text-navy" aria-label="Kembali">
          <FiArrowLeft />
        </Link>
      )}
      <div>
        {crumbs && <Breadcrumb items={crumbs} />}
        <h1 className="text-xl font-extrabold tracking-[-0.3px] lg:text-[26px]">{title}</h1>
        {subtitle && <p className="text-[11.5px] text-muted lg:text-[13px]">{subtitle}</p>}
      </div>
    </div>
    {actions && <div className="flex shrink-0 gap-2 print:hidden">{actions}</div>}
  </div>
);

