// @ts-check
/**
 * dsh-lyrics — browser half, orbview: the React mount for one orb canvas.
 *
 * Keeps the renderer's lifecycle (create once, feed state, stop on unmount)
 * away from the UI components that place the orb in the composer, the start
 * screen, and the settings preview.
 *
 * Source module. Build with `node scripts/build-client.mjs`; the served artifact
 * is the generated root client.js. Imports must be relative `./x.js` files or
 * `react`.
 */

import * as React from 'react'
import { OrbRenderer, ORB_STATES } from './orb.js'

/** @typedef {import('./types.js').OrbState} OrbState */
/** @typedef {import('./types.js').OrbMood} OrbMood */

const h = React.createElement
const MOODS = /** @type {OrbMood[]} */ (['live', 'dormant', 'alert'])

/**
 * One orb canvas. Geometry is owned by the renderer; CSS stretches the canvas
 * to its container, so `size` is the backing-store size in CSS pixels.
 * @param {{ size?: number, state?: OrbState, mood?: OrbMood, level?: number, demo?: boolean }} props
 * @returns {any}
 */
export function VoiceOrb(props) {
  const canvasRef = React.useRef(null)
  const rendererRef = React.useRef(null)
  const size = Number(props.size) > 0 ? Number(props.size) : 32
  const state = /** @type {OrbState} */ (ORB_STATES.includes(/** @type {any} */ (props.state)) ? props.state : 'idle')
  const mood = /** @type {OrbMood} */ (MOODS.includes(/** @type {any} */ (props.mood)) ? props.mood : 'live')
  const level = clampLevel(props.level)

  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!(canvas instanceof HTMLCanvasElement)) return undefined
    const renderer = new OrbRenderer(canvas, {
      size,
      state,
      mood,
      level,
      demo: props.demo === true,
    })
    rendererRef.current = renderer
    renderer.start()
    return () => {
      renderer.stop()
      rendererRef.current = null
    }
    // Mount-only: state, mood, level, and size follow through their own effects.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  React.useEffect(() => {
    rendererRef.current?.resize(size)
  }, [size])

  React.useEffect(() => {
    rendererRef.current?.setState(state)
  }, [state])

  React.useEffect(() => {
    rendererRef.current?.setMood(mood)
  }, [mood])

  React.useEffect(() => {
    rendererRef.current?.setLevel(level)
  }, [level])

  return h('canvas', { ref: canvasRef, className: 'lyrics-orb-canvas', 'aria-hidden': 'true' })
}

/**
 * @param {unknown} value
 * @returns {number}
 */
function clampLevel(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return 0
  return number < 0 ? 0 : (number > 1 ? 1 : number)
}
