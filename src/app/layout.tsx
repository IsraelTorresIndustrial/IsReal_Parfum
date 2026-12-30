import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import './globals.css';
import { LabProvider } from '../context/LabContext';
import { ThemeStudioProvider } from '../context/ThemeStudioContext';
import { AmbientBackdrop } from '../components/AmbientBackdrop';
import { AppShell } from '../components/AppShell';

export const metadata: Metadata = {
  title: 'IsReal Parfum · Casa y Archivo Olfativo Personal',
  description:
    'Vitrina personal de perfumería de autor: colección curada, análisis olfativo Macro y Micro, comparador, atlas sensorial y guía de regalos.',
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" data-theme="lumina-day">
      <body>
        <ThemeStudioProvider>
          <AmbientBackdrop />
          <div className="ir-app-layer">
            <LabProvider>
              <Suspense
                fallback={
                  <div className="ir-container" style={{ paddingBlock: '48px' }}>
                    <p className="ir-meta">Abriendo IsReal Parfum...</p>
                  </div>
                }
              >
                <AppShell>{children}</AppShell>
              </Suspense>
            </LabProvider>
          </div>
        </ThemeStudioProvider>
      </body>
    </html>
  );
}
