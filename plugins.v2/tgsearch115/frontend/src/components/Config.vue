<!--
  Config.vue -- 「拦截mp订阅」插件自定义配置页（被 MoviePilot 前端通过 Module Federation 加载）。

  MoviePilot 注入 props：
    - pluginId:       插件 ID（用于拼 API 路径）
    - api:            API 客户端，含 get(url) / post(url, data)，自动带 apikey 与 /api/v1 前缀
    - initialConfig:  MP 预取的初始配置（可选）

  布局：竖向三段式
    ① 115 网盘登录配置区
    ② Tabs 标签栏（VTabs，自带 Active 下划线动画）
    ③ 标签页内容区（TG 机器人模块 / TG 频道模块）
-->
<template>
  <div class="tg115-config">
    <!-- ============ 第 ① 段：115 网盘登录 ============ -->
    <v-card variant="outlined" rounded="lg" class="tg115-card mb-4">
      <v-card-title class="d-flex align-center px-4 py-3">
        <v-icon icon="mdi-cloud-outline" color="primary" class="mr-2" />
        <span class="text-subtitle-1 font-weight-bold">115 网盘登录</span>
        <v-switch v-model="config.enabled" color="success" hide-details density="compact" inset class="ml-2" />
        <v-spacer />
        <v-chip :color="loginStatusColor" variant="tonal" size="small" class="font-weight-medium" :prepend-icon="loginStatusIcon">{{ loginStatusText }}</v-chip>
        <v-btn v-if="loginOk" size="small" variant="text" :loading="verifyLoading" @click="verifyCookie" class="ml-1">验证</v-btn>
        <v-btn icon variant="text" size="small" color="error" @click="emit('close')" class="ml-1">
          <v-icon icon="mdi-close" />
          <v-tooltip activator="parent" location="top">关闭</v-tooltip>
        </v-btn>
      </v-card-title>
      <v-divider />
      <v-card-text class="px-4 py-4">
        <v-row align="center">
          <v-col cols="12" md="8">
            <v-text-field
              v-model="config.p115_cookie"
              type="text"
              label="115 Cookie"
              variant="outlined"
              density="compact"
              hide-details
              :append-inner-icon="config.p115_cookie ? 'mdi-close-circle' : undefined"
              @click:append-inner="clearCookie"
            />
          </v-col>
          <v-col cols="12" md="4" class="d-flex align-center flex-wrap ga-2">
            <v-btn size="small" variant="outlined" prepend-icon="mdi-qrcode-scan" @click="openQrcode">扫码登录</v-btn>
          </v-col>
          <v-col cols="12" md="6">
            <v-text-field
              v-model="config.p115_target"
              label="115 转存目录"
              variant="outlined"
              density="comfortable"
              :hint="targetPathName ? `📁 ${targetPathName}` : '如 /电影；目录不存在会自动创建；也可填数字 cid'"
              persistent-hint
              @update:model-value="onTargetChange"
            />
          </v-col>
          <v-col cols="12" md="6" class="d-flex align-center">
            <v-btn variant="outlined" prepend-icon="mdi-folder-open" @click="openDirBrowser('target')">选择目录</v-btn>
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <!-- ============ 第 ② + ③ 段：Tabs + 内容区 ============ -->
    <v-card variant="outlined" rounded="lg" class="tg115-card">
      <v-tabs v-model="activeTab" color="primary" density="comfortable" class="px-2">
        <v-tab value="transfer" prepend-icon="mdi-cloud-download-outline">手动转存</v-tab>
        <v-tab value="channel" prepend-icon="mdi-bullhorn-outline">TG 频道模块</v-tab>
        <v-tab value="site" prepend-icon="mdi-movie-search-outline">观影</v-tab>
        <v-tab value="pansou" prepend-icon="mdi-database-search-outline">PanSou</v-tab>
        <v-tab value="juying" prepend-icon="mdi-api">聚影</v-tab>
        <v-tab value="settings" prepend-icon="mdi-cog-outline">插件设置</v-tab>
      </v-tabs>
      <v-divider />

      <v-window v-model="activeTab">
        <!-- ====== Tab：手动转存（默认） ====== -->
        <v-window-item value="transfer" class="pa-4">
          <div class="section-label mb-2">手动转存 115 资源</div>
          <v-text-field
            v-model="transferUrl"
            label="115 分享链接"
            placeholder="https://115.com/s/xxxxxxxx?password=yyyy"
            variant="outlined"
            density="comfortable"
            hide-details
            class="mb-3"
          />
          <v-text-field
            v-model="transferTarget"
            :label="transferLabel"
            placeholder="如 /电影  或  cid 数字"
            variant="outlined"
            density="comfortable"
            hide-details
            class="mb-2"
            @update:model-value="onTransferTargetChange"
          />
          <div v-if="dirInfoName" class="text-caption text-success mb-2">📁 当前 cid 目录：{{ dirInfoName }}</div>
          <div class="d-flex ga-2 mb-3">
            <v-btn color="primary" variant="flat" :loading="transferLoading" prepend-icon="mdi-cloud-download" @click="doTransfer">转存</v-btn>
            <v-btn variant="outlined" prepend-icon="mdi-folder-open" @click="openDirBrowser('transfer')">选择目录</v-btn>
          </div>
          <v-alert
            v-if="transferResult"
            :type="transferResult.success ? 'success' : 'error'"
            variant="tonal"
            class="mt-3"
            :text="transferResult.message"
          />
        </v-window-item>

        <!-- ====== Tab 2：TG 频道模块 ====== -->
        <v-window-item value="channel" class="pa-4">
          <div class="d-flex align-center mb-4">
            <div>
              <div class="section-label">启用 TG 频道搜索</div>
              <div class="text-caption text-medium-emphasis">同时控制自动订阅和手动搜索，PanSou 不受影响</div>
            </div>
            <v-spacer />
            <v-switch v-model="config.tg_search_enabled" color="primary" hide-details density="compact" />
          </div>
          <v-divider class="mb-4" />
          <div class="section-label mb-2">添加频道</div>
          <v-card variant="tonal" color="primary" rounded="lg" class="mb-4 add-card">
            <v-card-text>
              <v-row align="center">
                <v-col cols="12" md="4">
                  <v-text-field v-model="newName" label="频道名称" variant="outlined" density="comfortable" hide-details />
                </v-col>
                <v-col cols="12" md="5">
                  <v-text-field
                    v-model="newId"
                    label="频道 ID / 链接"
                    variant="outlined"
                    density="comfortable"
                    hint="@用户名 / 邀请链接 / 数字 ID"
                    persistent-hint
                  />
                </v-col>
                <v-col cols="12" md="3" class="d-flex justify-md-end">
                  <v-btn color="primary" variant="flat" prepend-icon="mdi-plus" @click="addChannel">保存 / 添加</v-btn>
                </v-col>
              </v-row>
            </v-card-text>
          </v-card>

          <div class="d-flex align-center mb-2 flex-wrap ga-2">
            <span class="section-label">已添加频道</span>
            <v-chip size="small" variant="tonal">{{ channels.length }}</v-chip>
            <v-spacer />
            <template v-if="channelSelectMode">
              <v-btn size="small" variant="text" prepend-icon="mdi-select-all" @click="toggleSelectAll">
                {{ selectedChannels.length === channels.length ? '取消全选' : '全选' }}
              </v-btn>
              <v-btn size="small" color="error" variant="tonal" prepend-icon="mdi-delete-sweep" @click="openBatchDelete">
                删除选中 ({{ selectedChannels.length }})
              </v-btn>
              <v-btn size="small" variant="text" @click="exitSelectMode">退出选择</v-btn>
            </template>
            <template v-else>
              <v-btn size="small" variant="text" prepend-icon="mdi-checkbox-multiple-marked-outline" @click="enterSelectMode">批量删除</v-btn>
              <v-btn size="small" variant="text" prepend-icon="mdi-export" @click="openExport" :disabled="!channels.length">导出频道</v-btn>
              <v-btn color="secondary" variant="tonal" prepend-icon="mdi-import" @click="openImport">批量导入</v-btn>
            </template>
          </div>

          <div v-if="channels.length" class="channel-list">
            <v-card
              v-for="(ch, i) in channels"
              :key="ch.uid || i"
              variant="outlined"
              rounded="lg"
              class="channel-item"
              :class="{ 'channel-selected': selectedChannels.includes(i) }"
            >
              <div class="d-flex align-center px-3 py-2">
                <v-checkbox
                  v-if="channelSelectMode"
                  :model-value="selectedChannels.includes(i)"
                  @update:model-value="toggleChannelSelect(i)"
                  hide-details
                  density="compact"
                  class="mr-2"
                />
                <v-icon icon="mdi-bullhorn-variant-outline" color="primary" class="mr-3" />
                <div class="channel-meta">
                  <div class="text-body-2 font-weight-medium text-truncate">{{ ch.name }}</div>
                  <div class="text-caption text-medium-emphasis text-truncate">{{ ch.id }}</div>
                </div>
                <v-btn v-if="!channelSelectMode" icon variant="text" color="error" size="small" @click="openDelete(i)">
                  <v-icon icon="mdi-trash-can-outline" />
                  <v-tooltip activator="parent" location="top">删除</v-tooltip>
                </v-btn>
              </div>
            </v-card>
          </div>
          <div v-else class="empty-state">
            <v-icon icon="mdi-account-group-off-outline" size="48" class="mb-2" />
            <div class="text-body-2">暂未添加任何 TG 频道</div>
          </div>
        </v-window-item>
        <!-- ====== Tab：插件设置 ====== -->
        <v-window-item value="settings" class="pa-4">
          <v-divider class="mb-4" />
          <div class="config-section-title">插件基础设置</div>
          <v-row class="config-grid">
            <v-col cols="12" md="6" class="config-switch-row">
              <div class="config-field-copy">
                <div class="text-subtitle-2">插件直接标记完成</div>
                <div class="text-caption text-medium-emphasis">开启=转存后插件直接标记订阅完成（不用MP整理115）；关闭=只阻断搜索，让MP整理115资源后自己完成</div>
              </div>
              <v-spacer />
              <v-switch v-model="config.auto_finish" :disabled="config.wait_for_mp_organize" color="warning" hide-details density="compact" />
            </v-col>
            <v-col cols="12" md="6" class="d-flex align-center">
              <div class="mr-2">
                <div class="text-subtitle-2">MP 过滤规则组二次匹配</div>
                <div class="text-caption text-medium-emphasis">复用 MoviePilot 订阅过滤规则组</div>
              </div>
              <v-spacer />
              <v-switch v-model="config.use_rule_groups" color="primary" hide-details density="compact" />
            </v-col>
            <v-col cols="12"><div class="config-section-title">115 基础配置</div></v-col>
            <v-col cols="6" md="4"><v-text-field v-model="config.direct_timeout_hours" label="115 直连超时（小时）" type="number" min="1" max="72" variant="outlined" density="compact" hide-details /></v-col>
            <v-col cols="6" md="4"><v-text-field v-model="config.offline_poll_seconds" label="任务状态轮询（秒）" type="number" min="15" max="3600" variant="outlined" density="compact" hide-details /></v-col>
            <v-col cols="6" md="4"><v-text-field v-model="config.offline_max_retries" label="115 请求最大重试" type="number" min="0" max="6" variant="outlined" density="compact" hide-details /></v-col>
            <v-col cols="12"><div class="config-section-title">115 磁力离线配置</div></v-col>
            <v-col cols="12" class="config-switch-row"><div class="config-field-copy"><div class="text-subtitle-2">完整磁力优先离线到 115</div><div class="text-caption text-medium-emphasis">先用 MP 规则与媒体 ID 确认；仅自动处理中字 1080P/4K 磁力，统一使用插件内置 115</div></div><v-switch v-model="config.site_magnet_priority" color="primary" hide-details density="compact" /></v-col>
            <v-col cols="12" md="4"><v-btn size="small" variant="outlined" prepend-icon="mdi-cloud-check-outline" :loading="offlineChecking" @click="check115Offline">检查 115 离线</v-btn></v-col>
            <v-col cols="12" class="config-switch-row"><div class="config-field-copy"><div class="text-subtitle-2">等待 MoviePilot 整理完成</div><div class="text-caption text-medium-emphasis">115 下载完成后仍等待 MP 整理历史确认，不提前发送完成通知</div></div><v-switch v-model="config.wait_for_mp_organize" color="primary" hide-details density="compact" /></v-col>
            <v-col cols="12" class="config-switch-row"><span class="text-body-2">允许详情页手动取消 115 直接任务</span><v-switch v-model="config.offline_allow_cancel" color="warning" hide-details density="compact" /></v-col>
            <v-col cols="12"><div class="config-section-title">磁力候选轮换配置</div></v-col>
            <v-col cols="12" class="config-switch-row"><div class="config-field-copy"><div class="text-subtitle-2">启用磁力候选轮换</div><div class="text-caption text-medium-emphasis">当前磁力失败、取消或无资源时自动尝试下一条候选</div></div><v-switch v-model="config.magnet_failover_enabled" color="primary" hide-details density="compact" /></v-col>
            <v-col cols="6" md="4"><v-text-field v-model="config.magnet_max_attempts" label="磁力最大尝试数" type="number" min="1" max="10" variant="outlined" density="compact" hide-details /></v-col>
            <v-col cols="6" md="4"><v-text-field v-model="config.magnet_download_wait_minutes" label="磁力下载等待时间（分钟）" type="number" min="1" max="180" variant="outlined" density="compact" hide-details /></v-col>
            <v-col cols="6" md="4"><v-text-field v-model="config.magnet_queue_timeout_hours" label="轮换队列超时（小时）" type="number" min="1" max="48" variant="outlined" density="compact" hide-details /></v-col>
            <v-col cols="6" md="4"><v-text-field v-model="config.magnet_rotation_unknown_timeout_minutes" label="未知状态对账超时（分钟）" type="number" min="1" max="1440" variant="outlined" density="compact" hide-details /></v-col>
            <v-col cols="6" md="4" class="config-switch-row"><span class="text-body-2">取消后自动切换</span><v-switch v-model="config.magnet_cancel_failover" color="primary" hide-details density="compact" /></v-col>
            <v-col cols="6" md="4" class="config-switch-row"><span class="text-body-2">候选耗尽后回退 MP</span><v-switch v-model="config.magnet_fallback_enabled" color="primary" hide-details density="compact" /></v-col>
            <v-col cols="12"><div class="config-section-title">搜索与来源设置</div></v-col>
            <v-col cols="12" md="6" class="config-switch-row"><span class="text-body-2">周期搜索 MP 活动订阅</span><v-switch v-model="config.periodic_enabled" color="primary" hide-details density="compact" /></v-col>
            <v-col cols="12" md="4"><v-select v-model="config.period_hours" :items="periodOptions" label="搜索周期" variant="outlined" density="compact" hide-details /></v-col>
            <v-col cols="12" md="4"><v-text-field v-model="config.jitter_minutes" label="随机抖动（分钟）" type="number" min="0" max="10" variant="outlined" density="compact" hide-details /></v-col>
            <v-col cols="12" md="4"><v-text-field v-model="config.search_cache_hours" label="搜索缓存（小时）" type="number" min="1" max="6" variant="outlined" density="compact" hide-details /></v-col>
            <v-col cols="12" md="4"><v-select v-model="config.tg_concurrency" :items="tgConcurrencyOptions" label="TG 并发" variant="outlined" density="compact" hide-details /></v-col>
            <v-col cols="6" md="4"><v-text-field v-model="config.tg_page_delay_min" label="TG 最小间隔（秒）" type="number" step="0.1" min="0.2" variant="outlined" density="compact" hide-details /></v-col>
            <v-col cols="6" md="4"><v-text-field v-model="config.tg_page_delay_max" label="TG 最大间隔（秒）" type="number" step="0.1" min="0.2" variant="outlined" density="compact" hide-details /></v-col>
            <v-col cols="6" md="3"><v-text-field v-model="config.source_item_delay_min" label="订阅最小间隔（秒）" type="number" min="0" variant="outlined" density="compact" hide-details /></v-col>
            <v-col cols="6" md="3"><v-text-field v-model="config.source_item_delay_max" label="订阅最大间隔（秒）" type="number" min="0" variant="outlined" density="compact" hide-details /></v-col>
            <v-col cols="6" md="3"><v-text-field v-model="config.source_failure_threshold" label="熔断失败次数" type="number" min="1" max="10" variant="outlined" density="compact" hide-details /></v-col>
            <v-col cols="6" md="3"><v-select v-model="config.source_cooldown_minutes" :items="cooldownOptions" label="来源冷却" variant="outlined" density="compact" hide-details /></v-col>
            <v-col cols="12" md="6" class="config-switch-row"><span class="text-body-2">转存成功通知</span><v-switch v-model="config.notify_success" color="primary" hide-details density="compact" /></v-col>
            <v-col cols="12" md="6" class="config-switch-row"><span class="text-body-2">未命中通知</span><v-switch v-model="config.notify_fail" color="primary" hide-details density="compact" /></v-col>
            <v-col cols="12" md="6" class="config-switch-row"><span class="text-body-2">详细资源搜索通知</span><v-switch v-model="config.search_detail_notify" color="primary" hide-details density="compact" /></v-col>
          </v-row>
        </v-window-item>

        <!-- ============ Tab：观影 ============ -->
        <v-window-item value="site" class="pa-4">
          <div class="section-label mb-2">观影站点</div>
          <div class="text-caption text-medium-emphasis mb-3">账号密码登录（掉线自动重登）+ PoW 验证 + 全网盘资源搜索。</div>
          <v-row>
            <v-col cols="12" md="6" class="d-flex align-center">
              <div class="mr-2">
                <div class="text-subtitle-2">启用观影</div>
                <div class="text-caption text-medium-emphasis">搜索时同时查该站</div>
              </div>
              <v-spacer />
              <v-switch v-model="config.site_enabled" color="primary" hide-details density="compact" />
            </v-col>
            <v-col cols="12" md="6" class="d-flex align-center">
              <v-btn size="small" variant="outlined" prepend-icon="mdi-connection" :loading="siteChecking" @click="checkSite">测试连通</v-btn>
            </v-col>
            <v-col cols="12">
              <div class="auth-status-card">
                <div class="d-flex align-center mb-1">
                  <v-icon size="16" class="mr-2" :color="statusCardColor(siteStatus)">mdi-shield-account-outline</v-icon>
                  <span class="text-subtitle-2">登录状态</span>
                  <v-spacer />
                  <v-btn size="x-small" variant="text" icon="mdi-refresh" :loading="authStatusLoading" @click="loadAuthStatus" />
                </div>
                <div class="text-caption text-medium-emphasis">
                  <div v-for="line in statusLines(siteStatus)" :key="line.k" :class="line.ok ? 'text-success' : (line.bad ? 'text-error' : '')">
                    {{ line.k }}：{{ line.v }}
                  </div>
                </div>
              </div>
            </v-col>


            <v-col cols="6" md="4">
              <v-text-field v-model="config.site_detail_delay_min" label="观影最小间隔（秒）" type="number" step="0.1" min="0.5" variant="outlined" density="compact" hide-details />
            </v-col>
            <v-col cols="6" md="4">
              <v-text-field v-model="config.site_detail_delay_max" label="观影最大间隔（秒）" type="number" step="0.1" min="0.5" variant="outlined" density="compact" hide-details />
            </v-col>
            <v-col cols="12">
              <v-text-field v-model="config.site_domain" label="观影站点域名" placeholder="https://www.xn--wcv59z.com" variant="outlined" density="compact" hide-details hint="观影站换域名时填这里；留空用默认 xn--wcv59z.com" persistent-hint />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field v-model="config.site_username" label="观影用户名（推荐）" autocomplete="off" variant="outlined" density="compact" hide-details hint="填账号密码即可，cookie 掉线自动重登，无需再手动抓 app_auth" persistent-hint />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field v-model="config.site_password" label="观影密码（推荐）" :type="showSecrets ? 'text' : 'password'" autocomplete="new-password" variant="outlined" density="compact" hide-details hint="与用户名配套填写；登录后 cookie 失效会自动重新登录" persistent-hint />
            </v-col>
            <v-col cols="12">
              <v-text-field v-model="config.site_app_auth" label="观影 app_auth Cookie（可选降级）" :type="showSecrets ? 'text' : 'password'" variant="outlined" density="compact" hide-details hint="推荐用上面的账号密码方式；仅在不想存密码时才从浏览器 Cookie 取 app_auth 值，失效需手动更新" persistent-hint />
            </v-col>
            <v-col cols="12">
              <v-text-field v-model="config.site_proxy" label="观影代理设置（留空为直连）" variant="outlined" density="compact" hide-details hint="观影站不允许使用翻墙代理，所以默认强制直连飞牛网络（不受 MP 全局代理影响）。如果有特殊需求可填特定代理 URL；填 proxy 强制跟随全局" persistent-hint />
            </v-col>
          </v-row>
        </v-window-item>

        <!-- ============ Tab：PanSou ============ -->
        <v-window-item value="pansou" class="pa-4">
          <div class="section-label mb-2">PanSou 聚合搜索</div>
          <div class="text-caption text-medium-emphasis mb-3">作为 TG 和观影后的补充召回来源；结果仍需经过 MoviePilot 规则、媒体 ID、类型和季号确认。</div>
          <v-row>
            <v-col cols="12" md="6" class="d-flex align-center">
              <div class="mr-2">
                <div class="text-subtitle-2">启用 PanSou</div>
                <div class="text-caption text-medium-emphasis">自动订阅和手动搜索同时使用</div>
              </div>
              <v-spacer />
              <v-switch v-model="config.pansou_enabled" color="primary" hide-details density="compact" />
            </v-col>
            <v-col cols="12" md="6" class="d-flex align-center">
              <v-btn size="small" variant="outlined" prepend-icon="mdi-connection" :loading="pansouChecking" @click="checkPanSou">测试连通</v-btn>
            </v-col>
            <v-col cols="12" md="8">
              <v-text-field v-model="config.pansou_url" label="PanSou 服务地址" placeholder="http://192.168.1.15:8888" variant="outlined" density="compact" hide-details />
            </v-col>
            <v-col cols="12" md="4">
              <v-text-field v-model="config.pansou_timeout" label="PanSou 搜索等待时间（秒）" type="number" min="3" max="300" variant="outlined" density="compact" hint="默认60秒。建议 PanSou 服务端 ASYNC_RESPONSE_TIMEOUT 设为 30 秒（一次性返回完整结果，不等缓存），插件该值需大于服务端设的值并留余量；若频繁 504 请检查服务端是否被改为 300" persistent-hint />
            </v-col>
            <v-col cols="12" md="4">
              <v-text-field v-model="config.pansou_proxy" label="PanSou 专用代理（可选）" placeholder="留空直连；填 mp 使用全局代理" variant="outlined" density="compact" hide-details />
            </v-col>
            <v-col cols="12" md="4">
              <v-select v-model.number="config.auto_search_budget_seconds" label="订阅搜索总预算" :items="budgetOptions" variant="outlined" density="compact" hint="订阅来源串行共享此预算；站点慢或来源多时可选更大值" persistent-hint />
            </v-col>
            <v-col cols="12">
              <v-text-field v-model="config.pansou_token" label="PanSou JWT Token（可选）" :type="showSecrets ? 'text' : 'password'" variant="outlined" density="compact" hide-details hint="仅在 PanSou 开启认证时填写；不会写入日志" persistent-hint />
            </v-col>
            <v-col cols="12" md="6">
              <v-select v-model="config.pansou_cloud_types" :items="pansouCloudOptions" item-title="title" item-value="value" multiple chips closable-chips label="自动召回类型" variant="outlined" density="compact" hide-details />
            </v-col>
            <v-col cols="12" md="3">
              <v-text-field v-model="config.pansou_max_results" label="单次最大候选" type="number" min="1" max="100" variant="outlined" density="compact" hide-details />
            </v-col>
            <v-col cols="12" md="3" class="d-flex align-center">
              <span class="text-body-2 mr-2">强制刷新缓存</span>
              <v-spacer />
              <v-switch v-model="config.pansou_refresh" color="warning" hide-details density="compact" />
            </v-col>
          </v-row>
        </v-window-item>

        <!-- ============ Tab：聚影 ============ -->
        <v-window-item value="juying" class="pa-4">
          <v-row>
            <v-col cols="12" md="6" class="d-flex align-center">
              <div class="mr-2">
                <div class="text-subtitle-2">启用聚影</div>
                <div class="text-caption text-medium-emphasis">搜索时同时查聚影</div>
              </div>
              <v-spacer />
              <v-switch v-model="config.juying_enabled" color="primary" hide-details density="compact" />
            </v-col>
            <v-col cols="12" md="6" class="d-flex align-center">
              <v-btn size="small" variant="outlined" prepend-icon="mdi-connection" :loading="juyingChecking" @click="checkJuying">测试连通</v-btn>
            </v-col>
            <v-col cols="12">
              <div class="auth-status-card">
                <div class="d-flex align-center mb-1">
                  <v-icon size="16" class="mr-2" :color="statusCardColor(juyingStatus)">mdi-shield-account-outline</v-icon>
                  <span class="text-subtitle-2">登录状态</span>
                  <v-spacer />
                  <v-btn size="x-small" variant="text" icon="mdi-refresh" :loading="authStatusLoading" @click="loadAuthStatus" />
                </div>
                <div class="text-caption text-medium-emphasis">
                  <div v-for="line in statusLines(juyingStatus)" :key="line.k" :class="line.ok ? 'text-success' : (line.bad ? 'text-error' : '')">
                    {{ line.k }}：{{ line.v }}
                  </div>
                </div>
              </div>
            </v-col>
            <v-col cols="12">
              <v-text-field v-model="config.juying_domain" label="聚影站点域名" placeholder="https://www.jying.top" variant="outlined" density="compact" hide-details hint="默认使用聚影官方 HTTPS 域名；不填写接口路径" persistent-hint />
            </v-col>
            <v-col cols="12">
              <v-text-field v-model="config.juying_personal_key" label="个人 API Key（推荐，官方接口）" type="password" autocomplete="new-password" variant="outlined" density="compact" hide-details hint="jying.top 开发者页面申请的个人 Key；填了就走官方只读接口（无需登录、资源直链、更快更稳），优先于账号密码" persistent-hint />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field v-model="config.juying_username" label="聚影用户名（网站账号）" variant="outlined" density="compact" hide-details hint="未填个人 Key 时使用网页方式登录" persistent-hint />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field v-model="config.juying_password" label="聚影密码（网站账号）" type="password" autocomplete="new-password" variant="outlined" density="compact" hide-details hint="仅保存在插件配置中，登录请求只走后端" persistent-hint />
            </v-col>
            <v-col cols="12">
              <v-text-field v-model="config.juying_proxy" label="聚影专用代理（可选）" variant="outlined" density="compact" hide-details hint="留空默认直连；如需走特定代理请填URL；填 direct 强制直连不受MP全局代理影响" persistent-hint />
            </v-col>
            <v-col cols="12" class="pt-2">
              <div class="text-caption text-medium-emphasis">每日签到（需个人 Key 或网站账号密码；自动执行后会发送通知，每天只执行一次）</div>
            </v-col>
            <v-col cols="12" md="6" class="d-flex align-center">
              <div class="mr-auto">
                <div class="text-subtitle-2">每日自动签到（普通）</div>
                <div class="text-caption text-medium-emphasis">登录聚影完成每日签到领积分</div>
              </div>
              <v-switch v-model="config.juying_checkin_enabled" color="primary" hide-details density="compact" />
            </v-col>
            <v-col cols="12" md="6" class="d-flex align-center">
              <div class="mr-auto">
                <div class="text-subtitle-2">每日自动幸运签到</div>
                <div class="text-caption text-medium-emphasis">自动抽取幸运签到奖励，结果以通知为准</div>
              </div>
              <v-switch v-model="config.juying_luck_enabled" color="primary" hide-details density="compact" />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field v-model.number="config.juying_checkin_hour" type="number" min="0" max="23" label="签到时间（点）" variant="outlined" density="compact" hide-details hint="每天到达该小时后自动执行一次（0-23）" persistent-hint />
            </v-col>
            <v-col cols="12" md="6" class="d-flex align-center">
              <v-btn size="small" variant="outlined" prepend-icon="mdi-calendar-check" :loading="checkinLoading" @click="checkinNow">立即签到</v-btn>
            </v-col>
          </v-row>
        </v-window-item>
      </v-window>
    </v-card>

    <!-- 底部操作栏：保存全部配置并关闭（与 MoviePilot 标准插件配置一致） -->
    <div class="tg115-footer mt-4">
      <v-chip size="small" variant="tonal" color="primary" prepend-icon="mdi-tag-outline">v{{ CONFIG_VERSION }}</v-chip>
      <span class="text-caption text-medium-emphasis d-none d-sm-inline">保存将应用全部配置并关闭设置界面</span>
      <v-spacer />
      <v-btn variant="text" color="grey" @click="emit('close')">取消</v-btn>
      <v-btn color="primary" variant="flat" :loading="saving" min-width="128" prepend-icon="mdi-content-save" @click="saveAndClose">保存并关闭</v-btn>
    </div>

    <!-- 批量导入弹窗 -->
    <v-dialog v-model="importDialog" max-width="640">
      <v-card rounded="lg">
        <v-card-title class="d-flex align-center px-4 py-3">
          <v-icon icon="mdi-import" class="mr-2" />批量导入频道
        </v-card-title>
        <v-divider />
        <v-card-text class="px-4 py-4">
          <v-textarea
            v-model="importJson"
            label="粘贴 JSON 格式的频道数据"
            variant="outlined"
            rows="8"
            auto-grow
            placeholder='[{"name":"电影站","id":"@movie_115","enabled":true}]'
            hint='支持格式：[{"name":"频道1","id":"@xxx"}] 或直接 ["@xxx","@yyy"]'
            persistent-hint
          />
        </v-card-text>
        <v-divider />
        <v-card-actions class="px-4 py-3">
          <v-spacer />
          <v-btn variant="text" @click="importDialog = false">取消</v-btn>
          <v-btn color="primary" variant="flat" :loading="saving" @click="confirmImport">确认导入</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- 导出频道弹窗 -->
    <v-dialog v-model="exportDialog" max-width="640">
      <v-card rounded="lg">
        <v-card-title class="d-flex align-center px-4 py-3">
          <v-icon icon="mdi-export" class="mr-2" />导出频道（{{ channels.length }} 个）
        </v-card-title>
        <v-divider />
        <v-card-text class="px-4 py-4">
          <v-textarea
            v-model="exportJson"
            label="频道 JSON（与批量导入格式一致，可直接粘贴回导入）"
            variant="outlined"
            rows="8"
            auto-grow
            readonly
            hide-details
          />
        </v-card-text>
        <v-divider />
        <v-card-actions class="px-4 py-3">
          <v-btn variant="text" prepend-icon="mdi-download" @click="downloadExport">下载 .json</v-btn>
          <v-spacer />
          <v-btn variant="text" @click="exportDialog = false">关闭</v-btn>
          <v-btn color="primary" variant="flat" prepend-icon="mdi-content-copy" @click="copyExport">复制</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- 删除确认弹窗 -->
    <v-dialog v-model="deleteDialog" max-width="420">
      <v-card rounded="lg">
        <v-card-title class="d-flex align-center px-4 py-3">
          <v-icon icon="mdi-trash-can-outline" color="error" class="mr-2" />确认删除
        </v-card-title>
        <v-divider />
        <v-card-text class="text-body-2 pt-4">
          确定要永久删除频道「<strong>{{ pendingDelete !== null ? channels[pendingDelete]?.name : '' }}</strong>」吗？此操作不可撤销。
        </v-card-text>
        <v-divider />
        <v-card-actions class="px-4 py-3">
          <v-spacer />
          <v-btn variant="text" @click="deleteDialog = false">取消</v-btn>
          <v-btn color="error" variant="flat" @click="confirmDelete">确认删除</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- 115 扫码登录弹窗 -->
    <v-dialog v-model="qrDialog" max-width="420" @update:model-value="onQrDialogToggle">
      <v-card rounded="lg">
        <v-card-title class="d-flex align-center px-4 py-3">
          <v-icon icon="mdi-qrcode-scan" class="mr-2" />115 扫码登录
        </v-card-title>
        <v-divider />
        <v-card-text class="px-4 py-4 text-center">
          <v-select
            v-model="qrApp"
            :items="qrApps"
            item-title="title"
            item-value="value"
            label="登录端"
            density="compact"
            variant="outlined"
            hide-details
            class="mb-3 text-left"
            @update:model-value="refreshQrcode"
          />
          <div v-if="qrData.qrcode_url" class="d-flex justify-center mb-3">
            <img :src="qrData.qrcode_url" alt="115 二维码" style="max-width: 220px; width: 100%;" />
          </div>
          <div class="d-flex align-center justify-center">
            <v-progress-circular v-if="qrPolling" indeterminate size="18" width="2" class="mr-2" />
            <span class="text-body-2 text-medium-emphasis">{{ qrMsg || '请使用 115 客户端扫码' }}</span>
          </div>
        </v-card-text>
        <v-divider />
        <v-card-actions class="px-4 py-3">
          <v-btn variant="text" prepend-icon="mdi-refresh" @click="refreshQrcode">刷新二维码</v-btn>
          <v-spacer />
          <v-btn variant="text" @click="closeQrcode">关闭</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- 115 目录浏览弹窗 -->
    <v-dialog v-model="dirBrowserOpen" max-width="560">
      <v-card rounded="lg">
        <v-card-title class="d-flex align-center px-4 py-3">
          <v-icon icon="mdi-folder-open" class="mr-2" />选择 115 目录
        </v-card-title>
        <v-divider />
        <v-card-text class="px-2 py-2" style="max-height: 55vh; overflow-y: auto;">
          <div class="d-flex align-center px-2 py-1 flex-wrap">
            <v-btn variant="text" size="small" prepend-icon="mdi-home" @click="navigateRoot">根目录</v-btn>
            <template v-for="(p, i) in dirBrowserPath.slice(1)" :key="i">
              <v-icon size="small" class="mx-1">mdi-chevron-right</v-icon>
              <span class="text-caption">{{ p.name }}</span>
            </template>
            <v-spacer />
            <v-btn v-if="dirBrowserPath.length > 1" variant="text" size="small" prepend-icon="mdi-arrow-left" @click="navigateUp">上一级</v-btn>
          </div>
          <v-progress-circular v-if="dirBrowserLoading" indeterminate size="20" width="2" class="ma-4" />
          <v-list v-else density="compact" nav>
            <v-list-item v-for="d in dirBrowserDirs" :key="d.cid" @click="navigateInto(d.cid, d.name)">
              <template #prepend><v-icon icon="mdi-folder" color="amber-darken-2" /></template>
              <v-list-item-title>{{ d.name }}</v-list-item-title>
              <template #append>
                <v-btn size="small" variant="tonal" color="primary" @click.stop="selectDir(d.cid, dirBrowserPathStr + '/' + d.name)">选择</v-btn>
              </template>
            </v-list-item>
          </v-list>
          <div v-if="!dirBrowserLoading && !dirBrowserDirs.length" class="empty-state">无子目录</div>
        </v-card-text>
        <v-divider />
        <v-card-actions class="px-4 py-3">
          <span class="text-caption text-medium-emphasis text-truncate" style="max-width: 60%;">当前: {{ dirBrowserPathStr || '/' }}</span>
          <v-spacer />
          <v-btn variant="text" @click="dirBrowserOpen = false">取消</v-btn>
          <v-btn color="primary" variant="flat" @click="selectCurrent">确认</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- 批量删除确认弹窗 -->
    <v-dialog v-model="batchDeleteDialog" max-width="420">
      <v-card rounded="lg">
        <v-card-title class="d-flex align-center px-4 py-3">
          <v-icon icon="mdi-delete-sweep" color="error" class="mr-2" />确认批量删除
        </v-card-title>
        <v-divider />
        <v-card-text class="text-body-2 pt-4">
          确定要删除选中的 <strong>{{ selectedChannels.length }}</strong> 个频道吗？此操作不可撤销。
        </v-card-text>
        <v-divider />
        <v-card-actions class="px-4 py-3">
          <v-spacer />
          <v-btn variant="text" @click="batchDeleteDialog = false">取消</v-btn>
          <v-btn color="error" variant="flat" @click="confirmBatchDelete">确认删除</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="snackModel" :color="snackColor" location="top right" timeout="2500">
      {{ snackText }}
    </v-snackbar>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { filterSearchResults, QUALITY_FILTERS, RESOURCE_FILTERS } from '../searchFilters.js'
