import sharp from 'sharp';

function colorDistance(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

export async function imageToMosaicGrid(imageInput, size = 40) {
  const { data } = await sharp(imageInput)
    .ensureAlpha()
    .resize(size, size, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const totalPixels = size * size;
  let transparentCount = 0;
  for (let i = 0; i < totalPixels; i++) {
    if (data[i * 4 + 3] < 20) transparentCount++;
  }
  const hasAlphaBackground = transparentCount > totalPixels * 0.05;

  // Estimate plain background color from border pixels when image is opaque
  let bgR = 255;
  let bgG = 255;
  let bgB = 255;
  if (!hasAlphaBackground) {
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let borderCount = 0;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (x === 0 || y === 0 || x === size - 1 || y === size - 1) {
          const idx = (y * size + x) * 4;
          sumR += data[idx];
          sumG += data[idx + 1];
          sumB += data[idx + 2];
          borderCount++;
        }
      }
    }
    bgR = sumR / borderCount;
    bgG = sumG / borderCount;
    bgB = sumB / borderCount;
  }

  const scores = Array.from({ length: size }, () => Array(size).fill(-1));
  let minScore = Infinity;
  let maxScore = -Infinity;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];

      if (hasAlphaBackground) {
        if (a < 18) continue;
        const alphaNorm = a / 255;
        const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        // Combines opacity and darkness so soft blue glow maps to low shades (1-2) and solid dark crest maps to peak shades (5-7)
        const score = alphaNorm * (0.28 + 0.72 * (1 - lum));
        scores[y][x] = score;
        if (score < minScore) minScore = score;
        if (score > maxScore) maxScore = score;
      } else {
        const dist = colorDistance(r, g, b, bgR, bgG, bgB);
        if (dist < 28) continue;
        const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        const score = 1 - lum;
        scores[y][x] = score;
        if (score < minScore) minScore = score;
        if (score > maxScore) maxScore = score;
      }
    }
  }

  const span = maxScore - minScore;
  const grid = Array.from({ length: size }, () => Array(size).fill(0));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const s = scores[y][x];
      if (s < 0) {
        grid[y][x] = 0;
        continue;
      }
      const norm = span > 1e-6 ? (s - minScore) / span : 1;
      grid[y][x] = Math.max(1, Math.min(7, 1 + Math.round(norm * 6)));
    }
  }

  return grid;
}
