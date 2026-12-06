/**
 * Ambient declarations for the `react` module-table entry.
 *
 * The browser half never installs React or `@types/react` — React arrives at
 * runtime through the Client module table (`require('react')`). These
 * declarations only cover the members the sources actually use, and stay
 * deliberately loose (`any` results, `Record<string, any>` props) so the
 * checkJs gate validates our own data shapes instead of React's type system.
 */

declare module 'react' {
  /** Accepts any tag or component; the renderer owns the element type. */
  export type ElementType = any

  /** Props bag: any value passes, and handlers get typed `any` event params. */
  export interface Props extends Record<string, any> {
    onChange?: (event: any) => void
    onClick?: (event: any) => void
    onInput?: (event: any) => void
    onKeyDown?: (event: any) => void
    onKeyUp?: (event: any) => void
  }

  /** Create one element. Deliberately untyped beyond the props bag. */
  export function createElement(type: ElementType, props?: Props | null, ...children: any[]): any

  /** Component state: loose, because components render through `createElement`. */
  export function useState(initial: any): [any, (next: any) => void]

  /** Run an effect; the optional returned disposer cleans it up. */
  export function useEffect(effect: () => void | (() => void), deps?: readonly unknown[]): void

  /** Run a layout effect before paint; the optional returned disposer cleans it up. */
  export function useLayoutEffect(effect: () => void | (() => void), deps?: readonly unknown[]): void

  /** Memoize a computed value until its dependencies change. */
  export function useMemo<T>(factory: () => T, deps?: readonly unknown[]): T

  /** A mutable ref box. */
  export function useRef(initial: any): any

  /** A stable callback identity across renders. */
  export function useCallback<T extends (...args: any[]) => any>(callback: T, deps?: readonly unknown[]): T

  /** Subscribe to an external store inside a render. */
  export function useSyncExternalStore(
    subscribe: (onStoreChange: () => void) => () => void,
    getSnapshot: () => any,
    getServerSnapshot?: () => any,
  ): any
}