import ManualSearch from './ManualSearch.vue'

const props = defineProps({
  pluginId: { type: String, default: 'TgSearch115' },
  api: { type: Object, default: null },
  initialConfig: { type: Object, default: null },
})
const emit = defineEmits(['save', 'close'])

const pluginBase = computed(() => `plugin/${props.pluginId || 'TgSearch115'}`)

// 配置界面显示的版本号（与 package.v2.json / plugin_version 保持一致）
const CONFIG_VERSION = '4.12.8'

// 默认配置结构（与后端 _default_config 一致）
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
}

const config = reactive({ ...DEFAULTS })
const channels = ref([])
const activeTab = ref('transfer')
const showSecrets = ref(false)
const saving = ref(false)
const periodOptions = [
  { title: '每 1 小时', value: 1 },
  { title: '每 2 小时', value: 2 },
  { title: '每 3 小时', value: 3 },
]
const tgConcurrencyOptions = [
  { title: '1（最保守）', value: 1 },
  { title: '2（推荐）', value: 2 },
  { title: '3', value: 3 },
]
const cooldownOptions = [
  { title: '5 分钟', value: 5 },
  { title: '10 分钟', value: 10 },
  { title: '15 分钟', value: 15 },
  { title: '30 分钟', value: 30 },
  { title: '60 分钟', value: 60 },
]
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
]

