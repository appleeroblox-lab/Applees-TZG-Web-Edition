// Keep the visual horizon, flight contact and Worker catalog in agreement.
export const BLACK_HOLE_RENDER_SCALE=1.35;
export const GAS_CORE_RADIUS=104;
export function gasExitRadius(body){return Math.max(340,Math.min(480,(body?.r||180)*1.2))}
