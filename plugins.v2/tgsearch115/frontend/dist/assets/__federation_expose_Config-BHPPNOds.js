import { importShared } from './__federation_fn_import-JrT3xvdd.js';
import { _ as _export_sfc } from './_plugin-vue_export-helper-pcqpp-6-.js';

function resultText(result) {
  return [result?.display_name, result?.title, result?.meta, result?.text]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
}

// Compatibility path for results restored from a pre-v4.7.51 browser cache.
// New API results always carry normalized fields produced by resource_metadata.py.
function legacyMetadata(result) {
  const text = resultText(result);
  const panType = String(result?.pan_type || '').toLowerCase();
  const is4k = /(?<![\w\d])(?:4\s*k|2160[pi]?|3840\s*[x×]\s*2160|uhd)(?![\w\d])/i.test(text);
  const is1080 = !is4k && /(?<![\w\d])(?:1080[pi]?|1920\s*[x×]\s*1080)(?![\w\d])/i.test(text);
  const is720 = !is4k && !is1080 && /(?<![\w\d])(?:720[pi]?|1280\s*[x×]\s*720)(?![\w\d])/i.test(text);
  const subtitle = /(?:中文字幕|中字|简体中文|繁体中文|简繁|\bchs\b|\bcht\b|\.(?:chs|cht)\.(?:srt|ass|sub)|chinese\s+subtitles?)/i.test(text);
  const isRemux = /(?<![\w])(?:remux|原盘|bdmv|blu[\s-]?ray\s+iso|uhd\s+blu[\s-]?ray\s+原盘)(?![\w])/i.test(text);
  const resolution = is4k ? '4k' : is1080 ? '1080p' : is720 ? '720p' : 'unknown';
  return {
    resource_kind: panType === 'magnet' ? 'magnet' : 'pan',
    pan_type: panType || 'other',
    resolution,
    has_chinese_subtitle: subtitle,
    is_remux: isRemux,
    quality_class: isRemux ? 'remux' : subtitle && resolution === '4k' ? 'chs4k' : subtitle && resolution === '1080p' ? 'chs1080p' : resolution,
  }
}

function searchResultMetadata(result) {
  if (result && ['magnet', 'pan'].includes(result.resource_kind) && result.quality_class) return result
  return { ...result, ...legacyMetadata(result) }
}

function filterSearchResults(results, resourceFilter, qualityFilter) {
  return (Array.isArray(results) ? results : []).filter((result) => {
    const metadata = searchResultMetadata(result);
    const panType = String(metadata.pan_type || 'other').toLowerCase();
    if (resourceFilter === 'magnet' && metadata.resource_kind !== 'magnet') return false
    if (resourceFilter === 'pan' && metadata.resource_kind !== 'pan') return false
    if (resourceFilter === '115' && panType !== '115') return false

    if (resourceFilter === 'pan' && qualityFilter !== 'all' && panType !== qualityFilter) return false
    if (resourceFilter === 'magnet' && qualityFilter !== 'all' && metadata.quality_class !== qualityFilter) return false
    // Legacy configuration page filters still use these values. Keep them structured too.
    if (qualityFilter === '4k' && metadata.resolution !== '4k') return false
    if (qualityFilter === '1080p' && metadata.resolution !== '1080p') return false
    const text = resultText(result);
    if (qualityFilter === 'hfr' && !/(?:\b(?:50|60|90|120)\s*fps\b|(?:50|60|90|120)\s*帧(?:率)?|\bhfr\b|高帧率)/i.test(text)) return false
    if (qualityFilter === 'no_hdr' && /(?:\bhdr(?:10\+?)?\b|dolby\s*vision|\bdv\b|dovi|杜比视界)/i.test(text)) return false
    return true
  })
}

const {toDisplayString:_toDisplayString$1,createTextVNode:_createTextVNode$1,resolveComponent:_resolveComponent$1,withCtx:_withCtx$1,createVNode:_createVNode$1,openBlock:_openBlock$1,createBlock:_createBlock$1,createCommentVNode:_createCommentVNode$1,createElementVNode:_createElementVNode$1,withKeys:_withKeys,createElementBlock:_createElementBlock$1,unref:_unref,renderList:_renderList$1,Fragment:_Fragment$1,normalizeClass:_normalizeClass$1,withModifiers:_withModifiers$1} = await importShared('vue');

const {computed: computed$1,ref: ref$1,watch} = await importShared('vue');

const {resolveComponent:_resolveComponent,createVNode:_createVNode,createElementVNode:_createElementVNode,toDisplayString:_toDisplayString,createTextVNode:_createTextVNode,withCtx:_withCtx,openBlock:_openBlock,createBlock:_createBlock,createCommentVNode:_createCommentVNode,createElementBlock:_createElementBlock,Fragment:_Fragment,renderList:_renderList,normalizeClass:_normalizeClass,withModifiers:_withModifiers} = await importShared('vue');


const _hoisted_1 = { class: "tg115-config" };
const _hoisted_2 = {
  key: 0,
  class: "text-caption text-success mb-2"
};
const _hoisted_3 = { class: "d-flex ga-2 mb-3" };
const _hoisted_4 = { class: "d-flex align-center mb-4" };
const _hoisted_5 = { class: "d-flex align-center mb-2 flex-wrap ga-2" };
const _hoisted_6 = {
  key: 0,
  class: "channel-list"
};
const _hoisted_7 = { class: "d-flex align-center px-3 py-2" };
const _hoisted_8 = { class: "channel-meta" };
const _hoisted_9 = { class: "text-body-2 font-weight-medium text-truncate" };
const _hoisted_10 = { class: "text-caption text-medium-emphasis text-truncate" };
const _hoisted_11 = {
  key: 1,
  class: "empty-state"
};
const _hoisted_12 = { class: "auth-status-card" };
const _hoisted_13 = { class: "d-flex align-center mb-1" };
const _hoisted_14 = { class: "text-caption text-medium-emphasis" };
const _hoisted_15 = { class: "auth-status-card" };
const _hoisted_16 = { class: "d-flex align-center mb-1" };
const _hoisted_17 = { class: "text-caption text-medium-emphasis" };
const _hoisted_18 = { class: "tg115-footer mt-4" };
const _hoisted_19 = {
  key: 0,
  class: "d-flex justify-center mb-3"
};
const _hoisted_20 = ["src"];
const _hoisted_21 = { class: "d-flex align-center justify-center" };
const _hoisted_22 = { class: "text-body-2 text-medium-emphasis" };
const _hoisted_23 = { class: "d-flex align-center px-2 py-1 flex-wrap" };
const _hoisted_24 = { class: "text-caption" };
const _hoisted_25 = {
  key: 2,
  class: "empty-state"
};
const _hoisted_26 = {
  class: "text-caption text-medium-emphasis text-truncate",
  style: {"max-width":"60%"}
};

const {computed,onMounted,reactive,ref} = await importShared('vue');

const CONFIG_VERSION = '4.12.8';

// 默认配置结构（与后端 _default_config 一致）

