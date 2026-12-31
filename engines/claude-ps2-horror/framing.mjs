// Use the same safety margins for early checks and all encoded frames.
export function checkVehicle(m, f) {
  if (!Array.isArray(m?.frame) || m.frame.length !== 8 ||
      !Number.isFinite(m.carHeight) || m.carHeight > 2.6 ||
      m.frame.some(p => !Array.isArray(p) || p.length !== 2 ||
        !p.every(Number.isFinite) || Math.abs(p[0]) > .94 || Math.abs(p[1]) > .91)) {
    throw Error('Vehicle outside safe frame or invalid geometry at ' + f + ' ' + JSON.stringify(m));
  }
}

// Sample the last camera move before writing JPEGs. The full pass still checks every frame.
export async function checkEnding(seek, count, fps) {
  for (let f = Math.max(0, count - 12); f < count; f++) {
    checkVehicle(await seek(f / fps), f);
  }
}