const newName = ref('')
const newId = ref('')
const importDialog = ref(false)
const importJson = ref('')
const exportDialog = ref(false)
const exportJson = ref('')
const deleteDialog = ref(false)
const pendingDelete = ref(null)
const channelSelectMode = ref(false)
const selectedChannels = ref([])
const batchDeleteDialog = ref(false)

// 115 扫码登录
const qrDialog = ref(false)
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
]
const qrApp = ref('web')

// 手动转存 / 手动搜索
const transferUrl = ref('')
const transferTarget = ref('')
const transferLoading = ref(false)
const transferResult = ref(null)
const searchKeyword = ref('')
const searchSource = ref('all')
const resourceFilter = ref('all')
const qualityFilter = ref('all')
const searchLoading = ref(false)
const searchResults = ref([])
const filteredSearchResults = computed(() => filterSearchResults(
  searchResults.value,
  resourceFilter.value,
  qualityFilter.value,
))
const searched = ref(false)
const displayLimit = ref(3)
const transferringIndex = ref(-1)  // 正在转存的结果索引（-1=无）
// 观影连通检查
/* 预算仅提供预设档位，避免误填过小/过大值 */
const budgetOptions = [
  { title: '自动（推荐）', value: 0 },
  { title: '150 秒', value: 150 },
  { title: '240 秒', value: 240 },
  { title: '300 秒', value: 300 },
]

