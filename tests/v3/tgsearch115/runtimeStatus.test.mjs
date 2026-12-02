import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createRequire } from 'node:module'
const { computed, reactive, ref } = createRequire(new URL('../../../plugins.v3/tgsearch115/frontend/package.json', import.meta.url))('vue')

// Execute Page.vue's actual state/computed/request code so dropping its TG
// assignment reproduces the reported bug, even when all other sources load.
const page = readFileSync(new URL('../../../plugins.v3/tgsearch115/frontend/src/components/Page.vue', import.meta.url), 'utf8')
function section(start, end) {
  return page.slice(page.indexOf(start), page.indexOf(end, page.indexOf(start)))
}
const createPageStatus = new Function(
  'reactive', 'ref', 'computed', 'props', 'PID', 'config', 'loginOk', 'timeline', 'sourceHealth',
  [
    section('function unwrapApiResponse(', 'const MANUAL_CACHE_KEY'),
    section('const runtime = reactive(', 'const diagnosticsExpanded'),
    'const statusLoading = ref(false)',
    section('const statusText = computed(', 'const versionMismatch'),
    section('const channelCount = computed(', 'const loginOk'),
    section('async function loadRuntimeStatus()', 'async function retryTask('),
    'return { runtime, statusText, channelCount, statusLoading, loadRuntimeStatus }',
  ].join('\n'),
)

function setup(responses) {
  const calls = []
  const props = {
    api: {
      async get(path) {
        calls.push(path)
        const response = responses.shift()
        if (response instanceof Error) throw response
        return response
      },
    },
  }
  const state = createPageStatus(
    reactive, ref, computed, props, ref('TgSearch115'),
    reactive({ enabled: true }), ref(true), reactive({}), ref({}),
  )
  return { ...state, calls }
}

function response(tg) {
  return { success: true, tg, pansou: { enabled: true }, juying: { enabled: false } }
}

test('initial status is unknown until the API returns, not an empty channel list', () => {
  const state = setup([])
  assert.match(state.statusText.value, /TG 状态读取中/)
  assert.equal(state.channelCount.value, null)
  assert.doesNotMatch(state.statusText.value, /无频道|未配置频道/)
})

test('TG counters and summary load from the real runtime API response', async () => {
  const tg = { enabled: true, configured_channels: 18, enabled_channels: 16, status: 'enabled' }
  const state = setup([response(tg)])
  await state.loadRuntimeStatus()
  assert.deepEqual({ ...state.runtime.tg }, tg)
  assert.equal(state.channelCount.value, 18)
  assert.match(state.statusText.value, /TG 已启用（16 个频道）/)
  assert.match(state.statusText.value, /PanSou 已启用/)
  assert.deepEqual(state.calls, ['plugin/TgSearch115/runtime/status'])
  assert.equal(state.statusLoading.value, false)
})

test('runtime TG state is refreshed when channel switches change', async () => {
  const state = setup([
    response({ enabled: true, configured_channels: 18, enabled_channels: 16, status: 'enabled' }),
    response({ enabled: false, configured_channels: 18, enabled_channels: 16, status: 'disabled' }),
    response({ enabled: true, configured_channels: 20, enabled_channels: 19, status: 'enabled' }),
  ])
  await state.loadRuntimeStatus()
  await state.loadRuntimeStatus()
  assert.match(state.statusText.value, /TG 已关闭/)
  await state.loadRuntimeStatus()
  assert.match(state.statusText.value, /TG 已启用（19 个频道）/)
  assert.equal(state.channelCount.value, 20)
})

test('configured but disabled channels are distinct from no configuration', async () => {
  const state = setup([
    response({ enabled: true, configured_channels: 18, enabled_channels: 0, status: 'empty' }),
    response({ enabled: true, configured_channels: 0, enabled_channels: 0, status: 'empty' }),
  ])
  await state.loadRuntimeStatus()
  assert.match(state.statusText.value, /频道均已停用/)
  assert.equal(state.channelCount.value, 18)
  await state.loadRuntimeStatus()
  assert.match(state.statusText.value, /未配置频道/)
  assert.equal(state.channelCount.value, 0)
})

test('TG state loads from direct, Axios and nested MoviePilot envelopes', async () => {
  const payload = response({ enabled: true, configured_channels: 8, enabled_channels: 7, status: 'enabled' })
  for (const envelope of [payload, { data: payload }, { success: true, data: payload }, { data: { code: 0, data: payload } }]) {
    const state = setup([envelope])
    await state.loadRuntimeStatus()
    assert.match(state.statusText.value, /TG 已启用（7 个频道）/)
    assert.equal(state.channelCount.value, 8)
  }
})

test('initial request failure or missing TG data cannot claim there are no channels', async () => {
  for (const result of [new Error('offline'), { success: false }, { success: true }]) {
    const state = setup([result])
    await state.loadRuntimeStatus()
    assert.match(state.statusText.value, /TG 状态读取失败/)
    assert.equal(state.channelCount.value, null)
    assert.equal(state.statusLoading.value, false)
  }
})

test('a transient refresh error retains the last verified counters', async () => {
  const state = setup([
    response({ enabled: true, configured_channels: 18, enabled_channels: 16, status: 'enabled' }),
    new Error('offline'),
  ])
  await state.loadRuntimeStatus()
  await state.loadRuntimeStatus()
  assert.match(state.statusText.value, /TG 已启用（16 个频道）/)
  assert.equal(state.channelCount.value, 18)
  assert.equal(state.statusLoading.value, false)
})
