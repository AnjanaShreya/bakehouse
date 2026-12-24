import { useState } from 'react';
import { useScrollProgress } from '../../../hooks/useMotion';
import { Link, useRouter } from '../../../context/RouterContext';
import { useSite } from '../../../context/SiteContext';
import './Header.scss';

const NAV_ITEMS = [
  { to: '/', label: 'Menu' },
  { to: '/grains', label: 'Our Grains' },
  { to: '/about', label: 'About' },
  { to: '/faq', label: 'FAQ' },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const { progress, scrolled } = useScrollProgress();
  const { path } = useRouter();
  const { content } = useSite();

  return (
    <>
      <div
        className="scroll-progress"
        style={{ transform: `scaleX(${progress})` }}
        aria-hidden="true"
      />
      <header className={`header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="container header__inner">
          <Link className="header__brand" to="/" onClick={() => setOpen(false)}>
            <img className="header__logo" src="/logo.png" alt="Create & Crave logo" />
            <span>
              {(content.brandName || '').includes('&') ? (
                <>
                  {content.brandName.split('&')[0]}
                  <em className="header__amp">&amp;</em>
                  {content.brandName.split('&').slice(1).join('&')}
                </>
              ) : (
                content.brandName
              )}
            </span>
          </Link>

          <nav className={`header__nav ${open ? 'is-open' : ''}`} aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const isActive = item.to === '/' ? path === '/' : path === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={isActive ? 'is-active' : ''}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            className={`header__toggle ${open ? 'is-open' : ''}`}
            aria-expanded={open}
            aria-label="Toggle navigation menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>
    </>
  );
}