const siteChecking = ref(false)
const offlineChecking = ref(false)
const pansouChecking = ref(false)
const checkinLoading = ref(false)
// 115 目录查询/浏览
const dirInfoName = ref('')
const dirBrowserOpen = ref(false)
const dirBrowserCid = ref('0')
const dirBrowserParent = ref('0')
const dirBrowserDirs = ref([])
const dirBrowserLoading = ref(false)
const dirBrowserPath = ref([{ cid: '0', name: '根目录' }])
const dirBrowserMode = ref('transfer')
const targetPathName = ref('')
let dirInfoTimer = null
let targetTimer = null
const dirBrowserPathStr = computed(() => {
  const parts = dirBrowserPath.value.slice(1).map((p) => p.name)
  return parts.length ? '/' + parts.join('/') : ''
})
const transferLabel = computed(() => `115 转存目录（留空用默认：${config.p115_target || '/'}；也可填 cid）`)
const qrData = reactive({ uid: '', time: '', sign: '', qrcode_url: '', app: 'web' })
const qrMsg = ref('')
const qrPolling = ref(false)
let qrTimer = null

const snackModel = ref(false)
const snackText = ref('')
const snackColor = ref('success')
function snack(text, color = 'success') {
  snackText.value = text
  snackColor.value = color
  snackModel.value = true
}

