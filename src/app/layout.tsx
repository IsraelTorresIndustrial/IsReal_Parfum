import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import './globals.css';
import { LabProvider } from '../context/LabContext';
import { ThemeStudioProvider } from '../context/ThemeStudioContext';
import { AmbientBackdrop } from '../components/AmbientBackdrop';
import { AppShell } from '../components/AppShell';

export const metadata: Metadata = {
  title: 'IsReal Parfum · Laboratorio Olfativo Personal',
  description:
    'Cuaderno vivo de perfumería de autor: ensayos en piel y papel, evolución temporal, vitrina de colección, atlas sensorial y guía de regalos.',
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
    <html lang="es" data-theme="lumina-botanica" data-motion="fluido">
      <body>
        <ThemeStudioProvider>
          <AmbientBackdrop />
          <div className="ir-app-layer">
            <LabProvider>
              <Suspense
                fallback={
                  <div className="ir-container" style={{ paddingBlock: '48px' }}>
                    <p className="ir-meta">Abriendo laboratorio olfativo...</p>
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
