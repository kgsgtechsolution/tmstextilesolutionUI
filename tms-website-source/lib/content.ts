/**
 * Brand & copy in one place.
 * Contact details marked PLACEHOLDER must be replaced before launch.
 */
export const BRAND = {
  name: 'Texotron',
  by: 'KGSG',
  product: 'TMS',
  productLong: 'Texotron Monitoring System',
  site: 'tmstextilesolution.in',
  url: 'https://tmstextilesolution.in/',
  tagline: 'Every loom in your shed, live on your phone',
  description:
    'TMS reads each loom’s own numbers — efficiency, rpm, cloth, stops and warp left — and turns your whole weaving shed into a live 3D twin on your phone, laptop and shed TV.',
};

export const CONTACT = {
  email: 'kgsgtechsolution@gmail.com',
  phone: '+91 00000 00000', // PLACEHOLDER
  instagram: { handle: '@tmstextilesolution.in', url: 'https://www.instagram.com/tmstextilesolution.in/', message: 'https://ig.me/m/tmstextilesolution.in' },
  hours: 'Mon–Sat · 09:00–19:00',
  address: 'Texotron · KGSG', // PLACEHOLDER — add full address
  // Set NEXT_PUBLIC_DEMO_ENDPOINT to POST demo requests as JSON (e.g. a Formspree/CRM webhook).
  endpoint: process.env.NEXT_PUBLIC_DEMO_ENDPOINT || '',
};

export const NAV = [
  { id: 'box1', label: 'The box' },
  { id: 'explore', label: 'Floor' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'tile', label: 'Loom tile' },
  { id: 'benefits', label: 'Why TMS' },
  { id: 'features', label: 'Features' },
];

/** TMS box anatomy, as on the device. Items marked "to confirm" are for KGSG to finalise. */
export const BOX_FEATURES = [
  ['Top display', 'Looms running / total, plus a status square for every loom'],
  ['SIGNAL light', 'Blue — blinks as loom data streams to the cloud'],
  ['HEALTH light', 'Green — box powered and healthy'],
  ['Power', '5V DC input with OFF / ON switch'],
  ['Network', 'LAN port to the shed network'],
  ['Loom link', 'Reads each loom’s own counters (connection details to confirm)'],
];
