import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import './globals.css';
import { LabProvider } from '../context/LabContext';
import { AppShell } from '../components/AppShell';

export const metadata: Metadata = {
  title: 'IsReal Parfum · Laboratorio Olfativo Personal',
  description:
    'Cuaderno personal de perfumería de autor: ensayos en piel y papel, evolución temporal, colección, atlas olfativo y guía de regalos.',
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
    <html lang="es">
      <body>
        <LabProvider>
          <Suspense
            fallback={
              <div className="ir-container" style={{ paddingBlock: '48px' }}>
                <p className="ir-meta">Abriendo cuaderno olfativo...</p>
              </div>
            }
          >
            <AppShell>{children}</AppShell>
          </Suspense>
        </LabProvider>
      </body>
    </html>
  );
}