function clampInteger(value, min, max, fallback) {
  const number = Number.parseInt(value, 10)
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback
}

// 115 登录态：客户端按 Cookie 是否含 UID/CID/SEID 判定（与后端 validate_cookie 一致）
const loginOk = computed(() => {
  const c = String(config.p115_cookie || '')
  return c.length > 0 && ['UID', 'CID', 'SEID'].every((k) => c.includes(k + '='))
})

// Cookie 实测有效性（点「验证」按钮调 /verify_cookie 真实验证；null=未验证）
const verifyLoading = ref(false)
const cookieVerified = ref(null)
const loginStatusText = computed(() => {
  if (!loginOk.value) return '未登录'
  if (cookieVerified.value === true) return '已验证'
  if (cookieVerified.value === false) return 'Cookie已失效'
  return '已登录'
})
const loginStatusColor = computed(() => {
  if (!loginOk.value) return 'grey'
  if (cookieVerified.value === false) return 'error'
  return 'success'
})
const loginStatusIcon = computed(() => {
  if (!loginOk.value) return 'mdi-alert-circle-outline'
  if (cookieVerified.value === false) return 'mdi-alert-circle'
  return 'mdi-check-circle'
})

/* --------------------------- API 调用（兼容 MP 响应封装） --------------------------- */
// MP 的 api.get 可能返回裸数据，也可能包成 {code, success, data, message}，统一兼容。
async function apiGet(path) {
  if (!props.api?.get) return null
  try {
    const res = await props.api.get(`${pluginBase.value}${path}`)
    if (res && typeof res === 'object' && 'data' in res && ('success' in res || 'code' in res)) return res.data
    return res
  } catch (e) {
    const detail = e?.response?.data?.message || e?.message || e
    snack('请求失败：' + detail, 'error')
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
    ])
    return { success: res?.success === true || res?.code === 0, message: res?.message || '' }
  } catch (e) {
    return { success: false, message: String(e?.message || e) }
  }
}

