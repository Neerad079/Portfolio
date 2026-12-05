/**
 * Shared mutable bridge between the Selected Work section and the Three.js particle globe.
 * Work writes scroll position, pointer drag deltas and toggle flags; ParticleField reads them
 * every animation frame and writes back projected screen-space anchors for the tether & click hits.
 * Plain object: zero React re-renders on every frame.
 */
export const workGlobe = {
  /** Fractional project index from scroll: 0 = first project facing viewer, 1 = second, ... */
  position: 0,
  /** Index of the active featured project. */
  active: 0,
  /** Featured projects shown as primary discs: [{ name }]. */
  items: [],
  /** Secondary GitHub repos shown as minor orbiting discs: [{ id, tag, label, lang, url }]. */
  repos: [],
  /** Whether secondary repo discs are shown on the icosahedron vertices. */
  showRepos: true,
  /** Screen-space anchor of the locked featured project disc for the SVG tether beam. */
  anchor: null,
  /** Screen-space hit targets populated every frame: [{ type, idx, x, y, r, depth, repo? }]. */
  hitNodes: [],
  /** True while the user is actively dragging the globe. */
  dragging: false,
  /** True while inertia glide or a clicked repo node holds the globe orientation. */
  freeSpin: false,
  /** True during fast rotation (used to dim the floating preview card gracefully). */
  spinning: false,
  /** Accumulated drag rotation delta (radians), drained each frame by ParticleField. */
  dragDeltaX: 0,
  dragDeltaY: 0,
  /** Angular velocity (radians/frame) for post-drag inertia fling. */
  velX: 0,
  velY: 0,
  /** When >= 0, slerps that secondary repo vertex to the front. */
  focusRepoIdx: -1,
  /** Callbacks fired when a free drag/fling settles on a featured project or repo node. */
  onSnapFeatured: null,
  onSnapRepo: null,
};
