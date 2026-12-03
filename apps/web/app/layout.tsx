/**
 * layout.tsx — Root layout (Server Component)
 *
 * Responsibilities:
 * - Load Manrope and Inter via next/font/google (avoids FOUT)
 * - Inject CSS custom property tokens into :root via buildCssTokenString()
 *   (fonts excluded: next/font owns --font-headline / --font-body)
 * - Apply font variables to <body>
 * - Wrap children in QueryProvider for React Query
 * - Wrap children in AuthProvider for auth state + Realtime sync
 * - Render BottomNav (client component — hides itself on /login)
 */
import type { Metadata, Viewport } from 'next';
import { Manrope, Inter } from 'next/font/google';
import { buildCssTokenString } from '@lectio/types/tokens';
import { QueryProvider } from '../components/providers/QueryProvider';
import { AuthProvider } from '../components/providers/AuthProvider';
import { BottomNav } from '../components/layout/BottomNav';
import { NetworkBanner } from '../components/ui/NetworkBanner';
import './globals.css';

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-headline',
  display: 'swap',
  weight: ['300', '400', '500', '600', '700'],
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
  weight: ['300', '400', '500'],
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Lets env(safe-area-inset-*) work on notched phones.
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'lectio',
  description: 'a quiet place to track your reading',
  icons: { icon: '/favicon.svg' },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cssTokens = buildCssTokenString();

  return (
    <html lang="en" className={`${manrope.variable} ${inter.variable}`}>
      <head>
        {/* Synchronously restore theme before first paint to prevent flicker */}
        <script
          dangerouslySetInnerHTML={{
            // Same rule as hooks/useTheme: a saved light/dark/sepia, otherwise the device's setting.
            __html: `(function(){var t=null;try{t=localStorage.getItem('lectio_theme');}catch(e){}if(t!=='light'&&t!=='dark'&&t!=='sepia'){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}if(t==='light'){document.documentElement.removeAttribute('data-theme');}else{document.documentElement.setAttribute('data-theme',t);}})()`,
          }}
        />
        {/* Inject all design tokens as CSS custom properties on :root */}
        <style
          dangerouslySetInnerHTML={{
            __html: `:root { ${cssTokens} }`,
          }}
        />
      </head>
      <body>
        <NetworkBanner />
        <QueryProvider>
          <AuthProvider>
            {children}
            <BottomNav />
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
