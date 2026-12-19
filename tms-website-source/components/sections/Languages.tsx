'use client';
import { Reveal } from '@/components/ui/Primitives';

const LANGS = [
  { t: 'English', lang: 'en' },
  { t: 'ગુજરાતી', lang: 'gu' },
  { t: 'हिन्दी', lang: 'hi' },
  { t: 'मराठी', lang: 'mr' },
  { t: 'தமிழ்', lang: 'ta' },
];

export function Languages() {
  const row = (outline: boolean, reverse: boolean, key: string) => (
    <div className="flex overflow-hidden" aria-hidden key={key}>
      <div className={`flex shrink-0 gap-12 pr-12 ${reverse ? 'marquee-rev' : 'marquee'}`}>
        {[...LANGS, ...LANGS, ...LANGS].map((l, i) => (
          <span key={i} lang={l.lang} className={`font-lang whitespace-nowrap text-[64px] font-semibold leading-[1.25] md:text-[120px] ${outline ? 'lang-outline' : 'text-white'}`}>
            {l.t}
            <span className="mx-6 inline-block h-3 w-3 rounded-full bg-thread align-middle md:mx-10" />
          </span>
        ))}
      </div>
    </div>
  );
  return (
    <section id="languages" className="relative flex min-h-[110vh] flex-col justify-center overflow-hidden py-24">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(5,8,13,0.86),rgba(5,8,13,0.55)_70%)]" />
      <Reveal className="relative mx-auto max-w-[900px] px-5 text-center">
        <p className="display text-[28px] text-white md:text-[40px]">
          The whole app switches language with one tap, so every weaver reads it in <span className="grad-text">their own.</span>
        </p>
      </Reveal>
      <div className="relative mt-12 space-y-2">
        {row(false, false, 'a')}
        {row(true, true, 'b')}
      </div>
      <p className="relative mt-10 text-center text-[14px] text-white/55">Available in English, Gujarati, Hindi, Marathi and Tamil.</p>
    </section>
  );
}
