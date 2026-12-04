// @ts-check
/**
 * dsh-lyrics — browser half, index, the plugin wiring itself.
 *
 * Source module. Build with `node scripts/build-client.mjs`; the served artifact is
 * the generated root client.js. Imports must be relative `./x.js` files or `react`.
 */

import { NS, DICT } from './dict.js'
import { createActions } from './actions.js'
import { createStore } from './store.js'
import { injectStyles, LyricsPresence, LyricsHeroButton, LyricsSectionIcon, LyricsSettings } from './ui.js'

/** @typedef {import('./types.js').PluginContext} PluginContext */

/** Browser services this plugin depends on. */
export const inject = ['remote', 'slots', 'locale']

/**
 * Register the locale, the styles, and the four slot occupants.
 * @param {PluginContext} ctx
 * @returns {void}
 */
export function apply(ctx) {
  ctx.effect(() => ctx.locale.register(NS, { zh: DICT.zh, en: DICT.en }))
  ctx.effect(() => injectStyles())
  const store = createStore()
  const actions = createActions(ctx, store)
  ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
    name: 'conversation.composer.dock',
    id: 'lyrics',
    order: 6,
    locale: NS,
    inject: () => actions,
  }, LyricsPresence))
  ctx.slots.inject('conversation.hero.options', () => ctx.slots.register({
    name: 'conversation.hero.options',
    id: 'lyrics',
    order: 6,
    locale: NS,
    inject: () => actions,
  }, LyricsHeroButton))
  ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section',
    id: 'lyrics',
    order: 60,
    label: 'Lyrics',
    locale: NS,
    inject: () => ({
      store,
      refreshStatus: actions.refreshStatus,
      runSelfTest: actions.runSelfTest,
      updateSettings: actions.updateSettings,
      savePrompt: actions.savePrompt,
    }),
  }, LyricsSettings))
  ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
    name: 'settings.section.icon',
    id: 'lyrics',
    order: 60,
    inject: () => ({}),
  }, LyricsSectionIcon))
}