/* --------------------------- 配置装载 --------------------------- */
function applyConfig(cfg) {
  if (!cfg || typeof cfg !== 'object') return
  Object.keys(DEFAULTS).forEach((k) => {
    if (cfg[k] !== undefined) config[k] = cfg[k]
  })
  const list = Array.isArray(cfg.tg_channels) ? cfg.tg_channels : []
  channels.value = list.map((c, i) => ({
    uid: c.uid ?? i + 1,
    name: c.name || c.id || c.link || '',
    id: c.id || c.link || c.channel || '',
    enabled: c.enabled !== false,
  }))
}

onMounted(async () => {
  await loadConfig()
  loadAuthStatus()
  // 每天只验证一次 Cookie（防止频繁验证触发 115 风控）
  if (loginOk.value) {
    try {
      const last = localStorage.getItem('tg115_last_verify')
      const today = new Date().toDateString()
      if (last !== today) {
        verifyCookie()
        localStorage.setItem('tg115_last_verify', today)
      }
    } catch (e) { verifyCookie() }
  }
  // 恢复上次搜索记录
  try {
    const saved = JSON.parse(localStorage.getItem('tg115_last_search') || 'null')
    if (saved && saved.results && saved.results.length) {
      searchKeyword.value = saved.kw || ''
      searchResults.value = saved.results
      searched.value = true
    }
  } catch (e) {}
})

async function loadConfig() {
  const data = await apiGet('/config/get')
  if (data) applyConfig(data)
  cookieVerified.value = null
}

/* 清空 115 Cookie 并立即保存（用于清掉残留/无效值） */
function clearCookie() {
  config.p115_cookie = ''
  snack('Cookie 已清空，正在保存…')
  saveAll()
}

async function verifyCookie() {
  verifyLoading.value = true
  const res = await apiGet('/verify_cookie')
  verifyLoading.value = false
  if (res && res.success) {
    cookieVerified.value = res.valid
    snack(res.message, res.valid ? 'success' : 'error')
  } else {
    cookieVerified.value = false
    snack((res && res.message) || '验证失败', 'error')
  }
}

/* --------------------------- 115 扫码登录 --------------------------- */
async function openQrcode() {
  qrDialog.value = true
  await refreshQrcode()
}
async function refreshQrcode() {
  stopQrPoll()
  qrMsg.value = '正在获取二维码…'
  qrData.qrcode_url = ''
  const res = await apiGet(`/qrcode/get?app=${encodeURIComponent(qrApp.value)}`)
  if (res && res.success) {
    qrData.uid = res.uid
    qrData.time = res.time
    qrData.sign = res.sign
    qrData.app = res.app
    qrData.qrcode_url = res.qrcode_url
    qrMsg.value = '请使用 115 客户端扫码'
    startQrPoll()
  } else {
    qrMsg.value = (res && res.message) || '获取二维码失败'
  }
}
function startQrPoll() {
  stopQrPoll()
  qrPolling.value = true
  const poll = async () => {
    if (!qrDialog.value || !qrData.uid) {
      stopQrPoll()
      return
    }
    const res = await apiGet(
      `/qrcode/status?uid=${encodeURIComponent(qrData.uid)}&time=${encodeURIComponent(qrData.time)}`
      + `&sign=${encodeURIComponent(qrData.sign)}&app=${encodeURIComponent(qrData.app)}`,
    )
    if (!res) {
      qrTimer = setTimeout(poll, 3000)
      return
    }
    qrMsg.value = res.msg || ''
    if (res.login_ok) {
      stopQrPoll()
      snack('115 扫码登录成功')
      qrDialog.value = false
      await loadConfig()
      return
    }
    if (res.status < 0) {
      // 过期 / 取消，停止轮询，用户可点「刷新二维码」
      stopQrPoll()
      return
    }
    qrTimer = setTimeout(poll, 2000)
  }
  qrTimer = setTimeout(poll, 1500)
}
function stopQrPoll() {
  qrPolling.value = false
  if (qrTimer) {
    clearTimeout(qrTimer)
    qrTimer = null
  }
}
function closeQrcode() {
  stopQrPoll()
  qrDialog.value = false
}
function onQrDialogToggle(v) {
  if (!v) stopQrPoll()
}

/* --------------------------- 手动转存 / 手动搜索 --------------------------- */
async function doTransfer() {
  const url = (transferUrl.value || '').trim()
  if (!url) { snack('请输入 115 分享链接', 'warning'); return }
  transferLoading.value = true
  transferResult.value = null
  const target = (transferTarget.value || '').trim()
  const res = await apiGet(`/transfer?share_url=${encodeURIComponent(url)}&target=${encodeURIComponent(target)}`)
  transferLoading.value = false
  if (res) {
    transferResult.value = res
    snack(res.message || (res.success ? '转存成功' : '转存失败'), res.success ? 'success' : 'error')
  } else {
    transferResult.value = { success: false, message: '转存请求失败' }
  }
}
async function transferFromSearch(result, index) {
  transferringIndex.value = index
  if (result?.pan_type === 'magnet') {
    const res = await apiPost('/magnet/offline', {
      magnet: result.share_url,
      title: result.display_name || result.title || '',
    })
    snack(res.message || (res.success ? '已创建 115 离线任务' : '提交失败'), res.success ? 'success' : 'error')
  } else {
    transferUrl.value = result?.share_url || ''
    await doTransfer()
  }
  transferringIndex.value = -1
}
// 网盘类型展示
function panColor(pt) {
  return { '115': 'success', quark: 'info', baidu: 'error', aliyun: 'warning', xunlei: 'secondary', cloud189: 'primary', uc: 'accent', magnet: 'deep-purple' }[pt] || 'grey'
}
function panLabel(pt) {
  return { '115': '115', quark: '夸克', baidu: '百度', aliyun: '阿里', xunlei: '迅雷', cloud189: '天翼', uc: 'UC', magnet: '磁力', other: '其他' }[pt] || pt
}
function copyLink(r) {
  const text = r.share_url + (r.receive_code ? `\n提取码: ${r.receive_code}` : '')
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text)
  snack('已复制链接' + (r.receive_code ? '与提取码' : ''))
}
/* ---------------- 登录状态卡（观影/聚影，PanSou 风格） ---------------- */
const siteStatus = ref(null)
const juyingStatus = ref(null)
const authStatusLoading = ref(false)