const _sfc_main = {
  __name: 'Config',
  props: {
  pluginId: { type: String, default: 'TgSearch115' },
  api: { type: Object, default: null },
  initialConfig: { type: Object, default: null },
},
  emits: ['save', 'close'],
  setup(__props, { emit: __emit }) {

const props = __props;
const emit = __emit;

const pluginBase = computed(() => `plugin/${props.pluginId || 'TgSearch115'}`);

// 配置界面显示的版本号（与 package.v2.json / plugin_version 保持一致）
const DEFAULTS = {
  enabled: false,
  p115_cookie: '',
  p115_target: '/电影',
  use_rule_groups: true,
  notify_success: true,
  notify_fail: false,
  search_detail_notify: false,
  auto_finish: false,
  periodic_enabled: true,
  period_hours: 2,
  jitter_minutes: 10,
  source_item_delay_min: 5,
  source_item_delay_max: 10,
  search_cache_hours: 2,
  source_failure_threshold: 5,
  source_cooldown_minutes: 5,
  tg_search_enabled: true,
  tg_concurrency: 2,
  tg_page_delay_min: 0.8,
  tg_page_delay_max: 1.5,
  site_detail_delay_min: 1.5,
  site_detail_delay_max: 3,
  magnet_download_mode: 'direct_115',
  direct_timeout_hours: 12,
  offline_poll_seconds: 45,
  offline_max_retries: 3,
  magnet_failover_enabled: true,
  magnet_max_attempts: 5,
  magnet_download_wait_minutes: 1,
  magnet_queue_timeout_hours: 12,
  magnet_cancel_failover: true,
  magnet_rotation_unknown_timeout_minutes: 20,
  magnet_fallback_enabled: true,
  offline_allow_cancel: false,
  wait_for_mp_organize: true,
  site_enabled: false,
  site_app_auth: '',
  site_username: '',
  site_password: '',
  site_magnet_priority: true,
  site_proxy: '',
  site_domain: '',
  juying_enabled: false,
  juying_app_id: '',
  juying_api_key: '',
  juying_personal_key: '',
  juying_username: '',
  juying_password: '',
  juying_checkin_enabled: false,
  juying_luck_enabled: false,
  juying_checkin_hour: 9,
  juying_domain: 'https://www.jying.top',
  pansou_enabled: true,
  pansou_url: 'http://192.168.1.15:8888',
  pansou_token: '',
  pansou_proxy: '',
  pansou_timeout: 60,
  auto_search_budget_seconds: 0,
  pansou_refresh: false,
  pansou_cloud_types: ['115', 'magnet'],
  pansou_max_results: 100,
  tg_channels: [],
};

const config = reactive({ ...DEFAULTS });
const channels = ref([]);
const activeTab = ref('transfer');
const showSecrets = ref(false);
const saving = ref(false);
const periodOptions = [
  { title: '每 1 小时', value: 1 },
  { title: '每 2 小时', value: 2 },
  { title: '每 3 小时', value: 3 },
];
const tgConcurrencyOptions = [
  { title: '1（最保守）', value: 1 },
  { title: '2（推荐）', value: 2 },
  { title: '3', value: 3 },
];
const cooldownOptions = [
  { title: '5 分钟', value: 5 },
  { title: '10 分钟', value: 10 },
  { title: '15 分钟', value: 15 },
  { title: '30 分钟', value: 30 },
  { title: '60 分钟', value: 60 },
];
const pansouCloudOptions = [
  { title: '115 网盘', value: '115' },
  { title: '磁力', value: 'magnet' },
  { title: '夸克网盘', value: 'quark' },
  { title: '百度网盘', value: 'baidu' },
  { title: '阿里网盘', value: 'aliyun' },
  { title: '迅雷网盘', value: 'xunlei' },
  { title: '天翼网盘', value: 'tianyi' },
  { title: 'UC 网盘', value: 'uc' },
  { title: '123 网盘', value: '123' },
];

const newName = ref('');
const newId = ref('');
const importDialog = ref(false);
const importJson = ref('');
const exportDialog = ref(false);
const exportJson = ref('');
const deleteDialog = ref(false);
const pendingDelete = ref(null);
const channelSelectMode = ref(false);
const selectedChannels = ref([]);
const batchDeleteDialog = ref(false);

// 115 扫码登录
const qrDialog = ref(false);
// 115 支持的登录端（friendly 标题 -> app 值，值与 p115client.p115qrcode.APP_TO_SSOENT 一致）
const qrApps = [
  { title: '115 网页端', value: 'web' },
  { title: '115生活_苹果端', value: 'ios' },
  { title: '115_苹果端', value: '115ios' },
  { title: '115生活_安卓端', value: 'android' },
  { title: '115_安卓端', value: '115android' },
  { title: '115生活_苹果平板端', value: 'ipad' },
  { title: '115_苹果平板端', value: '115ipad' },
  { title: '115生活_TV端', value: 'tv' },
  { title: '115生活_Windows端', value: 'os_windows' },
  { title: '115生活_macOS端', value: 'os_mac' },
  { title: '115生活_Linux端', value: 'os_linux' },
  { title: '115生活_微信小程序端', value: 'wechatmini' },
  { title: '115生活_支付宝小程序', value: 'alipaymini' },
  { title: '115_鸿蒙端', value: 'harmony' },
];
const qrApp = ref('web');

// 手动转存 / 手动搜索
const transferUrl = ref('');
const transferTarget = ref('');
const transferLoading = ref(false);
const transferResult = ref(null);
const searchKeyword = ref('');
ref('all');
const resourceFilter = ref('all');
const qualityFilter = ref('all');
ref(false);
const searchResults = ref([]);
computed(() => filterSearchResults(
  searchResults.value,
  resourceFilter.value,
  qualityFilter.value,
));
const searched = ref(false);
ref(3);
ref(-1);  // 正在转存的结果索引（-1=无）
// 观影连通检查
/* 预算仅提供预设档位，避免误填过小/过大值 */
const budgetOptions = [
  { title: '自动（推荐）', value: 0 },
  { title: '150 秒', value: 150 },
  { title: '240 秒', value: 240 },
  { title: '300 秒', value: 300 },
];

const siteChecking = ref(false);
const offlineChecking = ref(false);
const pansouChecking = ref(false);
const checkinLoading = ref(false);
// 115 目录查询/浏览
const dirInfoName = ref('');
const dirBrowserOpen = ref(false);
const dirBrowserCid = ref('0');
ref('0');
const dirBrowserDirs = ref([]);
const dirBrowserLoading = ref(false);
const dirBrowserPath = ref([{ cid: '0', name: '根目录' }]);
const dirBrowserMode = ref('transfer');
const targetPathName = ref('');
let dirInfoTimer = null;
let targetTimer = null;
const dirBrowserPathStr = computed(() => {
  const parts = dirBrowserPath.value.slice(1).map((p) => p.name);
  return parts.length ? '/' + parts.join('/') : ''
});
const transferLabel = computed(() => `115 转存目录（留空用默认：${config.p115_target || '/'}；也可填 cid）`);
const qrData = reactive({ uid: '', time: '', sign: '', qrcode_url: '', app: 'web' });
const qrMsg = ref('');
const qrPolling = ref(false);
let qrTimer = null;

const snackModel = ref(false);
const snackText = ref('');
const snackColor = ref('success');
function snack(text, color = 'success') {
  snackText.value = text;
  snackColor.value = color;
  snackModel.value = true;
}

function clampInteger(value, min, max, fallback) {
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback
}

// 115 登录态：客户端按 Cookie 是否含 UID/CID/SEID 判定（与后端 validate_cookie 一致）
const loginOk = computed(() => {
  const c = String(config.p115_cookie || '');
  return c.length > 0 && ['UID', 'CID', 'SEID'].every((k) => c.includes(k + '='))
});

// Cookie 实测有效性（点「验证」按钮调 /verify_cookie 真实验证；null=未验证）
const verifyLoading = ref(false);
const cookieVerified = ref(null);
const loginStatusText = computed(() => {
  if (!loginOk.value) return '未登录'
  if (cookieVerified.value === true) return '已验证'
  if (cookieVerified.value === false) return 'Cookie已失效'
  return '已登录'
});
const loginStatusColor = computed(() => {
  if (!loginOk.value) return 'grey'
  if (cookieVerified.value === false) return 'error'
  return 'success'
});
const loginStatusIcon = computed(() => {
  if (!loginOk.value) return 'mdi-alert-circle-outline'
  if (cookieVerified.value === false) return 'mdi-alert-circle'
  return 'mdi-check-circle'
});

/* --------------------------- API 调用（兼容 MP 响应封装） --------------------------- */
// MP 的 api.get 可能返回裸数据，也可能包成 {code, success, data, message}，统一兼容。
async function apiGet(path) {
  if (!props.api?.get) return null
  try {
    const res = await props.api.get(`${pluginBase.value}${path}`);
    if (res && typeof res === 'object' && 'data' in res && ('success' in res || 'code' in res)) return res.data
    return res
  } catch (e) {
    const detail = e?.response?.data?.message || e?.message || e;
    snack('请求失败：' + detail, 'error');
    return null
  }
}
async function apiPost(path, data) {
  if (!props.api?.post) return { success: false, message: 'API 不可用（本地预览模式）' }
  try {
    // 45 秒兜底超时：站点响应慢时避免请求永久挂起、界面毫无反馈
    const res = await Promise.race([
      props.api.post(`${pluginBase.value}${path}`, data),
      new Promise((_, rej) => setTimeout(() => rej(new Error('请求超时（站点响应慢，请稍后重试）')), 45000)),
    ]);
    return { success: res?.success === true || res?.code === 0, message: res?.message || '' }
  } catch (e) {
    return { success: false, message: String(e?.message || e) }
  }
}

/* --------------------------- 配置装载 --------------------------- */
function applyConfig(cfg) {
  if (!cfg || typeof cfg !== 'object') return
  Object.keys(DEFAULTS).forEach((k) => {
    if (cfg[k] !== undefined) config[k] = cfg[k];
  });
  const list = Array.isArray(cfg.tg_channels) ? cfg.tg_channels : [];
  channels.value = list.map((c, i) => ({
    uid: c.uid ?? i + 1,
    name: c.name || c.id || c.link || '',
    id: c.id || c.link || c.channel || '',
    enabled: c.enabled !== false,
  }));
}

onMounted(async () => {
  await loadConfig();
  loadAuthStatus();
  // 每天只验证一次 Cookie（防止频繁验证触发 115 风控）
  if (loginOk.value) {
    try {
      const last = localStorage.getItem('tg115_last_verify');
      const today = new Date().toDateString();
      if (last !== today) {
        verifyCookie();
        localStorage.setItem('tg115_last_verify', today);
      }
    } catch (e) { verifyCookie(); }
  }
  // 恢复上次搜索记录
  try {
    const saved = JSON.parse(localStorage.getItem('tg115_last_search') || 'null');
    if (saved && saved.results && saved.results.length) {
      searchKeyword.value = saved.kw || '';
      searchResults.value = saved.results;
      searched.value = true;
    }
  } catch (e) {}
});

async function loadConfig() {
  const data = await apiGet('/config/get');
  if (data) applyConfig(data);
  cookieVerified.value = null;
}

/* 清空 115 Cookie 并立即保存（用于清掉残留/无效值） */
function clearCookie() {
  config.p115_cookie = '';
  snack('Cookie 已清空，正在保存…');
  saveAll();
}

async function verifyCookie() {
  verifyLoading.value = true;
  const res = await apiGet('/verify_cookie');
  verifyLoading.value = false;
  if (res && res.success) {
    cookieVerified.value = res.valid;
    snack(res.message, res.valid ? 'success' : 'error');
  } else {
    cookieVerified.value = false;
    snack((res && res.message) || '验证失败', 'error');
  }
}

/* --------------------------- 115 扫码登录 --------------------------- */
async function openQrcode() {
  qrDialog.value = true;
  await refreshQrcode();
}
async function refreshQrcode() {
  stopQrPoll();
  qrMsg.value = '正在获取二维码…';
  qrData.qrcode_url = '';
  const res = await apiGet(`/qrcode/get?app=${encodeURIComponent(qrApp.value)}`);
  if (res && res.success) {
    qrData.uid = res.uid;
    qrData.time = res.time;
    qrData.sign = res.sign;
    qrData.app = res.app;
    qrData.qrcode_url = res.qrcode_url;
    qrMsg.value = '请使用 115 客户端扫码';
    startQrPoll();
  } else {
    qrMsg.value = (res && res.message) || '获取二维码失败';
  }
}
function startQrPoll() {
  stopQrPoll();
  qrPolling.value = true;
  const poll = async () => {
    if (!qrDialog.value || !qrData.uid) {
      stopQrPoll();
      return
    }
    const res = await apiGet(
      `/qrcode/status?uid=${encodeURIComponent(qrData.uid)}&time=${encodeURIComponent(qrData.time)}`
      + `&sign=${encodeURIComponent(qrData.sign)}&app=${encodeURIComponent(qrData.app)}`,
    );
    if (!res) {
      qrTimer = setTimeout(poll, 3000);
      return
    }
    qrMsg.value = res.msg || '';
    if (res.login_ok) {
      stopQrPoll();
      snack('115 扫码登录成功');
      qrDialog.value = false;
      await loadConfig();
      return
    }
    if (res.status < 0) {
      // 过期 / 取消，停止轮询，用户可点「刷新二维码」
      stopQrPoll();
      return
    }
    qrTimer = setTimeout(poll, 2000);
  };
  qrTimer = setTimeout(poll, 1500);
}
function stopQrPoll() {
  qrPolling.value = false;
  if (qrTimer) {
    clearTimeout(qrTimer);
    qrTimer = null;
  }
}
function closeQrcode() {
  stopQrPoll();
  qrDialog.value = false;
}
function onQrDialogToggle(v) {
  if (!v) stopQrPoll();
}

/* --------------------------- 手动转存 / 手动搜索 --------------------------- */
async function doTransfer() {
  const url = (transferUrl.value || '').trim();
  if (!url) { snack('请输入 115 分享链接', 'warning'); return }
  transferLoading.value = true;
  transferResult.value = null;
  const target = (transferTarget.value || '').trim();
  const res = await apiGet(`/transfer?share_url=${encodeURIComponent(url)}&target=${encodeURIComponent(target)}`);
  transferLoading.value = false;
  if (res) {
    transferResult.value = res;
    snack(res.message || (res.success ? '转存成功' : '转存失败'), res.success ? 'success' : 'error');
  } else {
    transferResult.value = { success: false, message: '转存请求失败' };
  }
}
/* ---------------- 登录状态卡（观影/聚影，PanSou 风格） ---------------- */
const siteStatus = ref(null);
const juyingStatus = ref(null);
const authStatusLoading = ref(false);

async function loadAuthStatus() {
  authStatusLoading.value = true;
  const res = await apiGet('/auth_status').catch(() => null);
  authStatusLoading.value = false;
  if (res && res.site) siteStatus.value = res.site;
  if (res && res.juying) juyingStatus.value = res.juying;
}

function fmtLoginTime(ts) {
  if (!ts) return '尚未登录'
  try {
    return new Date(ts * 1000).toLocaleString('zh-CN', { hour12: false })
  } catch {
    return '—'
  }
}

function statusLines(s) {
  if (!s || !s.mode) return [{ k: '状态', v: '未配置' }]
  const lines = [{ k: '方式', v: s.mode }];
  if (s.logged_in === true) lines.push({ k: '状态', v: '已登录', ok: true });
  else if (s.logged_in === false) lines.push({ k: '状态', v: '未登录（保存配置或点测试连通后登录）', bad: true });
  if (s.username) lines.push({ k: '用户名', v: s.username });
  lines.push({ k: '登录时间', v: fmtLoginTime(s.last_login_at) });
  lines.push({ k: '有效期', v: s.expires_days ? `约 ${s.expires_days} 天（掉线自动重登）` : '长期有效（掉线自动重登）' });
  return lines
}

function statusCardColor(s) {
  if (!s || !s.mode) return 'grey'
  if (s.logged_in === true) return 'success'
  if (s.logged_in === false) return 'error'
  return 'primary'
}

async function checkSite() {
  const user = (config.site_username || '').trim();
  const pwd = (config.site_password || '').trim();
  const auth = (config.site_app_auth || '').trim();
  if (!(user && pwd) && !auth) {
    snack('请先填观影用户名和密码（或可选的 app_auth）', 'warning');
    return
  }
  siteChecking.value = true;
  // 直接传当前输入的 账号密码/app_auth + 域名 测试，不保存、不涉及 115；
  // 凭据走 POST 请求体，不进 URL（与 check_juying 一致）
  const res = await apiPost('/check_site', {
    username: user,
    password: pwd,
    app_auth: auth,
    site_domain: (config.site_domain || '').trim(),
  });
  siteChecking.value = false;
  snack((res && res.message) || '检查失败', (res && res.success) ? 'success' : 'error');
  if (res && res.success) loadAuthStatus();
}
async function check115Offline() {
  if (!(config.p115_cookie || '').trim()) {
    snack('请先扫码登录并保存 115 Cookie', 'warning');
    return
  }
  offlineChecking.value = true;
  const res = await apiGet('/check_115_offline');
  offlineChecking.value = false;
  const suffix = res?.success ? `；任务数 ${res.task_count || 0}` : '';
  snack((res?.message || '检查失败') + suffix, res?.success ? 'success' : 'error');
}
async function checkJuying() {
  const aid = (config.juying_app_id || '').trim();
  const akey = (config.juying_api_key || '').trim();
  const pkey = (config.juying_personal_key || '').trim();
  const user = (config.juying_username || '').trim();
  const pwd = (config.juying_password || '').trim();
  if (!(pkey || (aid && akey) || (user && pwd))) {
    snack('请先填个人 API Key、AppID+API Key 或 聚影用户名+密码（任选其一）', 'warning');
    return
  }
  juyingChecking.value = true;
  snack('正在检测聚影连接（站点响应慢时最长约 40 秒）…', 'info');
  const res = await apiPost('/check_juying', {
    app_id: aid,
    api_key: akey,
    personal_key: pkey,
    username: user,
    password: pwd,
    domain: (config.juying_domain || '').trim(),
  });
  juyingChecking.value = false;
  snack((res && res.message) || '检查失败', (res && res.success) ? 'success' : 'error');
  if (res && res.success) loadAuthStatus();
}
async function checkinNow() {
  if (!(config.juying_checkin_enabled || config.juying_luck_enabled)) {
    snack('请先启用普通/幸运签到开关', 'warning');
    return
  }
  checkinLoading.value = true;
  const res = await apiPost('/checkin_juying', {});
  checkinLoading.value = false;
  snack((res && res.message) || '签到请求失败', (res && res.success) ? 'success' : 'error');
}
async function checkPanSou() {
  const url = (config.pansou_url || '').trim();
  if (!url) { snack('请先填写 PanSou 地址', 'warning'); return }
  pansouChecking.value = true;
  const query = `/check_pansou?base_url=${encodeURIComponent(url)}`;
  const res = await apiGet(query);
  pansouChecking.value = false;
  snack((res && res.message) || '检查失败', (res && res.success) ? 'success' : 'error');
}

/* --------------------------- 115 目录查询 / 浏览 --------------------------- */
function onTransferTargetChange() {
  clearTimeout(dirInfoTimer);
  dirInfoTimer = setTimeout(async () => {
    const c = (transferTarget.value || '').trim();
    dirInfoName.value = '';
    if (!/^\d+$/.test(c)) return
    const res = await apiGet(`/dir_info?cid=${encodeURIComponent(c)}`);
    if (res && res.success) dirInfoName.value = res.name;
  }, 500);
}
function onTargetChange() {
  clearTimeout(targetTimer);
  targetTimer = setTimeout(async () => {
    const c = String(config.p115_target || '').trim();
    if (!/^\d+$/.test(c)) { targetPathName.value = ''; return }
    const res = await apiGet(`/dir_info?cid=${encodeURIComponent(c)}`);
    targetPathName.value = res && res.success ? res.name : '';
  }, 500);
}
async function openDirBrowser(mode = 'transfer') {
  dirBrowserMode.value = mode;
  dirBrowserPath.value = [{ cid: '0', name: '根目录' }];
  dirBrowserOpen.value = true;
  await loadDirs('0');
}
async function loadDirs(cid) {
  dirBrowserCid.value = cid;
  dirBrowserLoading.value = true;
  dirBrowserDirs.value = [];
  const res = await apiGet(`/dirs?cid=${encodeURIComponent(cid)}`);
  dirBrowserLoading.value = false;
  if (res && res.success) dirBrowserDirs.value = res.dirs || [];
  else snack((res && res.message) || '获取目录失败', 'error');
}
async function navigateInto(cid, name) {
  dirBrowserPath.value.push({ cid, name });
  await loadDirs(cid);
}
async function navigateUp() {
  if (dirBrowserPath.value.length > 1) dirBrowserPath.value.pop();
  const cur = dirBrowserPath.value[dirBrowserPath.value.length - 1];
  await loadDirs(cur.cid);
}
async function navigateRoot() {
  dirBrowserPath.value = [{ cid: '0', name: '根目录' }];
  await loadDirs('0');
}
function selectDir(cid, path) {
  if (dirBrowserMode.value === 'transfer') {
    transferTarget.value = cid;
    dirInfoName.value = path;
  } else {
    config.p115_target = cid;
    targetPathName.value = path;
  }
  dirBrowserOpen.value = false;
}
function selectCurrent() {
  const cur = dirBrowserPath.value[dirBrowserPath.value.length - 1];
  selectDir(cur.cid, dirBrowserPathStr.value);
}

/* --------------------------- 保存 --------------------------- */
async function saveAll(showMessage = true) {
  saving.value = true;
  config.tg_search_enabled = config.tg_search_enabled === true;
  config.magnet_failover_enabled = config.magnet_failover_enabled === true;
  config.magnet_max_attempts = clampInteger(config.magnet_max_attempts, 1, 10, DEFAULTS.magnet_max_attempts);
  config.magnet_download_wait_minutes = clampInteger(config.magnet_download_wait_minutes, 1, 180, DEFAULTS.magnet_download_wait_minutes);
  config.magnet_queue_timeout_hours = clampInteger(config.magnet_queue_timeout_hours, 1, 48, DEFAULTS.magnet_queue_timeout_hours);
  config.magnet_cancel_failover = config.magnet_cancel_failover === true;
  config.magnet_rotation_unknown_timeout_minutes = clampInteger(config.magnet_rotation_unknown_timeout_minutes, 1, 1440, DEFAULTS.magnet_rotation_unknown_timeout_minutes);
  config.magnet_fallback_enabled = config.magnet_fallback_enabled === true;
  config.tg_channels = channels.value.map(({ name, id, enabled }) => ({ name, id, enabled }));
  const res = await apiPost('/config/save', { ...config });
  saving.value = false;
  if (res.success) {
    if (showMessage) snack(res.message || '配置已保存并生效');
    emit('save', { ...config });
    return true
  } else {
    snack(res.message || '保存失败', 'error');
    return false
  }
}

/* 保存全部配置并关闭设置界面 */
async function saveAndClose() {
  const ok = await saveAll(false);
  if (ok) emit('close');
}

/* --------------------------- 频道增删导入 --------------------------- */
let _uid = 1000;
function addChannel() {
  const id = (newId.value || '').trim();
  if (!id) {
    snack('请填写频道 ID / 链接', 'warning');
    return
  }
  // 查重：频道 ID 已存在则拒绝
  const normalized = id.replace(/^@/, '').toLowerCase().trim();
  for (const ch of channels.value) {
    const existing = (ch.id || '').replace(/^@/, '').toLowerCase().trim();
    if (existing === normalized) {
      snack('该频道已存在，不可重复添加', 'warning');
      return
    }
  }
  channels.value.push({ uid: ++_uid, name: (newName.value || '').trim() || id, id, enabled: true });
  newName.value = '';
  newId.value = '';
  snack('频道已添加，正在保存…');
  saveAll();
}
function openDelete(i) {
  pendingDelete.value = i;
  deleteDialog.value = true;
}
function toggleChannelSelect(i) {
  const idx = selectedChannels.value.indexOf(i);
  if (idx >= 0) {
    selectedChannels.value.splice(idx, 1);
  } else {
    selectedChannels.value.push(i);
  }
}
function toggleSelectAll() {
  if (selectedChannels.value.length === channels.value.length) {
    selectedChannels.value = [];
  } else {
    selectedChannels.value = channels.value.map((_, i) => i);
  }
}
function openBatchDelete() {
  if (!selectedChannels.value.length) {
    snack('请先选择要删除的频道', 'warning');
    return
  }
  batchDeleteDialog.value = true;
}
function confirmBatchDelete() {
  // 从大到小排序删除，避免索引偏移
  const sorted = [...selectedChannels.value].sort((a, b) => b - a);
  for (const i of sorted) {
    channels.value.splice(i, 1);
  }
  selectedChannels.value = [];
  channelSelectMode.value = false;
  batchDeleteDialog.value = false;
  snack(`已删除 ${sorted.length} 个频道，正在保存...`);
  saveAll();
}
function enterSelectMode() {
  channelSelectMode.value = true;
  selectedChannels.value = [];
}
function exitSelectMode() {
  channelSelectMode.value = false;
  selectedChannels.value = [];
}

function confirmDelete() {
  const i = pendingDelete.value;
  if (i !== null) {
    const removed = channels.value.splice(i, 1)[0];
    snack(`已删除「${removed?.name || '频道'}」`, 'info');
  }
  deleteDialog.value = false;
  pendingDelete.value = null;
  saveAll();
}
function openImport() {
  importJson.value = '';
  importDialog.value = true;
}
function openExport() {
  // 导出格式与 confirmImport 的解析完全兼容：[{ name, id, enabled }]
  const data = channels.value.map(ch => ({
    name: String(ch.name || ch.id || '').trim(),
    id: String(ch.id || '').trim(),
    enabled: ch.enabled !== false,
  }));
  exportJson.value = JSON.stringify(data, null, 2);
  exportDialog.value = true;
}
async function copyExport() {
  const text = exportJson.value || '';
  if (!text) return
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    snack(`已复制 ${channels.length} 个频道到剪贴板`, 'success');
  } catch (e) {
    snack('复制失败，请手动选择文本复制', 'warning');
  }
}
function downloadExport() {
  const text = exportJson.value || '';
  if (!text) return
  try {
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tg115_channels.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (e) {
    snack('下载失败，请使用复制功能', 'warning');
  }
}
function confirmImport() {
  let data;
  try {
    data = JSON.parse(importJson.value || '[]');
  } catch (e) {
    snack('JSON 解析失败：' + e.message, 'error');
    return
  }
  if (!Array.isArray(data)) {
    snack('内容需为 JSON 数组', 'error');
    return
  }
  const parsed = [];
  for (const d of data) {
    if (typeof d === 'string') {
      if (d.trim()) parsed.push({ uid: ++_uid, name: d.trim(), id: d.trim(), enabled: true });
      continue
    }
    if (d && typeof d === 'object') {
      const id = String(d.id || d.link || d.channel || '').trim();
      if (!id) continue
      parsed.push({ uid: ++_uid, name: String(d.name || id).trim(), id, enabled: d.enabled !== false });
    }
  }
  if (!parsed.length) {
    snack('未解析到有效频道', 'warning');
    return
  }
  // 查重：只导入不重复的
  const existingIds = new Set(channels.value.map(ch => (ch.id || '').replace(/^@/, '').toLowerCase().trim()));
  const unique = parsed.filter(p => {
    const norm = (p.id || '').replace(/^@/, '').toLowerCase().trim();
    if (existingIds.has(norm)) return false
    existingIds.add(norm);
    return true
  });
  const skipped = parsed.length - unique.length;
  channels.value.push(...unique);
  importDialog.value = false;
  snack(`已导入 ${unique.length} 个频道` + (skipped ? `（跳过 ${skipped} 个重复）` : '') + '，正在保存…');
  saveAll();
}

return (_ctx, _cache) => {
  const _component_v_icon = _resolveComponent("v-icon");
  const _component_v_switch = _resolveComponent("v-switch");
  const _component_v_spacer = _resolveComponent("v-spacer");
  const _component_v_chip = _resolveComponent("v-chip");
  const _component_v_btn = _resolveComponent("v-btn");
  const _component_v_tooltip = _resolveComponent("v-tooltip");
  const _component_v_card_title = _resolveComponent("v-card-title");
  const _component_v_divider = _resolveComponent("v-divider");
  const _component_v_text_field = _resolveComponent("v-text-field");
  const _component_v_col = _resolveComponent("v-col");
  const _component_v_row = _resolveComponent("v-row");
  const _component_v_card_text = _resolveComponent("v-card-text");
  const _component_v_card = _resolveComponent("v-card");
  const _component_v_tab = _resolveComponent("v-tab");
  const _component_v_tabs = _resolveComponent("v-tabs");
  const _component_v_alert = _resolveComponent("v-alert");
  const _component_v_window_item = _resolveComponent("v-window-item");
  const _component_v_checkbox = _resolveComponent("v-checkbox");
  const _component_v_select = _resolveComponent("v-select");
  const _component_v_window = _resolveComponent("v-window");
  const _component_v_textarea = _resolveComponent("v-textarea");
  const _component_v_card_actions = _resolveComponent("v-card-actions");
  const _component_v_dialog = _resolveComponent("v-dialog");
  const _component_v_progress_circular = _resolveComponent("v-progress-circular");
  const _component_v_list_item_title = _resolveComponent("v-list-item-title");
  const _component_v_list_item = _resolveComponent("v-list-item");
  const _component_v_list = _resolveComponent("v-list");
  const _component_v_snackbar = _resolveComponent("v-snackbar");

  return (_openBlock(), _createElementBlock("div", _hoisted_1, [
    _createVNode(_component_v_card, {
      variant: "outlined",
      rounded: "lg",
      class: "tg115-card mb-4"
    }, {
      default: _withCtx(() => [
        _createVNode(_component_v_card_title, { class: "d-flex align-center px-4 py-3" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_icon, {
              icon: "mdi-cloud-outline",
              color: "primary",
              class: "mr-2"
            }),
            _cache[86] || (_cache[86] = _createElementVNode("span", { class: "text-subtitle-1 font-weight-bold" }, "115 网盘登录", -1)),
            _createVNode(_component_v_switch, {
              modelValue: config.enabled,
              "onUpdate:modelValue": _cache[0] || (_cache[0] = $event => ((config.enabled) = $event)),
              color: "success",
              "hide-details": "",
              density: "compact",
              inset: "",
              class: "ml-2"
            }, null, 8, ["modelValue"]),
            _createVNode(_component_v_spacer),
            _createVNode(_component_v_chip, {
              color: loginStatusColor.value,
              variant: "tonal",
              size: "small",
              class: "font-weight-medium",
              "prepend-icon": loginStatusIcon.value
            }, {
              default: _withCtx(() => [
                _createTextVNode(_toDisplayString(loginStatusText.value), 1)
              ]),
              _: 1
            }, 8, ["color", "prepend-icon"]),
            (loginOk.value)
              ? (_openBlock(), _createBlock(_component_v_btn, {
                  key: 0,
                  size: "small",
                  variant: "text",
                  loading: verifyLoading.value,
                  onClick: verifyCookie,
                  class: "ml-1"
                }, {
                  default: _withCtx(() => [...(_cache[84] || (_cache[84] = [
                    _createTextVNode("验证", -1)
                  ]))]),
                  _: 1
                }, 8, ["loading"]))
              : _createCommentVNode("", true),
            _createVNode(_component_v_btn, {
              icon: "",
              variant: "text",
              size: "small",
              color: "error",
              onClick: _cache[1] || (_cache[1] = $event => (emit('close'))),
              class: "ml-1"
            }, {
              default: _withCtx(() => [
                _createVNode(_component_v_icon, { icon: "mdi-close" }),
                _createVNode(_component_v_tooltip, {
                  activator: "parent",
                  location: "top"
                }, {
                  default: _withCtx(() => [...(_cache[85] || (_cache[85] = [
                    _createTextVNode("关闭", -1)
                  ]))]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        }),
        _createVNode(_component_v_divider),
        _createVNode(_component_v_card_text, { class: "px-4 py-4" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_row, { align: "center" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_col, {
                  cols: "12",
                  md: "8"
                }, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_text_field, {
                      modelValue: config.p115_cookie,
                      "onUpdate:modelValue": _cache[2] || (_cache[2] = $event => ((config.p115_cookie) = $event)),
                      type: "text",
                      label: "115 Cookie",
                      variant: "outlined",
                      density: "compact",
                      "hide-details": "",
                      "append-inner-icon": config.p115_cookie ? 'mdi-close-circle' : undefined,
                      "onClick:appendInner": clearCookie
                    }, null, 8, ["modelValue", "append-inner-icon"])
                  ]),
                  _: 1
                }),
                _createVNode(_component_v_col, {
                  cols: "12",
                  md: "4",
                  class: "d-flex align-center flex-wrap ga-2"
                }, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_btn, {
                      size: "small",
                      variant: "outlined",
                      "prepend-icon": "mdi-qrcode-scan",
                      onClick: openQrcode
                    }, {
                      default: _withCtx(() => [...(_cache[87] || (_cache[87] = [
                        _createTextVNode("扫码登录", -1)
                      ]))]),
                      _: 1
                    })
                  ]),
                  _: 1
                }),
                _createVNode(_component_v_col, {
                  cols: "12",
                  md: "6"
                }, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_text_field, {
                      modelValue: config.p115_target,
                      "onUpdate:modelValue": [
                        _cache[3] || (_cache[3] = $event => ((config.p115_target) = $event)),
                        onTargetChange
                      ],
                      label: "115 转存目录",
                      variant: "outlined",
                      density: "comfortable",
                      hint: targetPathName.value ? `📁 ${targetPathName.value}` : '如 /电影；目录不存在会自动创建；也可填数字 cid',
                      "persistent-hint": ""
                    }, null, 8, ["modelValue", "hint"])
                  ]),
                  _: 1
                }),
                _createVNode(_component_v_col, {
                  cols: "12",
                  md: "6",
                  class: "d-flex align-center"
                }, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_btn, {
                      variant: "outlined",
                      "prepend-icon": "mdi-folder-open",
                      onClick: _cache[4] || (_cache[4] = $event => (openDirBrowser('target')))
                    }, {
                      default: _withCtx(() => [...(_cache[88] || (_cache[88] = [
                        _createTextVNode("选择目录", -1)
                      ]))]),
                      _: 1
                    })
                  ]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        })
      ]),
      _: 1
    }),
    _createVNode(_component_v_card, {
      variant: "outlined",
      rounded: "lg",
      class: "tg115-card"
    }, {
      default: _withCtx(() => [
        _createVNode(_component_v_tabs, {
          modelValue: activeTab.value,
          "onUpdate:modelValue": _cache[5] || (_cache[5] = $event => ((activeTab).value = $event)),
          color: "primary",
          density: "comfortable",
          class: "px-2"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_tab, {
              value: "transfer",
              "prepend-icon": "mdi-cloud-download-outline"
            }, {
              default: _withCtx(() => [...(_cache[89] || (_cache[89] = [
                _createTextVNode("手动转存", -1)
              ]))]),
              _: 1
            }),
            _createVNode(_component_v_tab, {
              value: "channel",
              "prepend-icon": "mdi-bullhorn-outline"
            }, {
              default: _withCtx(() => [...(_cache[90] || (_cache[90] = [
                _createTextVNode("TG 频道模块", -1)
              ]))]),
              _: 1
            }),
            _createVNode(_component_v_tab, {
              value: "site",
              "prepend-icon": "mdi-movie-search-outline"
            }, {
              default: _withCtx(() => [...(_cache[91] || (_cache[91] = [
                _createTextVNode("观影", -1)
              ]))]),
              _: 1
            }),
            _createVNode(_component_v_tab, {
              value: "pansou",
              "prepend-icon": "mdi-database-search-outline"
            }, {
              default: _withCtx(() => [...(_cache[92] || (_cache[92] = [
                _createTextVNode("PanSou", -1)
              ]))]),
              _: 1
            }),
            _createVNode(_component_v_tab, {
              value: "juying",
              "prepend-icon": "mdi-api"
            }, {
              default: _withCtx(() => [...(_cache[93] || (_cache[93] = [
                _createTextVNode("聚影", -1)
              ]))]),
              _: 1
            }),
            _createVNode(_component_v_tab, {
              value: "settings",
              "prepend-icon": "mdi-cog-outline"
            }, {
              default: _withCtx(() => [...(_cache[94] || (_cache[94] = [
                _createTextVNode("插件设置", -1)
              ]))]),
              _: 1
            })
          ]),
          _: 1
        }, 8, ["modelValue"]),
        _createVNode(_component_v_divider),
        _createVNode(_component_v_window, {
          modelValue: activeTab.value,
          "onUpdate:modelValue": _cache[67] || (_cache[67] = $event => ((activeTab).value = $event))
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_window_item, {
              value: "transfer",
              class: "pa-4"
            }, {
              default: _withCtx(() => [
                _cache[97] || (_cache[97] = _createElementVNode("div", { class: "section-label mb-2" }, "手动转存 115 资源", -1)),
                _createVNode(_component_v_text_field, {
                  modelValue: transferUrl.value,
                  "onUpdate:modelValue": _cache[6] || (_cache[6] = $event => ((transferUrl).value = $event)),
                  label: "115 分享链接",
                  placeholder: "https://115.com/s/xxxxxxxx?password=yyyy",
                  variant: "outlined",
                  density: "comfortable",
                  "hide-details": "",
                  class: "mb-3"
                }, null, 8, ["modelValue"]),
                _createVNode(_component_v_text_field, {
                  modelValue: transferTarget.value,
                  "onUpdate:modelValue": [
                    _cache[7] || (_cache[7] = $event => ((transferTarget).value = $event)),
                    onTransferTargetChange
                  ],
                  label: transferLabel.value,
                  placeholder: "如 /电影  或  cid 数字",
                  variant: "outlined",
                  density: "comfortable",
                  "hide-details": "",
                  class: "mb-2"
                }, null, 8, ["modelValue", "label"]),
                (dirInfoName.value)
                  ? (_openBlock(), _createElementBlock("div", _hoisted_2, "📁 当前 cid 目录：" + _toDisplayString(dirInfoName.value), 1))
                  : _createCommentVNode("", true),
                _createElementVNode("div", _hoisted_3, [
                  _createVNode(_component_v_btn, {
                    color: "primary",
                    variant: "flat",
                    loading: transferLoading.value,
                    "prepend-icon": "mdi-cloud-download",
                    onClick: doTransfer
                  }, {
                    default: _withCtx(() => [...(_cache[95] || (_cache[95] = [
                      _createTextVNode("转存", -1)
                    ]))]),
                    _: 1
                  }, 8, ["loading"]),
                  _createVNode(_component_v_btn, {
                    variant: "outlined",
                    "prepend-icon": "mdi-folder-open",
                    onClick: _cache[8] || (_cache[8] = $event => (openDirBrowser('transfer')))
                  }, {
                    default: _withCtx(() => [...(_cache[96] || (_cache[96] = [
                      _createTextVNode("选择目录", -1)
                    ]))]),
                    _: 1
                  })
                ]),
                (transferResult.value)
                  ? (_openBlock(), _createBlock(_component_v_alert, {
                      key: 1,
                      type: transferResult.value.success ? 'success' : 'error',
                      variant: "tonal",
                      class: "mt-3",
                      text: transferResult.value.message
                    }, null, 8, ["type", "text"]))
                  : _createCommentVNode("", true)
              ]),
              _: 1
            }),
            _createVNode(_component_v_window_item, {
              value: "channel",
              class: "pa-4"
            }, {
              default: _withCtx(() => [
                _createElementVNode("div", _hoisted_4, [
                  _cache[98] || (_cache[98] = _createElementVNode("div", null, [
                    _createElementVNode("div", { class: "section-label" }, "启用 TG 频道搜索"),
                    _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "同时控制自动订阅和手动搜索，PanSou 不受影响")
                  ], -1)),
                  _createVNode(_component_v_spacer),
                  _createVNode(_component_v_switch, {
                    modelValue: config.tg_search_enabled,
                    "onUpdate:modelValue": _cache[9] || (_cache[9] = $event => ((config.tg_search_enabled) = $event)),
                    color: "primary",
                    "hide-details": "",
                    density: "compact"
                  }, null, 8, ["modelValue"])
                ]),
                _createVNode(_component_v_divider, { class: "mb-4" }),
                _cache[107] || (_cache[107] = _createElementVNode("div", { class: "section-label mb-2" }, "添加频道", -1)),
                _createVNode(_component_v_card, {
                  variant: "tonal",
                  color: "primary",
                  rounded: "lg",
                  class: "mb-4 add-card"
                }, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_card_text, null, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_row, { align: "center" }, {
                          default: _withCtx(() => [
                            _createVNode(_component_v_col, {
                              cols: "12",
                              md: "4"
                            }, {
                              default: _withCtx(() => [
                                _createVNode(_component_v_text_field, {
                                  modelValue: newName.value,
                                  "onUpdate:modelValue": _cache[10] || (_cache[10] = $event => ((newName).value = $event)),
                                  label: "频道名称",
                                  variant: "outlined",
                                  density: "comfortable",
                                  "hide-details": ""
                                }, null, 8, ["modelValue"])
                              ]),
                              _: 1
                            }),
                            _createVNode(_component_v_col, {
                              cols: "12",
                              md: "5"
                            }, {
                              default: _withCtx(() => [
                                _createVNode(_component_v_text_field, {
                                  modelValue: newId.value,
                                  "onUpdate:modelValue": _cache[11] || (_cache[11] = $event => ((newId).value = $event)),
                                  label: "频道 ID / 链接",
                                  variant: "outlined",
                                  density: "comfortable",
                                  hint: "@用户名 / 邀请链接 / 数字 ID",
                                  "persistent-hint": ""
                                }, null, 8, ["modelValue"])
                              ]),
                              _: 1
                            }),
                            _createVNode(_component_v_col, {
                              cols: "12",
                              md: "3",
                              class: "d-flex justify-md-end"
                            }, {
                              default: _withCtx(() => [
                                _createVNode(_component_v_btn, {
                                  color: "primary",
                                  variant: "flat",
                                  "prepend-icon": "mdi-plus",
                                  onClick: addChannel
                                }, {
                                  default: _withCtx(() => [...(_cache[99] || (_cache[99] = [
                                    _createTextVNode("保存 / 添加", -1)
                                  ]))]),
                                  _: 1
                                })
                              ]),
                              _: 1
                            })
                          ]),
                          _: 1
                        })
                      ]),
                      _: 1
                    })
                  ]),
                  _: 1
                }),
                _createElementVNode("div", _hoisted_5, [
                  _cache[104] || (_cache[104] = _createElementVNode("span", { class: "section-label" }, "已添加频道", -1)),
                  _createVNode(_component_v_chip, {
                    size: "small",
                    variant: "tonal"
                  }, {
                    default: _withCtx(() => [
                      _createTextVNode(_toDisplayString(channels.value.length), 1)
                    ]),
                    _: 1
                  }),
                  _createVNode(_component_v_spacer),
                  (channelSelectMode.value)
                    ? (_openBlock(), _createElementBlock(_Fragment, { key: 0 }, [
                        _createVNode(_component_v_btn, {
                          size: "small",
                          variant: "text",
                          "prepend-icon": "mdi-select-all",
                          onClick: toggleSelectAll
                        }, {
                          default: _withCtx(() => [
                            _createTextVNode(_toDisplayString(selectedChannels.value.length === channels.value.length ? '取消全选' : '全选'), 1)
                          ]),
                          _: 1
                        }),
                        _createVNode(_component_v_btn, {
                          size: "small",
                          color: "error",
                          variant: "tonal",
                          "prepend-icon": "mdi-delete-sweep",
                          onClick: openBatchDelete
                        }, {
                          default: _withCtx(() => [
                            _createTextVNode(" 删除选中 (" + _toDisplayString(selectedChannels.value.length) + ") ", 1)
                          ]),
                          _: 1
                        }),
                        _createVNode(_component_v_btn, {
                          size: "small",
                          variant: "text",
                          onClick: exitSelectMode
                        }, {
                          default: _withCtx(() => [...(_cache[100] || (_cache[100] = [
                            _createTextVNode("退出选择", -1)
                          ]))]),
                          _: 1
                        })
                      ], 64))
                    : (_openBlock(), _createElementBlock(_Fragment, { key: 1 }, [
                        _createVNode(_component_v_btn, {
                          size: "small",
                          variant: "text",
                          "prepend-icon": "mdi-checkbox-multiple-marked-outline",
                          onClick: enterSelectMode
                        }, {
                          default: _withCtx(() => [...(_cache[101] || (_cache[101] = [
                            _createTextVNode("批量删除", -1)
                          ]))]),
                          _: 1
                        }),
                        _createVNode(_component_v_btn, {
                          size: "small",
                          variant: "text",
                          "prepend-icon": "mdi-export",
                          onClick: openExport,
                          disabled: !channels.value.length
                        }, {
                          default: _withCtx(() => [...(_cache[102] || (_cache[102] = [
                            _createTextVNode("导出频道", -1)
                          ]))]),
                          _: 1
                        }, 8, ["disabled"]),
                        _createVNode(_component_v_btn, {
                          color: "secondary",
                          variant: "tonal",
                          "prepend-icon": "mdi-import",
                          onClick: openImport
                        }, {
                          default: _withCtx(() => [...(_cache[103] || (_cache[103] = [
                            _createTextVNode("批量导入", -1)
                          ]))]),
                          _: 1
                        })
                      ], 64))
                ]),
                (channels.value.length)
                  ? (_openBlock(), _createElementBlock("div", _hoisted_6, [
                      (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(channels.value, (ch, i) => {
                        return (_openBlock(), _createBlock(_component_v_card, {
                          key: ch.uid || i,
                          variant: "outlined",
                          rounded: "lg",
                          class: _normalizeClass(["channel-item", { 'channel-selected': selectedChannels.value.includes(i) }])
                        }, {
                          default: _withCtx(() => [
                            _createElementVNode("div", _hoisted_7, [
                              (channelSelectMode.value)
                                ? (_openBlock(), _createBlock(_component_v_checkbox, {
                                    key: 0,
                                    "model-value": selectedChannels.value.includes(i),
                                    "onUpdate:modelValue": $event => (toggleChannelSelect(i)),
                                    "hide-details": "",
                                    density: "compact",
                                    class: "mr-2"
                                  }, null, 8, ["model-value", "onUpdate:modelValue"]))
                                : _createCommentVNode("", true),
                              _createVNode(_component_v_icon, {
                                icon: "mdi-bullhorn-variant-outline",
                                color: "primary",
                                class: "mr-3"
                              }),
                              _createElementVNode("div", _hoisted_8, [
                                _createElementVNode("div", _hoisted_9, _toDisplayString(ch.name), 1),
                                _createElementVNode("div", _hoisted_10, _toDisplayString(ch.id), 1)
                              ]),
                              (!channelSelectMode.value)
                                ? (_openBlock(), _createBlock(_component_v_btn, {
                                    key: 1,
                                    icon: "",
                                    variant: "text",
                                    color: "error",
                                    size: "small",
                                    onClick: $event => (openDelete(i))
                                  }, {
                                    default: _withCtx(() => [
                                      _createVNode(_component_v_icon, { icon: "mdi-trash-can-outline" }),
                                      _createVNode(_component_v_tooltip, {
                                        activator: "parent",
                                        location: "top"
                                      }, {
                                        default: _withCtx(() => [...(_cache[105] || (_cache[105] = [
                                          _createTextVNode("删除", -1)
                                        ]))]),
                                        _: 1
                                      })
                                    ]),
                                    _: 1
                                  }, 8, ["onClick"]))
                                : _createCommentVNode("", true)
                            ])
                          ]),
                          _: 2
                        }, 1032, ["class"]))
                      }), 128))
                    ]))
                  : (_openBlock(), _createElementBlock("div", _hoisted_11, [
                      _createVNode(_component_v_icon, {
                        icon: "mdi-account-group-off-outline",
                        size: "48",
                        class: "mb-2"
                      }),
                      _cache[106] || (_cache[106] = _createElementVNode("div", { class: "text-body-2" }, "暂未添加任何 TG 频道", -1))
                    ]))
              ]),
              _: 1
            }),
            _createVNode(_component_v_window_item, {
              value: "settings",
              class: "pa-4"
            }, {
              default: _withCtx(() => [
                _createVNode(_component_v_divider, { class: "mb-4" }),
                _cache[125] || (_cache[125] = _createElementVNode("div", { class: "config-section-title" }, "插件基础设置", -1)),
                _createVNode(_component_v_row, { class: "config-grid" }, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6",
                      class: "config-switch-row"
                    }, {
                      default: _withCtx(() => [
                        _cache[108] || (_cache[108] = _createElementVNode("div", { class: "config-field-copy" }, [
                          _createElementVNode("div", { class: "text-subtitle-2" }, "插件直接标记完成"),
                          _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "开启=转存后插件直接标记订阅完成（不用MP整理115）；关闭=只阻断搜索，让MP整理115资源后自己完成")
                        ], -1)),
                        _createVNode(_component_v_spacer),
                        _createVNode(_component_v_switch, {
                          modelValue: config.auto_finish,
                          "onUpdate:modelValue": _cache[12] || (_cache[12] = $event => ((config.auto_finish) = $event)),
                          disabled: config.wait_for_mp_organize,
                          color: "warning",
                          "hide-details": "",
                          density: "compact"
                        }, null, 8, ["modelValue", "disabled"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6",
                      class: "d-flex align-center"
                    }, {
                      default: _withCtx(() => [
                        _cache[109] || (_cache[109] = _createElementVNode("div", { class: "mr-2" }, [
                          _createElementVNode("div", { class: "text-subtitle-2" }, "MP 过滤规则组二次匹配"),
                          _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "复用 MoviePilot 订阅过滤规则组")
                        ], -1)),
                        _createVNode(_component_v_spacer),
                        _createVNode(_component_v_switch, {
                          modelValue: config.use_rule_groups,
                          "onUpdate:modelValue": _cache[13] || (_cache[13] = $event => ((config.use_rule_groups) = $event)),
                          color: "primary",
                          "hide-details": "",
                          density: "compact"
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, { cols: "12" }, {
                      default: _withCtx(() => [...(_cache[110] || (_cache[110] = [
                        _createElementVNode("div", { class: "config-section-title" }, "115 基础配置", -1)
                      ]))]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "6",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.direct_timeout_hours,
                          "onUpdate:modelValue": _cache[14] || (_cache[14] = $event => ((config.direct_timeout_hours) = $event)),
                          label: "115 直连超时（小时）",
                          type: "number",
                          min: "1",
                          max: "72",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "6",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.offline_poll_seconds,
                          "onUpdate:modelValue": _cache[15] || (_cache[15] = $event => ((config.offline_poll_seconds) = $event)),
                          label: "任务状态轮询（秒）",
                          type: "number",
                          min: "15",
                          max: "3600",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "6",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.offline_max_retries,
                          "onUpdate:modelValue": _cache[16] || (_cache[16] = $event => ((config.offline_max_retries) = $event)),
                          label: "115 请求最大重试",
                          type: "number",
                          min: "0",
                          max: "6",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, { cols: "12" }, {
                      default: _withCtx(() => [...(_cache[111] || (_cache[111] = [
                        _createElementVNode("div", { class: "config-section-title" }, "115 磁力离线配置", -1)
                      ]))]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      class: "config-switch-row"
                    }, {
                      default: _withCtx(() => [
                        _cache[112] || (_cache[112] = _createElementVNode("div", { class: "config-field-copy" }, [
                          _createElementVNode("div", { class: "text-subtitle-2" }, "完整磁力优先离线到 115"),
                          _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "先用 MP 规则与媒体 ID 确认；仅自动处理中字 1080P/4K 磁力，统一使用插件内置 115")
                        ], -1)),
                        _createVNode(_component_v_switch, {
                          modelValue: config.site_magnet_priority,
                          "onUpdate:modelValue": _cache[17] || (_cache[17] = $event => ((config.site_magnet_priority) = $event)),
                          color: "primary",
                          "hide-details": "",
                          density: "compact"
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_btn, {
                          size: "small",
                          variant: "outlined",
                          "prepend-icon": "mdi-cloud-check-outline",
                          loading: offlineChecking.value,
                          onClick: check115Offline
                        }, {
                          default: _withCtx(() => [...(_cache[113] || (_cache[113] = [
                            _createTextVNode("检查 115 离线", -1)
                          ]))]),
                          _: 1
                        }, 8, ["loading"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      class: "config-switch-row"
                    }, {
                      default: _withCtx(() => [
                        _cache[114] || (_cache[114] = _createElementVNode("div", { class: "config-field-copy" }, [
                          _createElementVNode("div", { class: "text-subtitle-2" }, "等待 MoviePilot 整理完成"),
                          _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "115 下载完成后仍等待 MP 整理历史确认，不提前发送完成通知")
                        ], -1)),
                        _createVNode(_component_v_switch, {
                          modelValue: config.wait_for_mp_organize,
                          "onUpdate:modelValue": _cache[18] || (_cache[18] = $event => ((config.wait_for_mp_organize) = $event)),
                          color: "primary",
                          "hide-details": "",
                          density: "compact"
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      class: "config-switch-row"
                    }, {
                      default: _withCtx(() => [
                        _cache[115] || (_cache[115] = _createElementVNode("span", { class: "text-body-2" }, "允许详情页手动取消 115 直接任务", -1)),
                        _createVNode(_component_v_switch, {
                          modelValue: config.offline_allow_cancel,
                          "onUpdate:modelValue": _cache[19] || (_cache[19] = $event => ((config.offline_allow_cancel) = $event)),
                          color: "warning",
                          "hide-details": "",
                          density: "compact"
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, { cols: "12" }, {
                      default: _withCtx(() => [...(_cache[116] || (_cache[116] = [
                        _createElementVNode("div", { class: "config-section-title" }, "磁力候选轮换配置", -1)
                      ]))]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      class: "config-switch-row"
                    }, {
                      default: _withCtx(() => [
                        _cache[117] || (_cache[117] = _createElementVNode("div", { class: "config-field-copy" }, [
                          _createElementVNode("div", { class: "text-subtitle-2" }, "启用磁力候选轮换"),
                          _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "当前磁力失败、取消或无资源时自动尝试下一条候选")
                        ], -1)),
                        _createVNode(_component_v_switch, {
                          modelValue: config.magnet_failover_enabled,
                          "onUpdate:modelValue": _cache[20] || (_cache[20] = $event => ((config.magnet_failover_enabled) = $event)),
                          color: "primary",
                          "hide-details": "",
                          density: "compact"
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "6",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.magnet_max_attempts,
                          "onUpdate:modelValue": _cache[21] || (_cache[21] = $event => ((config.magnet_max_attempts) = $event)),
                          label: "磁力最大尝试数",
                          type: "number",
                          min: "1",
                          max: "10",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "6",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.magnet_download_wait_minutes,
                          "onUpdate:modelValue": _cache[22] || (_cache[22] = $event => ((config.magnet_download_wait_minutes) = $event)),
                          label: "磁力下载等待时间（分钟）",
                          type: "number",
                          min: "1",
                          max: "180",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "6",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.magnet_queue_timeout_hours,
                          "onUpdate:modelValue": _cache[23] || (_cache[23] = $event => ((config.magnet_queue_timeout_hours) = $event)),
                          label: "轮换队列超时（小时）",
                          type: "number",
                          min: "1",
                          max: "48",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "6",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.magnet_rotation_unknown_timeout_minutes,
                          "onUpdate:modelValue": _cache[24] || (_cache[24] = $event => ((config.magnet_rotation_unknown_timeout_minutes) = $event)),
                          label: "未知状态对账超时（分钟）",
                          type: "number",
                          min: "1",
                          max: "1440",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "6",
                      md: "4",
                      class: "config-switch-row"
                    }, {
                      default: _withCtx(() => [
                        _cache[118] || (_cache[118] = _createElementVNode("span", { class: "text-body-2" }, "取消后自动切换", -1)),
                        _createVNode(_component_v_switch, {
                          modelValue: config.magnet_cancel_failover,
                          "onUpdate:modelValue": _cache[25] || (_cache[25] = $event => ((config.magnet_cancel_failover) = $event)),
                          color: "primary",
                          "hide-details": "",
                          density: "compact"
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "6",
                      md: "4",
                      class: "config-switch-row"
                    }, {
                      default: _withCtx(() => [
                        _cache[119] || (_cache[119] = _createElementVNode("span", { class: "text-body-2" }, "候选耗尽后回退 MP", -1)),
                        _createVNode(_component_v_switch, {
                          modelValue: config.magnet_fallback_enabled,
                          "onUpdate:modelValue": _cache[26] || (_cache[26] = $event => ((config.magnet_fallback_enabled) = $event)),
                          color: "primary",
                          "hide-details": "",
                          density: "compact"
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, { cols: "12" }, {
                      default: _withCtx(() => [...(_cache[120] || (_cache[120] = [
                        _createElementVNode("div", { class: "config-section-title" }, "搜索与来源设置", -1)
                      ]))]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6",
                      class: "config-switch-row"
                    }, {
                      default: _withCtx(() => [
                        _cache[121] || (_cache[121] = _createElementVNode("span", { class: "text-body-2" }, "周期搜索 MP 活动订阅", -1)),
                        _createVNode(_component_v_switch, {
                          modelValue: config.periodic_enabled,
                          "onUpdate:modelValue": _cache[27] || (_cache[27] = $event => ((config.periodic_enabled) = $event)),
                          color: "primary",
                          "hide-details": "",
                          density: "compact"
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_select, {
                          modelValue: config.period_hours,
                          "onUpdate:modelValue": _cache[28] || (_cache[28] = $event => ((config.period_hours) = $event)),
                          items: periodOptions,
                          label: "搜索周期",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.jitter_minutes,
                          "onUpdate:modelValue": _cache[29] || (_cache[29] = $event => ((config.jitter_minutes) = $event)),
                          label: "随机抖动（分钟）",
                          type: "number",
                          min: "0",
                          max: "10",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.search_cache_hours,
                          "onUpdate:modelValue": _cache[30] || (_cache[30] = $event => ((config.search_cache_hours) = $event)),
                          label: "搜索缓存（小时）",
                          type: "number",
                          min: "1",
                          max: "6",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_select, {
                          modelValue: config.tg_concurrency,
                          "onUpdate:modelValue": _cache[31] || (_cache[31] = $event => ((config.tg_concurrency) = $event)),
                          items: tgConcurrencyOptions,
                          label: "TG 并发",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "6",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.tg_page_delay_min,
                          "onUpdate:modelValue": _cache[32] || (_cache[32] = $event => ((config.tg_page_delay_min) = $event)),
                          label: "TG 最小间隔（秒）",
                          type: "number",
                          step: "0.1",
                          min: "0.2",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "6",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.tg_page_delay_max,
                          "onUpdate:modelValue": _cache[33] || (_cache[33] = $event => ((config.tg_page_delay_max) = $event)),
                          label: "TG 最大间隔（秒）",
                          type: "number",
                          step: "0.1",
                          min: "0.2",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "6",
                      md: "3"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.source_item_delay_min,
                          "onUpdate:modelValue": _cache[34] || (_cache[34] = $event => ((config.source_item_delay_min) = $event)),
                          label: "订阅最小间隔（秒）",
                          type: "number",
                          min: "0",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "6",
                      md: "3"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.source_item_delay_max,
                          "onUpdate:modelValue": _cache[35] || (_cache[35] = $event => ((config.source_item_delay_max) = $event)),
                          label: "订阅最大间隔（秒）",
                          type: "number",
                          min: "0",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "6",
                      md: "3"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.source_failure_threshold,
                          "onUpdate:modelValue": _cache[36] || (_cache[36] = $event => ((config.source_failure_threshold) = $event)),
                          label: "熔断失败次数",
                          type: "number",
                          min: "1",
                          max: "10",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "6",
                      md: "3"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_select, {
                          modelValue: config.source_cooldown_minutes,
                          "onUpdate:modelValue": _cache[37] || (_cache[37] = $event => ((config.source_cooldown_minutes) = $event)),
                          items: cooldownOptions,
                          label: "来源冷却",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6",
                      class: "config-switch-row"
                    }, {
                      default: _withCtx(() => [
                        _cache[122] || (_cache[122] = _createElementVNode("span", { class: "text-body-2" }, "转存成功通知", -1)),
                        _createVNode(_component_v_switch, {
                          modelValue: config.notify_success,
                          "onUpdate:modelValue": _cache[38] || (_cache[38] = $event => ((config.notify_success) = $event)),
                          color: "primary",
                          "hide-details": "",
                          density: "compact"
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6",
                      class: "config-switch-row"
                    }, {
                      default: _withCtx(() => [
                        _cache[123] || (_cache[123] = _createElementVNode("span", { class: "text-body-2" }, "未命中通知", -1)),
                        _createVNode(_component_v_switch, {
                          modelValue: config.notify_fail,
                          "onUpdate:modelValue": _cache[39] || (_cache[39] = $event => ((config.notify_fail) = $event)),
                          color: "primary",
                          "hide-details": "",
                          density: "compact"
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6",
                      class: "config-switch-row"
                    }, {
                      default: _withCtx(() => [
                        _cache[124] || (_cache[124] = _createElementVNode("span", { class: "text-body-2" }, "详细资源搜索通知", -1)),
                        _createVNode(_component_v_switch, {
                          modelValue: config.search_detail_notify,
                          "onUpdate:modelValue": _cache[40] || (_cache[40] = $event => ((config.search_detail_notify) = $event)),
                          color: "primary",
                          "hide-details": "",
                          density: "compact"
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    })
                  ]),
                  _: 1
                })
              ]),
              _: 1
            }),
            _createVNode(_component_v_window_item, {
              value: "site",
              class: "pa-4"
            }, {
              default: _withCtx(() => [
                _cache[130] || (_cache[130] = _createElementVNode("div", { class: "section-label mb-2" }, "观影站点", -1)),
                _cache[131] || (_cache[131] = _createElementVNode("div", { class: "text-caption text-medium-emphasis mb-3" }, "账号密码登录（掉线自动重登）+ PoW 验证 + 全网盘资源搜索。", -1)),
                _createVNode(_component_v_row, null, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6",
                      class: "d-flex align-center"
                    }, {
                      default: _withCtx(() => [
                        _cache[126] || (_cache[126] = _createElementVNode("div", { class: "mr-2" }, [
                          _createElementVNode("div", { class: "text-subtitle-2" }, "启用观影"),
                          _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "搜索时同时查该站")
                        ], -1)),
                        _createVNode(_component_v_spacer),
                        _createVNode(_component_v_switch, {
                          modelValue: config.site_enabled,
                          "onUpdate:modelValue": _cache[41] || (_cache[41] = $event => ((config.site_enabled) = $event)),
                          color: "primary",
                          "hide-details": "",
                          density: "compact"
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6",
                      class: "d-flex align-center"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_btn, {
                          size: "small",
                          variant: "outlined",
                          "prepend-icon": "mdi-connection",
                          loading: siteChecking.value,
                          onClick: checkSite
                        }, {
                          default: _withCtx(() => [...(_cache[127] || (_cache[127] = [
                            _createTextVNode("测试连通", -1)
                          ]))]),
                          _: 1
                        }, 8, ["loading"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, { cols: "12" }, {
                      default: _withCtx(() => [
                        _createElementVNode("div", _hoisted_12, [
                          _createElementVNode("div", _hoisted_13, [
                            _createVNode(_component_v_icon, {
                              size: "16",
                              class: "mr-2",
                              color: statusCardColor(siteStatus.value)
                            }, {
                              default: _withCtx(() => [...(_cache[128] || (_cache[128] = [
                                _createTextVNode("mdi-shield-account-outline", -1)
                              ]))]),
                              _: 1
                            }, 8, ["color"]),
                            _cache[129] || (_cache[129] = _createElementVNode("span", { class: "text-subtitle-2" }, "登录状态", -1)),
                            _createVNode(_component_v_spacer),
                            _createVNode(_component_v_btn, {
                              size: "x-small",
                              variant: "text",
                              icon: "mdi-refresh",
                              loading: authStatusLoading.value,
                              onClick: loadAuthStatus
                            }, null, 8, ["loading"])
                          ]),
                          _createElementVNode("div", _hoisted_14, [
                            (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(statusLines(siteStatus.value), (line) => {
                              return (_openBlock(), _createElementBlock("div", {
                                key: line.k,
                                class: _normalizeClass(line.ok ? 'text-success' : (line.bad ? 'text-error' : ''))
                              }, _toDisplayString(line.k) + "：" + _toDisplayString(line.v), 3))
                            }), 128))
                          ])
                        ])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "6",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.site_detail_delay_min,
                          "onUpdate:modelValue": _cache[42] || (_cache[42] = $event => ((config.site_detail_delay_min) = $event)),
                          label: "观影最小间隔（秒）",
                          type: "number",
                          step: "0.1",
                          min: "0.5",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "6",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.site_detail_delay_max,
                          "onUpdate:modelValue": _cache[43] || (_cache[43] = $event => ((config.site_detail_delay_max) = $event)),
                          label: "观影最大间隔（秒）",
                          type: "number",
                          step: "0.1",
                          min: "0.5",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, { cols: "12" }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.site_domain,
                          "onUpdate:modelValue": _cache[44] || (_cache[44] = $event => ((config.site_domain) = $event)),
                          label: "观影站点域名",
                          placeholder: "https://www.xn--wcv59z.com",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": "",
                          hint: "观影站换域名时填这里；留空用默认 xn--wcv59z.com",
                          "persistent-hint": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.site_username,
                          "onUpdate:modelValue": _cache[45] || (_cache[45] = $event => ((config.site_username) = $event)),
                          label: "观影用户名（推荐）",
                          autocomplete: "off",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": "",
                          hint: "填账号密码即可，cookie 掉线自动重登，无需再手动抓 app_auth",
                          "persistent-hint": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.site_password,
                          "onUpdate:modelValue": _cache[46] || (_cache[46] = $event => ((config.site_password) = $event)),
                          label: "观影密码（推荐）",
                          type: showSecrets.value ? 'text' : 'password',
                          autocomplete: "new-password",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": "",
                          hint: "与用户名配套填写；登录后 cookie 失效会自动重新登录",
                          "persistent-hint": ""
                        }, null, 8, ["modelValue", "type"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, { cols: "12" }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.site_app_auth,
                          "onUpdate:modelValue": _cache[47] || (_cache[47] = $event => ((config.site_app_auth) = $event)),
                          label: "观影 app_auth Cookie（可选降级）",
                          type: showSecrets.value ? 'text' : 'password',
                          variant: "outlined",
                          density: "compact",
                          "hide-details": "",
                          hint: "推荐用上面的账号密码方式；仅在不想存密码时才从浏览器 Cookie 取 app_auth 值，失效需手动更新",
                          "persistent-hint": ""
                        }, null, 8, ["modelValue", "type"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, { cols: "12" }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.site_proxy,
                          "onUpdate:modelValue": _cache[48] || (_cache[48] = $event => ((config.site_proxy) = $event)),
                          label: "观影代理设置（留空为直连）",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": "",
                          hint: "观影站不允许使用翻墙代理，所以默认强制直连飞牛网络（不受 MP 全局代理影响）。如果有特殊需求可填特定代理 URL；填 proxy 强制跟随全局",
                          "persistent-hint": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    })
                  ]),
                  _: 1
                })
              ]),
              _: 1
            }),
            _createVNode(_component_v_window_item, {
              value: "pansou",
              class: "pa-4"
            }, {
              default: _withCtx(() => [
                _cache[135] || (_cache[135] = _createElementVNode("div", { class: "section-label mb-2" }, "PanSou 聚合搜索", -1)),
                _cache[136] || (_cache[136] = _createElementVNode("div", { class: "text-caption text-medium-emphasis mb-3" }, "作为 TG 和观影后的补充召回来源；结果仍需经过 MoviePilot 规则、媒体 ID、类型和季号确认。", -1)),
                _createVNode(_component_v_row, null, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6",
                      class: "d-flex align-center"
                    }, {
                      default: _withCtx(() => [
                        _cache[132] || (_cache[132] = _createElementVNode("div", { class: "mr-2" }, [
                          _createElementVNode("div", { class: "text-subtitle-2" }, "启用 PanSou"),
                          _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "自动订阅和手动搜索同时使用")
                        ], -1)),
                        _createVNode(_component_v_spacer),
                        _createVNode(_component_v_switch, {
                          modelValue: config.pansou_enabled,
                          "onUpdate:modelValue": _cache[49] || (_cache[49] = $event => ((config.pansou_enabled) = $event)),
                          color: "primary",
                          "hide-details": "",
                          density: "compact"
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6",
                      class: "d-flex align-center"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_btn, {
                          size: "small",
                          variant: "outlined",
                          "prepend-icon": "mdi-connection",
                          loading: pansouChecking.value,
                          onClick: checkPanSou
                        }, {
                          default: _withCtx(() => [...(_cache[133] || (_cache[133] = [
                            _createTextVNode("测试连通", -1)
                          ]))]),
                          _: 1
                        }, 8, ["loading"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "8"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.pansou_url,
                          "onUpdate:modelValue": _cache[50] || (_cache[50] = $event => ((config.pansou_url) = $event)),
                          label: "PanSou 服务地址",
                          placeholder: "http://192.168.1.15:8888",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.pansou_timeout,
                          "onUpdate:modelValue": _cache[51] || (_cache[51] = $event => ((config.pansou_timeout) = $event)),
                          label: "PanSou 搜索等待时间（秒）",
                          type: "number",
                          min: "3",
                          max: "300",
                          variant: "outlined",
                          density: "compact",
                          hint: "默认60秒。建议 PanSou 服务端 ASYNC_RESPONSE_TIMEOUT 设为 30 秒（一次性返回完整结果，不等缓存），插件该值需大于服务端设的值并留余量；若频繁 504 请检查服务端是否被改为 300",
                          "persistent-hint": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.pansou_proxy,
                          "onUpdate:modelValue": _cache[52] || (_cache[52] = $event => ((config.pansou_proxy) = $event)),
                          label: "PanSou 专用代理（可选）",
                          placeholder: "留空直连；填 mp 使用全局代理",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "4"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_select, {
                          modelValue: config.auto_search_budget_seconds,
                          "onUpdate:modelValue": _cache[53] || (_cache[53] = $event => ((config.auto_search_budget_seconds) = $event)),
                          modelModifiers: { number: true },
                          label: "订阅搜索总预算",
                          items: budgetOptions,
                          variant: "outlined",
                          density: "compact",
                          hint: "订阅来源串行共享此预算；站点慢或来源多时可选更大值",
                          "persistent-hint": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, { cols: "12" }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.pansou_token,
                          "onUpdate:modelValue": _cache[54] || (_cache[54] = $event => ((config.pansou_token) = $event)),
                          label: "PanSou JWT Token（可选）",
                          type: showSecrets.value ? 'text' : 'password',
                          variant: "outlined",
                          density: "compact",
                          "hide-details": "",
                          hint: "仅在 PanSou 开启认证时填写；不会写入日志",
                          "persistent-hint": ""
                        }, null, 8, ["modelValue", "type"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_select, {
                          modelValue: config.pansou_cloud_types,
                          "onUpdate:modelValue": _cache[55] || (_cache[55] = $event => ((config.pansou_cloud_types) = $event)),
                          items: pansouCloudOptions,
                          "item-title": "title",
                          "item-value": "value",
                          multiple: "",
                          chips: "",
                          "closable-chips": "",
                          label: "自动召回类型",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "3"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.pansou_max_results,
                          "onUpdate:modelValue": _cache[56] || (_cache[56] = $event => ((config.pansou_max_results) = $event)),
                          label: "单次最大候选",
                          type: "number",
                          min: "1",
                          max: "100",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "3",
                      class: "d-flex align-center"
                    }, {
                      default: _withCtx(() => [
                        _cache[134] || (_cache[134] = _createElementVNode("span", { class: "text-body-2 mr-2" }, "强制刷新缓存", -1)),
                        _createVNode(_component_v_spacer),
                        _createVNode(_component_v_switch, {
                          modelValue: config.pansou_refresh,
                          "onUpdate:modelValue": _cache[57] || (_cache[57] = $event => ((config.pansou_refresh) = $event)),
                          color: "warning",
                          "hide-details": "",
                          density: "compact"
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    })
                  ]),
                  _: 1
                })
              ]),
              _: 1
            }),
            _createVNode(_component_v_window_item, {
              value: "juying",
              class: "pa-4"
            }, {
              default: _withCtx(() => [
                _createVNode(_component_v_row, null, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6",
                      class: "d-flex align-center"
                    }, {
                      default: _withCtx(() => [
                        _cache[137] || (_cache[137] = _createElementVNode("div", { class: "mr-2" }, [
                          _createElementVNode("div", { class: "text-subtitle-2" }, "启用聚影"),
                          _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "搜索时同时查聚影")
                        ], -1)),
                        _createVNode(_component_v_spacer),
                        _createVNode(_component_v_switch, {
                          modelValue: config.juying_enabled,
                          "onUpdate:modelValue": _cache[58] || (_cache[58] = $event => ((config.juying_enabled) = $event)),
                          color: "primary",
                          "hide-details": "",
                          density: "compact"
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6",
                      class: "d-flex align-center"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_btn, {
                          size: "small",
                          variant: "outlined",
                          "prepend-icon": "mdi-connection",
                          loading: _ctx.juyingChecking,
                          onClick: checkJuying
                        }, {
                          default: _withCtx(() => [...(_cache[138] || (_cache[138] = [
                            _createTextVNode("测试连通", -1)
                          ]))]),
                          _: 1
                        }, 8, ["loading"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, { cols: "12" }, {
                      default: _withCtx(() => [
                        _createElementVNode("div", _hoisted_15, [
                          _createElementVNode("div", _hoisted_16, [
                            _createVNode(_component_v_icon, {
                              size: "16",
                              class: "mr-2",
                              color: statusCardColor(juyingStatus.value)
                            }, {
                              default: _withCtx(() => [...(_cache[139] || (_cache[139] = [
                                _createTextVNode("mdi-shield-account-outline", -1)
                              ]))]),
                              _: 1
                            }, 8, ["color"]),
                            _cache[140] || (_cache[140] = _createElementVNode("span", { class: "text-subtitle-2" }, "登录状态", -1)),
                            _createVNode(_component_v_spacer),
                            _createVNode(_component_v_btn, {
                              size: "x-small",
                              variant: "text",
                              icon: "mdi-refresh",
                              loading: authStatusLoading.value,
                              onClick: loadAuthStatus
                            }, null, 8, ["loading"])
                          ]),
                          _createElementVNode("div", _hoisted_17, [
                            (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(statusLines(juyingStatus.value), (line) => {
                              return (_openBlock(), _createElementBlock("div", {
                                key: line.k,
                                class: _normalizeClass(line.ok ? 'text-success' : (line.bad ? 'text-error' : ''))
                              }, _toDisplayString(line.k) + "：" + _toDisplayString(line.v), 3))
                            }), 128))
                          ])
                        ])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, { cols: "12" }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.juying_domain,
                          "onUpdate:modelValue": _cache[59] || (_cache[59] = $event => ((config.juying_domain) = $event)),
                          label: "聚影站点域名",
                          placeholder: "https://www.jying.top",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": "",
                          hint: "默认使用聚影官方 HTTPS 域名；不填写接口路径",
                          "persistent-hint": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, { cols: "12" }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.juying_personal_key,
                          "onUpdate:modelValue": _cache[60] || (_cache[60] = $event => ((config.juying_personal_key) = $event)),
                          label: "个人 API Key（推荐，官方接口）",
                          type: "password",
                          autocomplete: "new-password",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": "",
                          hint: "jying.top 开发者页面申请的个人 Key；填了就走官方只读接口（无需登录、资源直链、更快更稳），优先于账号密码",
                          "persistent-hint": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.juying_username,
                          "onUpdate:modelValue": _cache[61] || (_cache[61] = $event => ((config.juying_username) = $event)),
                          label: "聚影用户名（网站账号）",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": "",
                          hint: "未填个人 Key 时使用网页方式登录",
                          "persistent-hint": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.juying_password,
                          "onUpdate:modelValue": _cache[62] || (_cache[62] = $event => ((config.juying_password) = $event)),
                          label: "聚影密码（网站账号）",
                          type: "password",
                          autocomplete: "new-password",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": "",
                          hint: "仅保存在插件配置中，登录请求只走后端",
                          "persistent-hint": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, { cols: "12" }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.juying_proxy,
                          "onUpdate:modelValue": _cache[63] || (_cache[63] = $event => ((config.juying_proxy) = $event)),
                          label: "聚影专用代理（可选）",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": "",
                          hint: "留空默认直连；如需走特定代理请填URL；填 direct 强制直连不受MP全局代理影响",
                          "persistent-hint": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      class: "pt-2"
                    }, {
                      default: _withCtx(() => [...(_cache[141] || (_cache[141] = [
                        _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "每日签到（需个人 Key 或网站账号密码；自动执行后会发送通知，每天只执行一次）", -1)
                      ]))]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6",
                      class: "d-flex align-center"
                    }, {
                      default: _withCtx(() => [
                        _cache[142] || (_cache[142] = _createElementVNode("div", { class: "mr-auto" }, [
                          _createElementVNode("div", { class: "text-subtitle-2" }, "每日自动签到（普通）"),
                          _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "登录聚影完成每日签到领积分")
                        ], -1)),
                        _createVNode(_component_v_switch, {
                          modelValue: config.juying_checkin_enabled,
                          "onUpdate:modelValue": _cache[64] || (_cache[64] = $event => ((config.juying_checkin_enabled) = $event)),
                          color: "primary",
                          "hide-details": "",
                          density: "compact"
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6",
                      class: "d-flex align-center"
                    }, {
                      default: _withCtx(() => [
                        _cache[143] || (_cache[143] = _createElementVNode("div", { class: "mr-auto" }, [
                          _createElementVNode("div", { class: "text-subtitle-2" }, "每日自动幸运签到"),
                          _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "自动抽取幸运签到奖励，结果以通知为准")
                        ], -1)),
                        _createVNode(_component_v_switch, {
                          modelValue: config.juying_luck_enabled,
                          "onUpdate:modelValue": _cache[65] || (_cache[65] = $event => ((config.juying_luck_enabled) = $event)),
                          color: "primary",
                          "hide-details": "",
                          density: "compact"
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_text_field, {
                          modelValue: config.juying_checkin_hour,
                          "onUpdate:modelValue": _cache[66] || (_cache[66] = $event => ((config.juying_checkin_hour) = $event)),
                          modelModifiers: { number: true },
                          type: "number",
                          min: "0",
                          max: "23",
                          label: "签到时间（点）",
                          variant: "outlined",
                          density: "compact",
                          "hide-details": "",
                          hint: "每天到达该小时后自动执行一次（0-23）",
                          "persistent-hint": ""
                        }, null, 8, ["modelValue"])
                      ]),
                      _: 1
                    }),
                    _createVNode(_component_v_col, {
                      cols: "12",
                      md: "6",
                      class: "d-flex align-center"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_btn, {
                          size: "small",
                          variant: "outlined",
                          "prepend-icon": "mdi-calendar-check",
                          loading: checkinLoading.value,
                          onClick: checkinNow
                        }, {
                          default: _withCtx(() => [...(_cache[144] || (_cache[144] = [
                            _createTextVNode("立即签到", -1)
                          ]))]),
                          _: 1
                        }, 8, ["loading"])
                      ]),
                      _: 1
                    })
                  ]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        }, 8, ["modelValue"])
      ]),
      _: 1
    }),
    _createElementVNode("div", _hoisted_18, [
      _createVNode(_component_v_chip, {
        size: "small",
        variant: "tonal",
        color: "primary",
        "prepend-icon": "mdi-tag-outline"
      }, {
        default: _withCtx(() => [
          _createTextVNode("v" + _toDisplayString(CONFIG_VERSION))
        ]),
        _: 1
      }),
      _cache[147] || (_cache[147] = _createElementVNode("span", { class: "text-caption text-medium-emphasis d-none d-sm-inline" }, "保存将应用全部配置并关闭设置界面", -1)),
      _createVNode(_component_v_spacer),
      _createVNode(_component_v_btn, {
        variant: "text",
        color: "grey",
        onClick: _cache[68] || (_cache[68] = $event => (emit('close')))
      }, {
        default: _withCtx(() => [...(_cache[145] || (_cache[145] = [
          _createTextVNode("取消", -1)
        ]))]),
        _: 1
      }),
      _createVNode(_component_v_btn, {
        color: "primary",
        variant: "flat",
        loading: saving.value,
        "min-width": "128",
        "prepend-icon": "mdi-content-save",
        onClick: saveAndClose
      }, {
        default: _withCtx(() => [...(_cache[146] || (_cache[146] = [
          _createTextVNode("保存并关闭", -1)
        ]))]),
        _: 1
      }, 8, ["loading"])
    ]),
    _createVNode(_component_v_dialog, {
      modelValue: importDialog.value,
      "onUpdate:modelValue": _cache[71] || (_cache[71] = $event => ((importDialog).value = $event)),
      "max-width": "640"
    }, {
      default: _withCtx(() => [
        _createVNode(_component_v_card, { rounded: "lg" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_card_title, { class: "d-flex align-center px-4 py-3" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_icon, {
                  icon: "mdi-import",
                  class: "mr-2"
                }),
                _cache[148] || (_cache[148] = _createTextVNode("批量导入频道 ", -1))
              ]),
              _: 1
            }),
            _createVNode(_component_v_divider),
            _createVNode(_component_v_card_text, { class: "px-4 py-4" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_textarea, {
                  modelValue: importJson.value,
                  "onUpdate:modelValue": _cache[69] || (_cache[69] = $event => ((importJson).value = $event)),
                  label: "粘贴 JSON 格式的频道数据",
                  variant: "outlined",
                  rows: "8",
                  "auto-grow": "",
                  placeholder: "[{\"name\":\"电影站\",\"id\":\"@movie_115\",\"enabled\":true}]",
                  hint: "支持格式：[{\"name\":\"频道1\",\"id\":\"@xxx\"}] 或直接 [\"@xxx\",\"@yyy\"]",
                  "persistent-hint": ""
                }, null, 8, ["modelValue"])
              ]),
              _: 1
            }),
            _createVNode(_component_v_divider),
            _createVNode(_component_v_card_actions, { class: "px-4 py-3" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_spacer),
                _createVNode(_component_v_btn, {
                  variant: "text",
                  onClick: _cache[70] || (_cache[70] = $event => (importDialog.value = false))
                }, {
                  default: _withCtx(() => [...(_cache[149] || (_cache[149] = [
                    _createTextVNode("取消", -1)
                  ]))]),
                  _: 1
                }),
                _createVNode(_component_v_btn, {
                  color: "primary",
                  variant: "flat",
                  loading: saving.value,
                  onClick: confirmImport
                }, {
                  default: _withCtx(() => [...(_cache[150] || (_cache[150] = [
                    _createTextVNode("确认导入", -1)
                  ]))]),
                  _: 1
                }, 8, ["loading"])
              ]),
              _: 1
            })
          ]),
          _: 1
        })
      ]),
      _: 1
    }, 8, ["modelValue"]),
    _createVNode(_component_v_dialog, {
      modelValue: exportDialog.value,
      "onUpdate:modelValue": _cache[74] || (_cache[74] = $event => ((exportDialog).value = $event)),
      "max-width": "640"
    }, {
      default: _withCtx(() => [
        _createVNode(_component_v_card, { rounded: "lg" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_card_title, { class: "d-flex align-center px-4 py-3" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_icon, {
                  icon: "mdi-export",
                  class: "mr-2"
                }),
                _createTextVNode("导出频道（" + _toDisplayString(channels.value.length) + " 个） ", 1)
              ]),
              _: 1
            }),
            _createVNode(_component_v_divider),
            _createVNode(_component_v_card_text, { class: "px-4 py-4" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_textarea, {
                  modelValue: exportJson.value,
                  "onUpdate:modelValue": _cache[72] || (_cache[72] = $event => ((exportJson).value = $event)),
                  label: "频道 JSON（与批量导入格式一致，可直接粘贴回导入）",
                  variant: "outlined",
                  rows: "8",
                  "auto-grow": "",
                  readonly: "",
                  "hide-details": ""
                }, null, 8, ["modelValue"])
              ]),
              _: 1
            }),
            _createVNode(_component_v_divider),
            _createVNode(_component_v_card_actions, { class: "px-4 py-3" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_btn, {
                  variant: "text",
                  "prepend-icon": "mdi-download",
                  onClick: downloadExport
                }, {
                  default: _withCtx(() => [...(_cache[151] || (_cache[151] = [
                    _createTextVNode("下载 .json", -1)
                  ]))]),
                  _: 1
                }),
                _createVNode(_component_v_spacer),
                _createVNode(_component_v_btn, {
                  variant: "text",
                  onClick: _cache[73] || (_cache[73] = $event => (exportDialog.value = false))
                }, {
                  default: _withCtx(() => [...(_cache[152] || (_cache[152] = [
                    _createTextVNode("关闭", -1)
                  ]))]),
                  _: 1
                }),
                _createVNode(_component_v_btn, {
                  color: "primary",
                  variant: "flat",
                  "prepend-icon": "mdi-content-copy",
                  onClick: copyExport
                }, {
                  default: _withCtx(() => [...(_cache[153] || (_cache[153] = [
                    _createTextVNode("复制", -1)
                  ]))]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        })
      ]),
      _: 1
    }, 8, ["modelValue"]),
    _createVNode(_component_v_dialog, {
      modelValue: deleteDialog.value,
      "onUpdate:modelValue": _cache[76] || (_cache[76] = $event => ((deleteDialog).value = $event)),
      "max-width": "420"
    }, {
      default: _withCtx(() => [
        _createVNode(_component_v_card, { rounded: "lg" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_card_title, { class: "d-flex align-center px-4 py-3" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_icon, {
                  icon: "mdi-trash-can-outline",
                  color: "error",
                  class: "mr-2"
                }),
                _cache[154] || (_cache[154] = _createTextVNode("确认删除 ", -1))
              ]),
              _: 1
            }),
            _createVNode(_component_v_divider),
            _createVNode(_component_v_card_text, { class: "text-body-2 pt-4" }, {
              default: _withCtx(() => [
                _cache[155] || (_cache[155] = _createTextVNode(" 确定要永久删除频道「", -1)),
                _createElementVNode("strong", null, _toDisplayString(pendingDelete.value !== null ? channels.value[pendingDelete.value]?.name : ''), 1),
                _cache[156] || (_cache[156] = _createTextVNode("」吗？此操作不可撤销。 ", -1))
              ]),
              _: 1
            }),
            _createVNode(_component_v_divider),
            _createVNode(_component_v_card_actions, { class: "px-4 py-3" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_spacer),
                _createVNode(_component_v_btn, {
                  variant: "text",
                  onClick: _cache[75] || (_cache[75] = $event => (deleteDialog.value = false))
                }, {
                  default: _withCtx(() => [...(_cache[157] || (_cache[157] = [
                    _createTextVNode("取消", -1)
                  ]))]),
                  _: 1
                }),
                _createVNode(_component_v_btn, {
                  color: "error",
                  variant: "flat",
                  onClick: confirmDelete
                }, {
                  default: _withCtx(() => [...(_cache[158] || (_cache[158] = [
                    _createTextVNode("确认删除", -1)
                  ]))]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        })
      ]),
      _: 1
    }, 8, ["modelValue"]),
    _createVNode(_component_v_dialog, {
      modelValue: qrDialog.value,
      "onUpdate:modelValue": [
        _cache[78] || (_cache[78] = $event => ((qrDialog).value = $event)),
        onQrDialogToggle
      ],
      "max-width": "420"
    }, {
      default: _withCtx(() => [
        _createVNode(_component_v_card, { rounded: "lg" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_card_title, { class: "d-flex align-center px-4 py-3" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_icon, {
                  icon: "mdi-qrcode-scan",
                  class: "mr-2"
                }),
                _cache[159] || (_cache[159] = _createTextVNode("115 扫码登录 ", -1))
              ]),
              _: 1
            }),
            _createVNode(_component_v_divider),
            _createVNode(_component_v_card_text, { class: "px-4 py-4 text-center" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_select, {
                  modelValue: qrApp.value,
                  "onUpdate:modelValue": [
                    _cache[77] || (_cache[77] = $event => ((qrApp).value = $event)),
                    refreshQrcode
                  ],
                  items: qrApps,
                  "item-title": "title",
                  "item-value": "value",
                  label: "登录端",
                  density: "compact",
                  variant: "outlined",
                  "hide-details": "",
                  class: "mb-3 text-left"
                }, null, 8, ["modelValue"]),
                (qrData.qrcode_url)
                  ? (_openBlock(), _createElementBlock("div", _hoisted_19, [
                      _createElementVNode("img", {
                        src: qrData.qrcode_url,
                        alt: "115 二维码",
                        style: {"max-width":"220px","width":"100%"}
                      }, null, 8, _hoisted_20)
                    ]))
                  : _createCommentVNode("", true),
                _createElementVNode("div", _hoisted_21, [
                  (qrPolling.value)
                    ? (_openBlock(), _createBlock(_component_v_progress_circular, {
                        key: 0,
                        indeterminate: "",
                        size: "18",
                        width: "2",
                        class: "mr-2"
                      }))
                    : _createCommentVNode("", true),
                  _createElementVNode("span", _hoisted_22, _toDisplayString(qrMsg.value || '请使用 115 客户端扫码'), 1)
                ])
              ]),
              _: 1
            }),
            _createVNode(_component_v_divider),
            _createVNode(_component_v_card_actions, { class: "px-4 py-3" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_btn, {
                  variant: "text",
                  "prepend-icon": "mdi-refresh",
                  onClick: refreshQrcode
                }, {
                  default: _withCtx(() => [...(_cache[160] || (_cache[160] = [
                    _createTextVNode("刷新二维码", -1)
                  ]))]),
                  _: 1
                }),
                _createVNode(_component_v_spacer),
                _createVNode(_component_v_btn, {
                  variant: "text",
                  onClick: closeQrcode
                }, {
                  default: _withCtx(() => [...(_cache[161] || (_cache[161] = [
                    _createTextVNode("关闭", -1)
                  ]))]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        })
      ]),
      _: 1
    }, 8, ["modelValue"]),
    _createVNode(_component_v_dialog, {
      modelValue: dirBrowserOpen.value,
      "onUpdate:modelValue": _cache[80] || (_cache[80] = $event => ((dirBrowserOpen).value = $event)),
      "max-width": "560"
    }, {
      default: _withCtx(() => [
        _createVNode(_component_v_card, { rounded: "lg" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_card_title, { class: "d-flex align-center px-4 py-3" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_icon, {
                  icon: "mdi-folder-open",
                  class: "mr-2"
                }),
                _cache[162] || (_cache[162] = _createTextVNode("选择 115 目录 ", -1))
              ]),
              _: 1
            }),
            _createVNode(_component_v_divider),
            _createVNode(_component_v_card_text, {
              class: "px-2 py-2",
              style: {"max-height":"55vh","overflow-y":"auto"}
            }, {
              default: _withCtx(() => [
                _createElementVNode("div", _hoisted_23, [
                  _createVNode(_component_v_btn, {
                    variant: "text",
                    size: "small",
                    "prepend-icon": "mdi-home",
                    onClick: navigateRoot
                  }, {
                    default: _withCtx(() => [...(_cache[163] || (_cache[163] = [
                      _createTextVNode("根目录", -1)
                    ]))]),
                    _: 1
                  }),
                  (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(dirBrowserPath.value.slice(1), (p, i) => {
                    return (_openBlock(), _createElementBlock(_Fragment, { key: i }, [
                      _createVNode(_component_v_icon, {
                        size: "small",
                        class: "mx-1"
                      }, {
                        default: _withCtx(() => [...(_cache[164] || (_cache[164] = [
                          _createTextVNode("mdi-chevron-right", -1)
                        ]))]),
                        _: 1
                      }),
                      _createElementVNode("span", _hoisted_24, _toDisplayString(p.name), 1)
                    ], 64))
                  }), 128)),
                  _createVNode(_component_v_spacer),
                  (dirBrowserPath.value.length > 1)
                    ? (_openBlock(), _createBlock(_component_v_btn, {
                        key: 0,
                        variant: "text",
                        size: "small",
                        "prepend-icon": "mdi-arrow-left",
                        onClick: navigateUp
                      }, {
                        default: _withCtx(() => [...(_cache[165] || (_cache[165] = [
                          _createTextVNode("上一级", -1)
                        ]))]),
                        _: 1
                      }))
                    : _createCommentVNode("", true)
                ]),
                (dirBrowserLoading.value)
                  ? (_openBlock(), _createBlock(_component_v_progress_circular, {
                      key: 0,
                      indeterminate: "",
                      size: "20",
                      width: "2",
                      class: "ma-4"
                    }))
                  : (_openBlock(), _createBlock(_component_v_list, {
                      key: 1,
                      density: "compact",
                      nav: ""
                    }, {
                      default: _withCtx(() => [
                        (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(dirBrowserDirs.value, (d) => {
                          return (_openBlock(), _createBlock(_component_v_list_item, {
                            key: d.cid,
                            onClick: $event => (navigateInto(d.cid, d.name))
                          }, {
                            prepend: _withCtx(() => [
                              _createVNode(_component_v_icon, {
                                icon: "mdi-folder",
                                color: "amber-darken-2"
                              })
                            ]),
                            append: _withCtx(() => [
                              _createVNode(_component_v_btn, {
                                size: "small",
                                variant: "tonal",
                                color: "primary",
                                onClick: _withModifiers($event => (selectDir(d.cid, dirBrowserPathStr.value + '/' + d.name)), ["stop"])
                              }, {
                                default: _withCtx(() => [...(_cache[166] || (_cache[166] = [
                                  _createTextVNode("选择", -1)
                                ]))]),
                                _: 1
                              }, 8, ["onClick"])
                            ]),
                            default: _withCtx(() => [
                              _createVNode(_component_v_list_item_title, null, {
                                default: _withCtx(() => [
                                  _createTextVNode(_toDisplayString(d.name), 1)
                                ]),
                                _: 2
                              }, 1024)
                            ]),
                            _: 2
                          }, 1032, ["onClick"]))
                        }), 128))
                      ]),
                      _: 1
                    })),
                (!dirBrowserLoading.value && !dirBrowserDirs.value.length)
                  ? (_openBlock(), _createElementBlock("div", _hoisted_25, "无子目录"))
                  : _createCommentVNode("", true)
              ]),
              _: 1
            }),
            _createVNode(_component_v_divider),
            _createVNode(_component_v_card_actions, { class: "px-4 py-3" }, {
              default: _withCtx(() => [
                _createElementVNode("span", _hoisted_26, "当前: " + _toDisplayString(dirBrowserPathStr.value || '/'), 1),
                _createVNode(_component_v_spacer),
                _createVNode(_component_v_btn, {
                  variant: "text",
                  onClick: _cache[79] || (_cache[79] = $event => (dirBrowserOpen.value = false))
                }, {
                  default: _withCtx(() => [...(_cache[167] || (_cache[167] = [
                    _createTextVNode("取消", -1)
                  ]))]),
                  _: 1
                }),
                _createVNode(_component_v_btn, {
                  color: "primary",
                  variant: "flat",
                  onClick: selectCurrent
                }, {
                  default: _withCtx(() => [...(_cache[168] || (_cache[168] = [
                    _createTextVNode("确认", -1)
                  ]))]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        })
      ]),
      _: 1
    }, 8, ["modelValue"]),
    _createVNode(_component_v_dialog, {
      modelValue: batchDeleteDialog.value,
      "onUpdate:modelValue": _cache[82] || (_cache[82] = $event => ((batchDeleteDialog).value = $event)),
      "max-width": "420"
    }, {
      default: _withCtx(() => [
        _createVNode(_component_v_card, { rounded: "lg" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_card_title, { class: "d-flex align-center px-4 py-3" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_icon, {
                  icon: "mdi-delete-sweep",
                  color: "error",
                  class: "mr-2"
                }),
                _cache[169] || (_cache[169] = _createTextVNode("确认批量删除 ", -1))
              ]),
              _: 1
            }),
            _createVNode(_component_v_divider),
            _createVNode(_component_v_card_text, { class: "text-body-2 pt-4" }, {
              default: _withCtx(() => [
                _cache[170] || (_cache[170] = _createTextVNode(" 确定要删除选中的 ", -1)),
                _createElementVNode("strong", null, _toDisplayString(selectedChannels.value.length), 1),
                _cache[171] || (_cache[171] = _createTextVNode(" 个频道吗？此操作不可撤销。 ", -1))
              ]),
              _: 1
            }),
            _createVNode(_component_v_divider),
            _createVNode(_component_v_card_actions, { class: "px-4 py-3" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_spacer),
                _createVNode(_component_v_btn, {
                  variant: "text",
                  onClick: _cache[81] || (_cache[81] = $event => (batchDeleteDialog.value = false))
                }, {
                  default: _withCtx(() => [...(_cache[172] || (_cache[172] = [
                    _createTextVNode("取消", -1)
                  ]))]),
                  _: 1
                }),
                _createVNode(_component_v_btn, {
                  color: "error",
                  variant: "flat",
                  onClick: confirmBatchDelete
                }, {
                  default: _withCtx(() => [...(_cache[173] || (_cache[173] = [
                    _createTextVNode("确认删除", -1)
                  ]))]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        })
      ]),
      _: 1
    }, 8, ["modelValue"]),
    _createVNode(_component_v_snackbar, {
      modelValue: snackModel.value,
      "onUpdate:modelValue": _cache[83] || (_cache[83] = $event => ((snackModel).value = $event)),
      color: snackColor.value,
      location: "top right",
      timeout: "2500"
    }, {
      default: _withCtx(() => [
        _createTextVNode(_toDisplayString(snackText.value), 1)
      ]),
      _: 1
    }, 8, ["modelValue", "color"])
  ]))
}
}

};
const Config = /*#__PURE__*/_export_sfc(_sfc_main, [['__scopeId',"data-v-2b69868c"]]);

export { Config as default };
