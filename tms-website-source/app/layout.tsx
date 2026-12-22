import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { Barlow, Noto_Sans_Devanagari, Noto_Sans_Gujarati, Noto_Sans_Tamil } from 'next/font/google';
import './globals.css';
import { BRAND, CONTACT } from '@/lib/content';

const gu = Noto_Sans_Gujarati({ weight: '600', subsets: ['gujarati'], variable: '--font-gu', preload: false });
const deva = Noto_Sans_Devanagari({ weight: '600', subsets: ['devanagari'], variable: '--font-deva', preload: false });
const ta = Noto_Sans_Tamil({ weight: '600', subsets: ['tamil'], variable: '--font-ta', preload: false });
const barlow = Barlow({ weight: ['500', '600', '700', '800'], subsets: ['latin'], variable: '--font-barlow' });

const SEO_TITLE = 'TMS Textile Solution | Loom Monitoring System by Texotron';
const SEO_DESCRIPTION =
  'TMS Textile Solution makes Texotron, a loom monitoring system for air-jet weaving. See efficiency, stops, cloth and warp left for every loom, live on your phone.';

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.url),
  title: SEO_TITLE,
  description: SEO_DESCRIPTION,
  applicationName: 'TMS Textile Solution',
  alternates: { canonical: BRAND.url },
  robots: { index: true, follow: true },
  // Google Search Console ownership. Keep it: removing it ends the verification.
  verification: { google: 'NEu4COfdFgDx4Rt43r-R4CdFU-rYWuJlR_PYxYrFp3g' },
  openGraph: { title: SEO_TITLE, description: SEO_DESCRIPTION, type: 'website', url: BRAND.url, siteName: 'TMS Textile Solution', locale: 'en_IN' },
  twitter: { card: 'summary_large_image', title: SEO_TITLE, description: SEO_DESCRIPTION },
};

/** Tells search engines the names this site goes by. */
const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${BRAND.url}#website`,
      url: BRAND.url,
      name: 'TMS Textile Solution',
      alternateName: [BRAND.productLong, 'Texotron TMS', 'TMS', BRAND.site],
      publisher: { '@id': `${BRAND.url}#organization` },
    },
    {
      '@type': 'Organization',
      '@id': `${BRAND.url}#organization`,
      url: BRAND.url,
      name: BRAND.name,
      alternateName: ['TMS Textile Solution', BRAND.by],
      logo: `${BRAND.url}icon.svg`,
      description: SEO_DESCRIPTION,
      sameAs: [CONTACT.instagram.url],
    },
  ],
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
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }} />
        {children}
      </body>
    </html>
  );
}
