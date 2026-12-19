# TMS by Texotron — website

Website for **TMS, the Texotron Monitoring System by KGSG**: a walkable 3D weaving shed, the TMS box in close-up, a live replica of the TMS app dashboard and a book-a-demo form.

All machine numbers on the site come from a **sample shed simulated in the browser** and are labelled as such.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static site in ./out (relative paths, host anywhere)
```

## Where things live

| What | Where |
|---|---|
| Brand, copy, contact email | `lib/content.ts` |
| Page sections (order = camera route) | `app/page.tsx`, `components/sections/*` |
| Camera pose per section | `lib/cameraPaths.ts` |
| 3D shed, looms, TMS box | `components/scene/*` |
| Sample-shed simulator | `lib/data/simulator.ts` |
| App tile colours & tile logic | `lib/tile.ts`, `components/ui/LoomTile.tsx` |

## Connecting real looms

The UI reads from a `FactoryDataSource` (`lib/data/types.ts`). Set
`NEXT_PUBLIC_DATA_SOURCE=live`, `NEXT_PUBLIC_API_BASE` and `NEXT_PUBLIC_WS_URL`
and implement the endpoints described in `lib/data/liveSource.ts`; nothing else changes.

## Demo form

Without a backend the form shows the request ready to email to hello@tms.in.
Set `NEXT_PUBLIC_DEMO_ENDPOINT` to a form/CRM webhook to send it directly.
