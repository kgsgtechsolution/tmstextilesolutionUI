'use client';
import { useState } from 'react';
import { BRAND, CONTACT, NAV } from '@/lib/content';
import { Logo } from '@/components/ui/Logo';
import { Reveal, SplitHeading } from '@/components/ui/Primitives';
import { scrollToId } from '@/components/Providers';

export function Contact() {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error' | 'compose'>('idle');
  const [draft, setDraft] = useState('');
  const [copied, setCopied] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    if (!CONTACT.endpoint) {
      // No backend configured yet: hand the request to the visitor's mail app.
      const body = Object.entries(payload)
        .map(([k, v]) => `${k}: ${v}`)
        .join('\n');
      setDraft(body);
      setState('compose');
      return;
    }
    setState('sending');
    try {
      const r = await fetch(CONTACT.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      setState(r.ok ? 'done' : 'error');
    } catch {
      setState('error');
    }
  };

  return (
    <section id="contact" className="relative min-h-[100svh] overflow-hidden px-4 pb-8 pt-28 md:px-10">
      <div className="scrim-bottom pointer-events-none absolute inset-x-0 bottom-0 h-full" />
      <div className="relative mx-auto max-w-[1300px]">
        <div className="grid gap-10 lg:grid-cols-[1fr_560px] lg:items-center">
          <Reveal className="m-backing pointer-events-auto">
            <div className="eyebrow">Book a demo</div>
            <SplitHeading text="See TMS on your own looms" italicFrom={3} className="display mt-5 text-[48px] text-white md:text-[80px]" />
            <p className="mt-5 max-w-[480px] text-[16px] leading-relaxed text-white/70">Tell us about your shed: how many looms, which make, where you are. We&rsquo;ll get back to you to set up a demo.</p>
            <p className="mt-4 text-[15px] text-white/60">
              Or email{' '}
              <a className="text-thread underline-offset-4 hover:underline" href={`mailto:${CONTACT.email}`}>
                {CONTACT.email}
              </a>
            </p>
            <a
              href={CONTACT.instagram.message}
              target="_blank"
              rel="noopener noreferrer"
              className="grad-btn mt-6 flex w-fit max-w-full items-center gap-3 rounded-xl px-5 py-3.5 text-[15px] font-semibold text-white"
            >
              <InstagramIcon className="h-6 w-6 shrink-0" />
              Message us for a demo
            </a>
            <a
              href={CONTACT.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex max-w-full items-center gap-3 rounded-xl border border-white/25 bg-black/60 px-5 py-3 text-[15px] text-white transition hover:border-thread"
            >
              <InstagramIcon className="h-6 w-6 shrink-0" />
              <span className="min-w-0">
                <span className="block text-[12px] text-white/60">Follow us on Instagram</span>
                <span className="block break-words font-semibold">{CONTACT.instagram.handle}</span>
              </span>
            </a>
          </Reveal>

          <Reveal className="glass pointer-events-auto rounded-[28px] p-5 md:p-7" delay={0.1}>
            {state === 'compose' ? (
              <div className="min-h-[420px]">
                <div className="display text-[28px] text-white">Your request is ready to send</div>
                <p className="mt-2 text-[14px] text-white/60">
                  Send these details to <span className="text-white">{CONTACT.email}</span> and we&rsquo;ll get back to you to set up a demo.
                </p>
                <pre className="mt-4 max-h-[200px] overflow-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-black/30 p-4 text-[13px] text-white/80">{draft}</pre>
                <div className="mt-4 flex flex-wrap gap-2">
                  <a href={`mailto:${CONTACT.email}?subject=${encodeURIComponent('TMS demo request')}&body=${encodeURIComponent(draft)}`} className="grad-btn rounded-xl px-5 py-3 text-[14px] font-semibold text-white">
                    Open email app
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      navigator.clipboard
                        ?.writeText(`To: ${CONTACT.email}\n\n${draft}`)
                        .then(() => setCopied(true))
                        .catch(() => setCopied(false))
                    }
                    className="rounded-xl border border-white/20 px-5 py-3 text-[14px] text-white hover:border-thread"
                  >
                    {copied ? 'Copied' : 'Copy details'}
                  </button>
                  <button type="button" onClick={() => setState('idle')} className="px-3 py-3 text-[14px] text-white/60 hover:text-white">
                    Edit
                  </button>
                </div>
              </div>
            ) : state === 'done' ? (
              <div className="grid min-h-[420px] place-items-center text-center">
                <div>
                  <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-run/15 text-run">
                    <svg width="22" height="22" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                      <path d="m3 8.5 3 3 7-7" />
                    </svg>
                  </div>
                  <div className="display mt-5 text-[32px] text-white">Thanks — we&rsquo;ll be in touch.</div>
                  <p className="mt-2 text-[14px] text-white/60">We&rsquo;ll get back to you to set up your demo.</p>
                </div>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field name="name" label="Your name" autoComplete="name" required />
                  <Field name="phone" label="Phone or WhatsApp" type="tel" autoComplete="tel" required />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field name="factory" label="Factory name" autoComplete="organization" required />
                  <Field name="city" label="City" autoComplete="address-level2" />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field name="looms" label="Number of looms" type="number" />
                  <Field name="make" label="Loom make and model" />
                </div>
                <label className="block">
                  <span className="mb-1.5 block text-[12px] text-white/55">Anything else</span>
                  <textarea id="demo-message" name="message" rows={3} className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-[14px] text-white outline-none transition placeholder:text-white/30 focus:border-thread" placeholder="Fabrics, shifts, what you track today" />
                </label>
                <button type="submit" disabled={state === 'sending'} className="grad-btn flex w-full items-center justify-center gap-2 rounded-xl py-4 text-[15px] font-semibold text-white transition hover:brightness-110 disabled:opacity-60">
                  {state === 'sending' ? 'Sending…' : 'Request a demo →'}
                </button>
                {state === 'error' && <p className="text-[12px] text-stop">Couldn&rsquo;t send — please email {CONTACT.email}.</p>}
              </form>
            )}
          </Reveal>
        </div>

        <footer className="pointer-events-auto relative mt-24 border-t border-white/10 pt-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <button type="button" onClick={() => scrollToId('hero')} aria-label="Back to top" className="self-start">
              <Logo />
            </button>
            <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-white/60">
              {NAV.map((n) => (
                <button key={n.id} type="button" onClick={() => scrollToId(n.id)} className="hover:text-white">
                  {n.label}
                </button>
              ))}
              <button type="button" onClick={() => scrollToId('contact')} className="hover:text-white">
                Book a demo
              </button>
              <a href={CONTACT.instagram.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-white">
                <InstagramIcon className="h-4 w-4" />
                Instagram
              </a>
            </nav>
          </div>
          <div aria-hidden className="tms-wordmark mt-8 select-none text-center font-display text-[30vw] font-extrabold leading-[0.8] md:text-[22vw]">
            TMS
          </div>
          <p className="mt-4 text-center text-[12px] text-white/45">© {new Date().getFullYear()} KGSG · TMS Textile Solution · Texotron Monitoring System for air-jet weaving looms · {BRAND.site}</p>
          <p className="mt-1 text-center text-[11px] text-white/35">All machine figures on this page come from a sample shed simulated in your browser.</p>
        </footer>
      </div>
    </section>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.3" cy="6.7" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

function Field({ name, label, type = 'text', required, autoComplete }: { name: string; label: string; type?: string; required?: boolean; autoComplete?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[12px] text-white/55">
        {label}
        {required && <span className="text-thread"> *</span>}
      </span>
      <input id={`demo-${name}`} name={name} type={type} required={required} autoComplete={autoComplete} className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-[14px] text-white outline-none transition placeholder:text-white/30 focus:border-thread" />
    </label>
  );
}