async function loadAuthStatus() {
  authStatusLoading.value = true
  const res = await apiGet('/auth_status').catch(() => null)
  authStatusLoading.value = false
  if (res && res.site) siteStatus.value = res.site
  if (res && res.juying) juyingStatus.value = res.juying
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
  const lines = [{ k: '方式', v: s.mode }]
  if (s.logged_in === true) lines.push({ k: '状态', v: '已登录', ok: true })
  else if (s.logged_in === false) lines.push({ k: '状态', v: '未登录（保存配置或点测试连通后登录）', bad: true })
  if (s.username) lines.push({ k: '用户名', v: s.username })
  lines.push({ k: '登录时间', v: fmtLoginTime(s.last_login_at) })
  lines.push({ k: '有效期', v: s.expires_days ? `约 ${s.expires_days} 天（掉线自动重登）` : '长期有效（掉线自动重登）' })
  return lines
}

function statusCardColor(s) {
  if (!s || !s.mode) return 'grey'
  if (s.logged_in === true) return 'success'
  if (s.logged_in === false) return 'error'
  return 'primary'
}

async function checkSite() {
  const user = (config.site_username || '').trim()
  const pwd = (config.site_password || '').trim()
  const auth = (config.site_app_auth || '').trim()
  if (!(user && pwd) && !auth) {
    snack('请先填观影用户名和密码（或可选的 app_auth）', 'warning')
    return
  }
  siteChecking.value = true
  // 直接传当前输入的 账号密码/app_auth + 域名 测试，不保存、不涉及 115；
  // 凭据走 POST 请求体，不进 URL（与 check_juying 一致）
  const res = await apiPost('/check_site', {
    username: user,
    password: pwd,
    app_auth: auth,
    site_domain: (config.site_domain || '').trim(),
  })
  siteChecking.value = false
  snack((res && res.message) || '检查失败', (res && res.success) ? 'success' : 'error')
  if (res && res.success) loadAuthStatus()
}
async function check115Offline() {
  if (!(config.p115_cookie || '').trim()) {
    snack('请先扫码登录并保存 115 Cookie', 'warning')
    return
  }
  offlineChecking.value = true
  const res = await apiGet('/check_115_offline')
  offlineChecking.value = false
  const suffix = res?.success ? `；任务数 ${res.task_count || 0}` : ''
  snack((res?.message || '检查失败') + suffix, res?.success ? 'success' : 'error')
}
async function checkJuying() {
  const aid = (config.juying_app_id || '').trim()
  const akey = (config.juying_api_key || '').trim()
  const pkey = (config.juying_personal_key || '').trim()
  const user = (config.juying_username || '').trim()
  const pwd = (config.juying_password || '').trim()
  if (!(pkey || (aid && akey) || (user && pwd))) {
    snack('请先填个人 API Key、AppID+API Key 或 聚影用户名+密码（任选其一）', 'warning')
    return
  }
  juyingChecking.value = true
  snack('正在检测聚影连接（站点响应慢时最长约 40 秒）…', 'info')
  const res = await apiPost('/check_juying', {
    app_id: aid,
    api_key: akey,
    personal_key: pkey,
    username: user,
    password: pwd,
    domain: (config.juying_domain || '').trim(),
  })
  juyingChecking.value = false
  snack((res && res.message) || '检查失败', (res && res.success) ? 'success' : 'error')
  if (res && res.success) loadAuthStatus()
}
async function checkinNow() {
  if (!(config.juying_checkin_enabled || config.juying_luck_enabled)) {
    snack('请先启用普通/幸运签到开关', 'warning')
    return
  }
  checkinLoading.value = true
  const res = await apiPost('/checkin_juying', {})
  checkinLoading.value = false
  snack((res && res.message) || '签到请求失败', (res && res.success) ? 'success' : 'error')
}
async function checkPanSou() {
  const url = (config.pansou_url || '').trim()
  if (!url) { snack('请先填写 PanSou 地址', 'warning'); return }
  pansouChecking.value = true
  const query = `/check_pansou?base_url=${encodeURIComponent(url)}`
  const res = await apiGet(query)
  pansouChecking.value = false
  snack((res && res.message) || '检查失败', (res && res.success) ? 'success' : 'error')
}
async function doSearch() {
  const kw = (searchKeyword.value || '').trim()
  if (!kw) { snack('请输入搜索关键字', 'warning'); return }
  searchLoading.value = true
  searched.value = true
  searchResults.value = []
  const res = await apiGet(`/search?keyword=${encodeURIComponent(kw)}&source=${searchSource.value}`)
  searchLoading.value = false
  if (res && res.success) {
    searchResults.value = res.results || []
    snack(res.warning || res.message || `找到 ${searchResults.value.length} 条`, res.warning ? 'warning' : 'success')
    try { localStorage.setItem('tg115_last_search', JSON.stringify({ kw: kw, results: searchResults.value })) } catch (e) {}
  } else {
    snack((res && res.message) || '搜索失败', 'error')
  }
  displayLimit.value = 3
}
function loadMoreResults() {
  displayLimit.value += 10
}

/* --------------------------- 115 目录查询 / 浏览 --------------------------- */
function onTransferTargetChange() {
  clearTimeout(dirInfoTimer)
  dirInfoTimer = setTimeout(async () => {
    const c = (transferTarget.value || '').trim()
    dirInfoName.value = ''
    if (!/^\d+$/.test(c)) return
    const res = await apiGet(`/dir_info?cid=${encodeURIComponent(c)}`)
    if (res && res.success) dirInfoName.value = res.name
  }, 500)
}
function onTargetChange() {
  clearTimeout(targetTimer)
  targetTimer = setTimeout(async () => {
    const c = String(config.p115_target || '').trim()
    if (!/^\d+$/.test(c)) { targetPathName.value = ''; return }
    const res = await apiGet(`/dir_info?cid=${encodeURIComponent(c)}`)
    targetPathName.value = res && res.success ? res.name : ''
  }, 500)
}
async function openDirBrowser(mode = 'transfer') {
  dirBrowserMode.value = mode
  dirBrowserPath.value = [{ cid: '0', name: '根目录' }]
  dirBrowserOpen.value = true
  await loadDirs('0')
}
async function loadDirs(cid) {
  dirBrowserCid.value = cid
  dirBrowserLoading.value = true
  dirBrowserDirs.value = []
  const res = await apiGet(`/dirs?cid=${encodeURIComponent(cid)}`)
  dirBrowserLoading.value = false
  if (res && res.success) dirBrowserDirs.value = res.dirs || []
  else snack((res && res.message) || '获取目录失败', 'error')
}
async function navigateInto(cid, name) {
  dirBrowserPath.value.push({ cid, name })
  await loadDirs(cid)
}
async function navigateUp() {
  if (dirBrowserPath.value.length > 1) dirBrowserPath.value.pop()
  const cur = dirBrowserPath.value[dirBrowserPath.value.length - 1]
  await loadDirs(cur.cid)
}
async function navigateRoot() {
  dirBrowserPath.value = [{ cid: '0', name: '根目录' }]
  await loadDirs('0')
}
function selectDir(cid, path) {
  if (dirBrowserMode.value === 'transfer') {
    transferTarget.value = cid
    dirInfoName.value = path
  } else {
    config.p115_target = cid
    targetPathName.value = path
  }
  dirBrowserOpen.value = false
}
function selectCurrent() {
  const cur = dirBrowserPath.value[dirBrowserPath.value.length - 1]
  selectDir(cur.cid, dirBrowserPathStr.value)
}

