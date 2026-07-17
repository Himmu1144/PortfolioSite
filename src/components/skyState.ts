/** Shared between NightSky (writes) and PixelKid (reads): where the current
 * shooting star is, as a screen angle in degrees from the kid's shoulder
 * (0 = right, -90 = straight up). null = no star in flight. */
export const skyState = { angle: null as number | null };
