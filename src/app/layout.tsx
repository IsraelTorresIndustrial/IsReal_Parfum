import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import './globals.css';
import './journal.css';
import './sensory.css';
import { LabProvider } from '../context/LabContext';
import { ThemeStudioProvider } from '../context/ThemeStudioContext';
import { AmbientBackdrop } from '../components/AmbientBackdrop';
import { AppShell } from '../components/AppShell';

export const metadata: Metadata = {
  title: 'IsReal Parfum · El diario de perfumes de Israel',
  description:
    'Los perfumes que pruebo, cómo cambian en mi piel y lo que voy aprendiendo sobre sus aromas.',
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
    <html lang="es-CL" data-theme="lumina-day">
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