/* --------------------------- 保存 --------------------------- */
async function saveAll(showMessage = true) {
  saving.value = true
  config.tg_search_enabled = config.tg_search_enabled === true
  config.magnet_failover_enabled = config.magnet_failover_enabled === true
  config.magnet_max_attempts = clampInteger(config.magnet_max_attempts, 1, 10, DEFAULTS.magnet_max_attempts)
  config.magnet_download_wait_minutes = clampInteger(config.magnet_download_wait_minutes, 1, 180, DEFAULTS.magnet_download_wait_minutes)
  config.magnet_queue_timeout_hours = clampInteger(config.magnet_queue_timeout_hours, 1, 48, DEFAULTS.magnet_queue_timeout_hours)
  config.magnet_cancel_failover = config.magnet_cancel_failover === true
  config.magnet_rotation_unknown_timeout_minutes = clampInteger(config.magnet_rotation_unknown_timeout_minutes, 1, 1440, DEFAULTS.magnet_rotation_unknown_timeout_minutes)
  config.magnet_fallback_enabled = config.magnet_fallback_enabled === true
  config.tg_channels = channels.value.map(({ name, id, enabled }) => ({ name, id, enabled }))
  const res = await apiPost('/config/save', { ...config })
  saving.value = false
  if (res.success) {
    if (showMessage) snack(res.message || '配置已保存并生效')
    emit('save', { ...config })
    return true
  } else {
    snack(res.message || '保存失败', 'error')
    return false
  }
}

/* 保存全部配置并关闭设置界面 */
async function saveAndClose() {
  const ok = await saveAll(false)
  if (ok) emit('close')
}

/* --------------------------- 频道增删导入 --------------------------- */
let _uid = 1000
function addChannel() {
  const id = (newId.value || '').trim()
  if (!id) {
    snack('请填写频道 ID / 链接', 'warning')
    return
  }
  // 查重：频道 ID 已存在则拒绝
  const normalized = id.replace(/^@/, '').toLowerCase().trim()
  for (const ch of channels.value) {
    const existing = (ch.id || '').replace(/^@/, '').toLowerCase().trim()
    if (existing === normalized) {
      snack('该频道已存在，不可重复添加', 'warning')
      return
    }
  }
  channels.value.push({ uid: ++_uid, name: (newName.value || '').trim() || id, id, enabled: true })
  newName.value = ''
  newId.value = ''
  snack('频道已添加，正在保存…')
  saveAll()
}
function openDelete(i) {
  pendingDelete.value = i
  deleteDialog.value = true
}
function toggleChannelSelect(i) {
  const idx = selectedChannels.value.indexOf(i)
  if (idx >= 0) {
    selectedChannels.value.splice(idx, 1)
  } else {
    selectedChannels.value.push(i)
  }
}
function toggleSelectAll() {
  if (selectedChannels.value.length === channels.value.length) {
    selectedChannels.value = []
  } else {
    selectedChannels.value = channels.value.map((_, i) => i)
  }
}
function openBatchDelete() {
  if (!selectedChannels.value.length) {
    snack('请先选择要删除的频道', 'warning')
    return
  }
  batchDeleteDialog.value = true
}
function confirmBatchDelete() {
  // 从大到小排序删除，避免索引偏移
  const sorted = [...selectedChannels.value].sort((a, b) => b - a)
  for (const i of sorted) {
    channels.value.splice(i, 1)
  }
  selectedChannels.value = []
  channelSelectMode.value = false
  batchDeleteDialog.value = false
  snack(`已删除 ${sorted.length} 个频道，正在保存...`)
  saveAll()
}
function enterSelectMode() {
  channelSelectMode.value = true
  selectedChannels.value = []
}
function exitSelectMode() {
  channelSelectMode.value = false
  selectedChannels.value = []
}

function confirmDelete() {
  const i = pendingDelete.value
  if (i !== null) {
    const removed = channels.value.splice(i, 1)[0]
    snack(`已删除「${removed?.name || '频道'}」`, 'info')
  }
  deleteDialog.value = false
  pendingDelete.value = null
  saveAll()
}
function openImport() {
  importJson.value = ''
  importDialog.value = true
}
function openExport() {
  // 导出格式与 confirmImport 的解析完全兼容：[{ name, id, enabled }]
  const data = channels.value.map(ch => ({
    name: String(ch.name || ch.id || '').trim(),
    id: String(ch.id || '').trim(),
    enabled: ch.enabled !== false,
  }))
  exportJson.value = JSON.stringify(data, null, 2)
  exportDialog.value = true
}
async function copyExport() {
  const text = exportJson.value || ''
  if (!text) return
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
    } else {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    snack(`已复制 ${channels.length} 个频道到剪贴板`, 'success')
  } catch (e) {
    snack('复制失败，请手动选择文本复制', 'warning')
  }
}
function downloadExport() {
  const text = exportJson.value || ''
  if (!text) return
  try {
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'tg115_channels.json'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch (e) {
    snack('下载失败，请使用复制功能', 'warning')
  }
}
function confirmImport() {
  let data
  try {
    data = JSON.parse(importJson.value || '[]')
  } catch (e) {
    snack('JSON 解析失败：' + e.message, 'error')
    return
  }
  if (!Array.isArray(data)) {
    snack('内容需为 JSON 数组', 'error')
    return
  }
  const parsed = []
  for (const d of data) {
    if (typeof d === 'string') {
      if (d.trim()) parsed.push({ uid: ++_uid, name: d.trim(), id: d.trim(), enabled: true })
      continue
    }
    if (d && typeof d === 'object') {
      const id = String(d.id || d.link || d.channel || '').trim()
      if (!id) continue
      parsed.push({ uid: ++_uid, name: String(d.name || id).trim(), id, enabled: d.enabled !== false })
    }
  }
  if (!parsed.length) {
    snack('未解析到有效频道', 'warning')
    return
  }
  // 查重：只导入不重复的
  const existingIds = new Set(channels.value.map(ch => (ch.id || '').replace(/^@/, '').toLowerCase().trim()))
  const unique = parsed.filter(p => {
    const norm = (p.id || '').replace(/^@/, '').toLowerCase().trim()
    if (existingIds.has(norm)) return false
    existingIds.add(norm)
    return true
  })
  const skipped = parsed.length - unique.length
  channels.value.push(...unique)
  importDialog.value = false
  snack(`已导入 ${unique.length} 个频道` + (skipped ? `（跳过 ${skipped} 个重复）` : '') + '，正在保存…')
  saveAll()
}
</script>

<style scoped>
.tg115-config {
  max-width: 960px;
  margin: 0 auto;
}
.tg115-card {
  background-color: rgb(var(--v-theme-surface));
  border-color: rgba(var(--v-theme-on-surface), 0.12);
}
.section-label {
  font-size: 0.8125rem;
  font-weight: 600;
  color: rgba(var(--v-theme-on-surface), 0.7);
}
.auth-status-card {
  border: 1px solid rgba(var(--v-theme-on-surface), 0.14);
  border-radius: 10px;
  padding: 10px 12px;
  background-color: rgba(var(--v-theme-on-surface), 0.03);
}
.auth-status-card .text-caption > div + div {
  margin-top: 2px;
}
.tg115-footer {
  position: sticky;
  bottom: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  background-color: rgb(var(--v-theme-surface));
  border: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  border-radius: 12px;
  box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.08);
}
.config-section-title {
  font-size: 0.875rem;
  font-weight: 700;
  color: rgba(var(--v-theme-on-surface), 0.82);
  padding-top: 8px;
}
.config-grid :deep(.v-field) {
  min-height: 40px;
}
.config-switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 56px;
}
.config-field-copy {
  min-width: 0;
  overflow-wrap: anywhere;
}
.config-switch-row :deep(.v-switch) {
  flex: 0 0 auto;
}
.add-card {
  background-color: rgba(var(--v-theme-primary), 0.06);
}
.channel-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.channel-item {
  background-color: rgb(var(--v-theme-surface));
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}
.channel-selected {
  border-color: rgb(var(--v-theme-error)) !important;
  background-color: rgba(var(--v-theme-error), 0.05);
}
.channel-item:hover {
  border-color: rgb(var(--v-theme-primary));
  box-shadow: 0 2px 10px rgba(var(--v-theme-on-surface), 0.08);
}
.channel-meta {
  min-width: 0;
  flex: 1 1 auto;
}
.empty-state {
  text-align: center;
  padding: 36px 16px;
  color: rgba(var(--v-theme-on-surface), 0.45);
}
.filter-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.filter-label {
  flex: 0 0 32px;
  font-size: 0.75rem;
  color: rgba(var(--v-theme-on-surface), 0.62);
}
.filter-toggle {
  max-width: calc(100% - 40px);
  overflow-x: auto;
}
</style>
