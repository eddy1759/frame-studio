export type FramePalette = {
  frameStart: string;
  frameEnd: string;
  accent: string;
  accentSoft: string;
  shadow: string;
};

export type FrameImagePlacement = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type FrameTitleConfig = {
  text: string;
  fontFamily: string;
  fontWeight?: string | number;
  fontSizeRatio: number;
  color: string;
  position: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  align: "left" | "center" | "right";
};


export const PORTRAIT_PLACEMENT: FrameImagePlacement = {
  x: 0.1296296296,
  y: 0.1354166667,
  width: 0.7407407407,
  height: 0.7291666667,
};

export const SQUARE_PLACEMENT: FrameImagePlacement = {
  x: 0.1296296296,
  y: 0.1296296296,
  width: 0.7407407407,
  height: 0.7407407407,
};

export const LANDSCAPE_PLACEMENT: FrameImagePlacement = {
  x: 0.125,
  y: 0.1111111111,
  width: 0.75,
  height: 0.7777777778,
};

export const PALETTES: FramePalette[] = [
  { frameStart: '#0b132b', frameEnd: '#1d4ed8', accent: '#fbbf24', accentSoft: '#f8fafc', shadow: '#1d4ed8' }, // Political
  { frameStart: '#fff1f2', frameEnd: '#f472b6', accent: '#be185d', accentSoft: '#fbcfe8', shadow: '#f472b6' }, // Wedding
  { frameStart: '#0f172a', frameEnd: '#16a34a', accent: '#22c55e', accentSoft: '#e2e8f0', shadow: '#16a34a' }, // Movement
  { frameStart: '#f8fafc', frameEnd: '#f59e0b', accent: '#b45309', accentSoft: '#fde68a', shadow: '#d97706' }, // Religion
  { frameStart: '#fee2e2', frameEnd: '#fb7185', accent: '#7c3aed', accentSoft: '#fde68a', shadow: '#f43f5e' }, // Birthday
  { frameStart: '#1e293b', frameEnd: '#0f172a', accent: '#f59e0b', accentSoft: '#f8fafc', shadow: '#334155' }, // Graduation
  { frameStart: '#0f766e', frameEnd: '#14b8a6', accent: '#e2e8f0', accentSoft: '#ccfbf1', shadow: '#115e59' }, // Holiday
  { frameStart: '#111827', frameEnd: '#374151', accent: '#f3f4f6', accentSoft: '#3b82f6', shadow: '#4b5563' }, // Sports
  { frameStart: '#14532d', frameEnd: '#4d7c0f', accent: '#dcfce7', accentSoft: '#86efac', shadow: '#166534' }, // Nature
  { frameStart: '#111827', frameEnd: '#7c3aed', accent: '#fda4af', accentSoft: '#bfdbfe', shadow: '#7c3aed' }, // Abstract
];

function toPlacementPixels(
  width: number,
  height: number,
  placement: FrameImagePlacement,
) {
  const left = Math.round(width * placement.x);
  const top = Math.round(height * placement.y);
  const right = Math.round(width * (placement.x + placement.width));
  const bottom = Math.round(height * (placement.y + placement.height));

  return {
    left,
    top,
    right,
    bottom,
    width: right - left,
    height: bottom - top,
  };
}

// Simple hash to deterministically pick a palette based on the frame name
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

