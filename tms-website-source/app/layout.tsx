import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { Barlow, Noto_Sans_Devanagari, Noto_Sans_Gujarati, Noto_Sans_Tamil } from 'next/font/google';
import './globals.css';
import { BRAND } from '@/lib/content';

const gu = Noto_Sans_Gujarati({ weight: '600', subsets: ['gujarati'], variable: '--font-gu', preload: false });
const deva = Noto_Sans_Devanagari({ weight: '600', subsets: ['devanagari'], variable: '--font-deva', preload: false });
const ta = Noto_Sans_Tamil({ weight: '600', subsets: ['tamil'], variable: '--font-ta', preload: false });
const barlow = Barlow({ weight: ['500', '600', '700', '800'], subsets: ['latin'], variable: '--font-barlow' });

export const metadata: Metadata = {
  title: `TMS by Texotron — ${BRAND.tagline}`,
  description: BRAND.description,
  openGraph: { title: 'TMS by Texotron: every loom, live', description: BRAND.description, type: 'website' },
};

export const viewport: Viewport = {
  themeColor: '#070a0f',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable} ${barlow.variable} ${gu.variable} ${deva.variable} ${ta.variable}`}>
      <body>
        {children}
      </body>
    </html>
  );
}
