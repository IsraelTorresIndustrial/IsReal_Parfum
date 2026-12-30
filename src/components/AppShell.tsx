'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowsLeftRight,
  Binoculars,
  BookOpenText,
  Gift,
  Compass,
  House,
  MagnifyingGlass,
  MoonStars,
  Sun,
  X,
} from '@phosphor-icons/react';
import { useLab } from '../context/LabContext';
import { useThemeStudio } from '../context/ThemeStudioContext';

function HeaderSearch() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [draft, setDraft] = useState('');
  const inCollection = pathname === '/coleccion';
  const searchInput = inCollection ? searchParams.get('q') ?? '' : draft;
  function change(q: string) {
    if (!inCollection) return setDraft(q);
    const params = new URLSearchParams(window.location.search);
    if (q) params.set('q', q);
    else params.delete('q');
    window.history.replaceState(null, '', '/coleccion' + (params.size ? '?' + params : ''));
  }
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => change(e.target.value);
  const handleClearSearch = () => change('');
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inCollection) router.push('/coleccion?q=' + encodeURIComponent(draft.trim()));
    else document.querySelector<HTMLInputElement>('#ir-global-search')?.blur();
  };
  return (
            <form
              className="ir-search-form"
              role="search"
              onSubmit={handleSearchSubmit}
            >
              <span className="ir-search-icon" aria-hidden="true">
                <MagnifyingGlass size={17} weight="duotone" />
              </span>
              <label htmlFor="ir-global-search" className="sr-only">
                Buscar perfume por nombre, casa o nota
              </label>
              <input
                id="ir-global-search"
                type="search"
                className="ir-search-input"
                placeholder="Buscar perfume"
                value={searchInput}
                onChange={handleSearchChange}
                autoComplete="off"
              />
              {searchInput.length > 0 && (
                <button
                  type="button"
                  className="ir-search-clear"
                  onClick={handleClearSearch}
                  aria-label="Limpiar búsqueda"
                >
                  <X size={15} weight="bold" />
                </button>
              )}
            </form>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { lastError, clearError, snapshot } = useLab();
  const { isDark, toggleTheme } = useThemeStudio();
  useEffect(() => {
    const handleFocusIn = (e: FocusEvent) => {
      if (typeof window === 'undefined' || window.innerWidth > 960) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const tag = target.tagName.toLowerCase();
      if (
        tag === 'textarea' ||
        (tag === 'input' &&
          !['checkbox', 'radio', 'file', 'button', 'submit'].includes(
            (target as HTMLInputElement).type
          ))
      ) {
        document.body.classList.add('ir-keyboard-open');
      }
    };

    const handleFocusOut = () => {
      window.setTimeout(() => {
        const active = document.activeElement as HTMLElement | null;
        if (!active) {
          document.body.classList.remove('ir-keyboard-open');
          return;
        }
        const tag = active.tagName.toLowerCase();
        if (tag !== 'input' && tag !== 'textarea') {
          document.body.classList.remove('ir-keyboard-open');
        }
      }, 80);
    };

    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    return () => {
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      document.body.classList.remove('ir-keyboard-open');
    };
  }, []);
  const isCurrent = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/coleccion') {
      return pathname === '/coleccion' || pathname.startsWith('/ficha');
    }
    return pathname.startsWith(href);
  };

  const monogramSrc = isDark
    ? '/brand/isreal-monograma-gold-sm.webp'
    : '/brand/isreal-monograma-obsidian-sm.webp';

  return (
    <>
      <header className="ir-header">
        <div className="ir-container ir-header-inner">
          <Link prefetch={false}
            href="/"
            className="ir-brand-link"
            aria-label="IsReal Parfum · Inicio"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={monogramSrc}
              alt="IR"
              width={38}
              height={38}
              decoding="async"
              className="ir-monogram-img"
            />
            <span className="ir-brand-wordmark">IsReal Parfum</span>
          </Link>

          <nav className="ir-desktop-nav" aria-label="Navegación principal">
            <Link prefetch={false}
              href="/"
              className="ir-nav-link"
              aria-current={isCurrent('/') ? 'page' : undefined}
            >
              Inicio
            </Link>
            <Link prefetch={false}
              href="/coleccion"
              className="ir-nav-link"
              aria-current={isCurrent('/coleccion') ? 'page' : undefined}
            >
              Colección
            </Link>
            <Link prefetch={false}
              href="/investigar"
              className="ir-nav-link"
              aria-current={isCurrent('/investigar') ? 'page' : undefined}
            >
              Investigar
            </Link>
            <Link prefetch={false}
              href="/laboratorio"
              className="ir-nav-link"
              aria-current={isCurrent('/laboratorio') ? 'page' : undefined}
            >
              Comparador
            </Link>
            <Link prefetch={false}
              href="/atlas"
              className="ir-nav-link"
              aria-current={isCurrent('/atlas') ? 'page' : undefined}
            >
              Atlas
            </Link>
            <Link prefetch={false}
              href="/deseos"
              className="ir-nav-link"
              aria-current={isCurrent('/deseos') ? 'page' : undefined}
            >
              Próximos
            </Link>
          </nav>

          <div className="ir-header-tools">
            <Link className="mobile-atlas" href="/atlas" aria-current={isCurrent('/atlas') ? 'page' : undefined}><Compass size={20}/> Atlas</Link>
            {pathname !== '/investigar' && <Suspense fallback={null}><HeaderSearch key={pathname}/></Suspense>}

            {/* Conmutador único Día Luminoso ⇄ Noche Luminosa */}
            <button
              type="button"
              className="ir-btn ir-btn-electric"
              style={{
                minHeight: '42px',
                padding: '6px 14px',
                fontSize: '13.5px',
                flexShrink: 0,
              }}
              onClick={toggleTheme}
              aria-label={
                isDark
                  ? 'Cambiar a Día Luminoso'
                  : 'Cambiar a Noche Luminosa'
              }
              title={
                isDark
                  ? 'Cambiar a versión Día Luminoso'
                  : 'Cambiar a versión Noche Luminosa'
              }
            >
              {isDark ? (
                <>
                  <Sun size={18} weight="duotone" aria-hidden="true" />
                  <span>Día</span>
                </>
              ) : (
                <>
                  <MoonStars size={18} weight="duotone" aria-hidden="true" />
                  <span>Noche</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {lastError && (
        <div className="ir-container" style={{ paddingTop: '16px' }}>
          <div className="ir-alert ir-alert-error ir-row-between" role="alert">
            <span>{lastError}</span>
            <button
              type="button"
              className="ir-btn ir-btn-secondary"
              onClick={clearError}
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      <main className="ir-main">
        <div className="ir-container">{children}</div>
      </main>

      <footer className="ir-footer">
        <div className="ir-container ir-row-between">
          <span>
            <strong>IsReal Parfum</strong> · Diario personal de perfumes
            {snapshot.meta.fechaCorteOrigen
              ? ` · Corte ${snapshot.meta.fechaCorteOrigen}`
              : ''}
          </span>
          <div className="ir-row" style={{ gap: '16px' }}>
            <Link href="/investigar" prefetch={false}>
              Investigar
            </Link>
            <Link href="/deseos" prefetch={false}>
              Próximos Perfumes
            </Link>
            <Link href="/atlas" prefetch={false}>
              Atlas Olfativo
            </Link>
            <Link href="/datos" prefetch={false} style={{ opacity: 0.75 }}>
              Respaldo local
            </Link>
          </div>
        </div>
      </footer>

      <nav className="ir-mobile-nav" aria-label="Navegación móvil">
        <Link prefetch={false}
          href="/"
          className="ir-mobile-tab"
          aria-current={isCurrent('/') ? 'page' : undefined}
        >
          <House size={20} weight="duotone" aria-hidden="true" />
          <span>Inicio</span>
        </Link>
        <Link prefetch={false}
          href="/coleccion"
          className="ir-mobile-tab"
          aria-current={isCurrent('/coleccion') ? 'page' : undefined}
        >
          <BookOpenText size={20} weight="duotone" aria-hidden="true" />
          <span>Colección</span>
        </Link>
        <Link prefetch={false}
          href="/investigar"
          className="ir-mobile-tab"
          aria-current={isCurrent('/investigar') ? 'page' : undefined}
        >
          <Binoculars size={20} weight="duotone" aria-hidden="true" />
          <span>Investigar</span>
        </Link>
        <Link prefetch={false}
          href="/laboratorio"
          className="ir-mobile-tab"
          aria-current={
            isCurrent('/laboratorio')
              ? 'page'
              : undefined
          }
        >
          <ArrowsLeftRight size={20} weight="duotone" aria-hidden="true" />
          <span>Comparar</span>
        </Link>
        <Link prefetch={false}
          href="/deseos"
          className="ir-mobile-tab"
          aria-current={isCurrent('/deseos') ? 'page' : undefined}
        >
          <Gift size={20} weight="duotone" aria-hidden="true" />
          <span>Próximos</span>
        </Link>
      </nav>
    </>
  );
}