export function generateMockSvgString(width: number, height: number, name: string, titleConfig?: FrameTitleConfig): string {
  const w = Math.round(Number(width) || 0);
  const h = Math.round(Number(height) || 0);
  
  if (w <= 0 || h <= 0) {
    throw new Error(`Invalid dimensions: ${width}x${height}`);
  }

  const isLandscape = w > h;
  const isSquare = w === h;
  const placement = isSquare ? SQUARE_PLACEMENT : (isLandscape ? LANDSCAPE_PLACEMENT : PORTRAIT_PLACEMENT);
  const palette = PALETTES[hashString(name) % PALETTES.length];

  const placementPx = toPlacementPixels(w, h, placement);
  const minSide = Math.min(w, h);
  
  const outerInset = Math.round(minSide * 0.028);
  const cornerRadius = Math.round(minSide * 0.045);
  const borderStroke = Math.max(10, Math.round(minSide * 0.012));
  const accentStroke = Math.max(8, Math.round(minSide * 0.008));
  
  const railWidth = Math.max(28, Math.round(minSide * 0.048));
  const railHeight = Math.max(
    120,
    Math.round(placementPx.height * (w > h ? 0.82 : 0.94)),
  );
  
  const railY = placementPx.top + Math.round((placementPx.height - railHeight) / 2);
  const topY = Math.round(minSide * 0.1);
  const bottomY = h - Math.round(minSide * 0.12);
  const circleRadius = Math.max(18, Math.round(minSide * 0.026));
  
  const ringPath = `M0 0H${w}V${h}H0Z M${placementPx.left} ${placementPx.top}H${placementPx.right}V${placementPx.bottom}H${placementPx.left}Z`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}px" height="${h}px">
  <defs>
    <linearGradient id="frameFill" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${palette.frameStart}" />
      <stop offset="100%" stop-color="${palette.frameEnd}" />
    </linearGradient>
    <linearGradient id="edgeGlow" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${palette.accent}" stop-opacity="0.9" />
      <stop offset="100%" stop-color="${palette.accent}" stop-opacity="0.25" />
    </linearGradient>
  </defs>
  <path d="${ringPath}" fill="url(#frameFill)" fill-rule="evenodd" />
  <rect x="${outerInset}" y="${outerInset}" width="${w - outerInset * 2}" height="${h - outerInset * 2}" rx="${cornerRadius}" fill="none" stroke="url(#edgeGlow)" stroke-width="${borderStroke}" />
  <rect x="${placementPx.left}" y="${placementPx.top}" width="${placementPx.width}" height="${placementPx.height}" rx="${Math.round(cornerRadius * 0.6)}" fill="none" stroke="${palette.accent}" stroke-opacity="0.75" stroke-width="${accentStroke}" />
  <rect x="${outerInset + 16}" y="${railY}" width="${railWidth}" height="${railHeight}" rx="${Math.round(railWidth / 2)}" fill="${palette.shadow}" opacity="0.4" />
  <rect x="${w - outerInset - railWidth - 16}" y="${railY}" width="${railWidth}" height="${railHeight}" rx="${Math.round(railWidth / 2)}" fill="${palette.shadow}" opacity="0.4" />
  <circle cx="${Math.round(w * 0.24)}" cy="${topY}" r="${circleRadius}" fill="${palette.accentSoft}" opacity="0.72" />
  <circle cx="${Math.round(w * 0.5)}" cy="${Math.round(topY * 0.92)}" r="${Math.round(circleRadius * 1.3)}" fill="${palette.accent}" opacity="0.56" />
  <circle cx="${Math.round(w * 0.76)}" cy="${topY}" r="${circleRadius}" fill="${palette.accentSoft}" opacity="0.72" />
  ${!titleConfig ? `
  <line x1="${Math.round(w * 0.24)}" y1="${bottomY}" x2="${Math.round(w * 0.76)}" y2="${bottomY}" stroke="${palette.accentSoft}" stroke-width="${Math.max(6, Math.round(minSide * 0.007))}" stroke-linecap="round" opacity="0.55" />
  <line x1="${Math.round(w * 0.3)}" y1="${bottomY + Math.round(minSide * 0.03)}" x2="${Math.round(w * 0.7)}" y2="${bottomY + Math.round(minSide * 0.03)}" stroke="${palette.accent}" stroke-width="${Math.max(4, Math.round(minSide * 0.005))}" stroke-linecap="round" opacity="0.5" />
  ` : ''}
</svg>`;
}

export function generateMockSvgFile(width: number, height: number, name: string, titleConfig?: FrameTitleConfig): File {
  const w = Number(width);
  const h = Number(height);
  const svgString = generateMockSvgString(w, h, name, titleConfig);
  const blob = new Blob([svgString], { type: 'image/svg+xml' });
  const sanitizedName = name.toLowerCase().replace(/[^a-z0-9]/g, '-');
  return new File([blob], `${sanitizedName}-mock.svg`, { type: 'image/svg+xml' });
}
