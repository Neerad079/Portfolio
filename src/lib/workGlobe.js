/**
 * Shared state between the Selected Work section and the particle globe behind it.
 * Work writes the scroll-driven project position; ParticleField reads it every frame
 * to turn the globe and light the active project's tiles. Plain object, no re-renders.
 */
export const workGlobe = {
  /** Fractional project index: 0 = first project facing the viewer, 1 = second, ... */
  position: 0,
  /** Index of the project whose preview is showing. */
  active: 0,
  /** Projects shown as tiles: [{ name, kind }]. */
  items: [],
};
