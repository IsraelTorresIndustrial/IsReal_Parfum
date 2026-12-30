'use client';

import React, { startTransition, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowsLeftRight,
  Binoculars,
  BookOpenText,
  Gift,
  House,
  MagnifyingGlass,
  MoonStars,
  Sun,
  X,
} from '@phosphor-icons/react';
import { useLab } from '../context/LabContext';
import { useThemeStudio } from '../context/ThemeStudioContext';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lastError, clearError, snapshot } = useLab();
  const { isDark, toggleTheme } = useThemeStudio();

  const isOnCollection = pathname === '/coleccion';
  const urlQuery = isOnCollection ? (searchParams.get('q') ?? '') : '';
  const [draftSearch, setDraftSearch] = useState<string | null>(null);
  const searchDebounceRef = useRef<number | null>(null);
  const searchInput =
    draftSearch !== null ? draftSearch : isOnCollection ? urlQuery : '';

  useEffect(() => {
    return () => {
      if (searchDebounceRef.current !== null) {
        window.clearTimeout(searchDebounceRef.current);
      }
    };
  }, []);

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

  const updateCollectionQuery = (nextQ: string, replace = false) => {
    const params =
      pathname === '/coleccion'
        ? new URLSearchParams(searchParams.toString())
        : new URLSearchParams();
    if (nextQ.trim().length > 0) {
      params.set('q', nextQ);
    } else {
      params.delete('q');
    }
    const qs = params.toString();
    const target = qs ? `/coleccion?${qs}` : '/coleccion';
    startTransition(() => {
      if (replace && pathname === '/coleccion') {
        router.replace(target, { scroll: false });
      } else {
        router.push(target);
      }
    });
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setDraftSearch(val);
    if (pathname === '/coleccion') {
      if (searchDebounceRef.current !== null) {
        window.clearTimeout(searchDebounceRef.current);
      }
      searchDebounceRef.current = window.setTimeout(() => {
        updateCollectionQuery(val, true);
        setDraftSearch(null);
      }, 180);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchDebounceRef.current !== null) {
      window.clearTimeout(searchDebounceRef.current);
    }
    const q = searchInput;
    setDraftSearch(null);
    updateCollectionQuery(q, false);
  };

  const handleClearSearch = () => {
    if (searchDebounceRef.current !== null) {
      window.clearTimeout(searchDebounceRef.current);
    }
    setDraftSearch(null);
    if (pathname === '/coleccion') {
      updateCollectionQuery('', true);
    }
  };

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
          <Link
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
            <Link
              href="/"
              className="ir-nav-link"
              aria-current={isCurrent('/') ? 'page' : undefined}
            >
              Inicio
            </Link>
            <Link
              href="/coleccion"
              className="ir-nav-link"
              aria-current={isCurrent('/coleccion') ? 'page' : undefined}
            >
              Mi Colección
            </Link>
            <Link
              href="/investigar"
              className="ir-nav-link"
              aria-current={isCurrent('/investigar') ? 'page' : undefined}
            >
              Investigar
            </Link>
            <Link
              href="/laboratorio"
              className="ir-nav-link"
              aria-current={isCurrent('/laboratorio') ? 'page' : undefined}
            >
              Comparador
            </Link>
            <Link
              href="/atlas"
              className="ir-nav-link"
              aria-current={isCurrent('/atlas') ? 'page' : undefined}
            >
              Atlas
            </Link>
            <Link
              href="/deseos"
              className="ir-nav-link"
              aria-current={isCurrent('/deseos') ? 'page' : undefined}
            >
              Próximos Perfumes
            </Link>
          </nav>

          <div className="ir-header-tools">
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
                placeholder="Buscar..."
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
            <strong>IsReal Parfum</strong> · Mi colección, análisis olfativo y
            próximos perfumes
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
        <Link
          href="/"
          className="ir-mobile-tab"
          aria-current={isCurrent('/') ? 'page' : undefined}
        >
          <House size={20} weight="duotone" aria-hidden="true" />
          <span>Inicio</span>
        </Link>
        <Link
          href="/coleccion"
          className="ir-mobile-tab"
          aria-current={isCurrent('/coleccion') ? 'page' : undefined}
        >
          <BookOpenText size={20} weight="duotone" aria-hidden="true" />
          <span>Colección</span>
        </Link>
        <Link
          href="/investigar"
          className="ir-mobile-tab"
          aria-current={isCurrent('/investigar') ? 'page' : undefined}
        >
          <Binoculars size={20} weight="duotone" aria-hidden="true" />
          <span>Investigar</span>
        </Link>
        <Link
          href="/laboratorio"
          className="ir-mobile-tab"
          aria-current={
            isCurrent('/laboratorio') || isCurrent('/atlas')
              ? 'page'
              : undefined
          }
        >
          <ArrowsLeftRight size={20} weight="duotone" aria-hidden="true" />
          <span>Comparar</span>
        </Link>
        <Link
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
