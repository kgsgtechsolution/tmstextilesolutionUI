import type { QualityTier } from './store';

export interface DeviceProfile {
  tier: QualityTier;
  webgl: boolean;
  mobile: boolean;
  reducedMotion: boolean;
}

export function detectDevice(): DeviceProfile {
  const params = new URLSearchParams(window.location.search);
  const forced = params.get('quality');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const mobile = window.innerWidth < 768 || (coarse && window.innerWidth < 1100);

  let webgl = false;
  let software = false;
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    webgl = !!gl;
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const r = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
      software = /swiftshader|llvmpipe|software/i.test(r);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    webgl = false;
  }
  if (forced === 'static') webgl = false;

  const nav = navigator as Navigator & { deviceMemory?: number };
  let tier: QualityTier = 'high';
  if (mobile || software) tier = 'low';
  else if ((nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4) tier = 'medium';
  if (forced === 'high' || forced === 'medium' || forced === 'low') tier = forced;

  return { tier, webgl, mobile, reducedMotion };
}
