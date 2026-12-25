# TG搜索115（TgSearch115）

MoviePilot 影视资源聚合搜索插件：同时搜索 **Telegram 频道 / 观影 / PanSou / 聚影** 四个来源，候选资源经 MoviePilot 规则与媒体身份（TMDB ID）严格确认后，自动提交 **115 网盘离线下载**（磁力/直链），并等待 MoviePilot 整理入库。

> 支持 MoviePilot V2 与 V3，同一份功能、两套宿主适配（`plugins.v2` + `package.v2.json` / `plugins.v3` + `package.v3.json`）。

## 功能特性

- **四来源聚合搜索**：来源并发（手动）/ 预算调度（订阅）、来源熔断与健康统计、TTL 结果缓存
- **观影**：网站账号密码登录，Cookie 失效自动重登，自动 PoW 验证；开发者 Cookie 仅作可选降级
- **聚影**：网站账号密码方式（无需申请开发者 API），登录态自动重登；站点隐藏资源自动换取真实分享链接与提取码，115 网盘优先
- **订阅自动搜索**：按订阅自动触发，媒体身份确认、季号匹配、规则过滤、115 磁力离线下载、通知推送
- **聚影每日自动签到**：普通签到 / 幸运签到（站点规则每天二选一），可配置签到时间，结果通知推送
- **115 扫码登录**：Cookie 管理、离线下载任务、目标目录转存
- **登录状态卡**：观影/聚影的登录方式、账号、最近登录时间、有效期一目了然
- **历史版本安装**：每次发版自动打包 GitHub Release，插件详情页可安装任意旧版本

## 安装

1. MoviePilot → 插件 → 插件市场，添加本仓库：
   - `https://github.com/kkswl/kaka-tg/`
2. 找到「TG搜索115（TgSearch115）」安装
   - V2 宿主安装 v4.x；V3 宿主安装 v5.x
3. 安装后在插件设置中配置（见下文）

<details>
<summary>手动安装（插件市场不可用时）</summary>

从 [Releases](https://github.com/kkswl/kaka-tg/releases) 下载对应版本 zip（如 `tgsearch115_v4.12.4.zip`），在 MoviePilot 插件页面手动上传安装。
</details>

## 配置教程

打开插件设置后按 Tab 分区配置，**右下角「保存并关闭」统一保存**。

### 1️⃣ 115 网盘（必配）

- 点「扫码登录」用 115 App 扫码，Cookie 自动保存
- 配置 **目标目录**（资源转存到 115 的哪个目录）

### 2️⃣ TG 频道

- 填写 Telegram 频道（`#频道名#` 格式，支持批量导入）
- 只用其他来源的话可以关闭 TG 搜索

### 3️⃣ 观影

- 填写观影网站的**用户名 + 密码**（推荐方式，掉线自动重登）
- `app_auth` Cookie 是可选降级方式，一般不用填
- 点「测试连通」验证：应显示"登录成功，延迟 XXX ms"

### 4️⃣ PanSou

- 填写你部署的 **PanSou 服务端地址**（如 `http://192.168.1.10:8000`）
- 搜索等待时间默认 60 秒（需大于服务端 `ASYNC_RESPONSE_TIMEOUT`）
- **只返回很少结果时**：检查 PanSou 服务端的站源/频道配置与缓存

#### PanSou 部署配置参考（实测可用）

```yaml
services:
  pansou:
    image: ghcr.io/fish2018/pansou-web:latest
    container_name: pansou-app
    labels:
      - "autoheal=true"
    ports:
      - "8888:80"
    environment:
      # 基础配置
      - DOMAIN=localhost
      - PANSOU_PORT=8888
      - PANSOU_HOST=0.0.0.0
      # 数据目录配置
      - CACHE_PATH=/app/data/cache
      - LOG_PATH=/app/data/logs
      # 代理配置
      - PROXY=socks5://192.168.1.15:20170
      # 超时设置：30 秒一次性返回完整结果（不是 300）
      # PanSou 会等所有插件跑完就立即返回，30 秒只是上限，跑完会提前返回
      # 千万不要设 300，会让请求挂在 Nginx 那里导致 504
      - ASYNC_RESPONSE_TIMEOUT=30
      # 插件配置（注意：不能写 export，否则变量不生效）
      - ENABLED_PLUGINS=hunhepan,jikepan,panwiki,pansearch,panta,qupansou,hdr4k,pan666,susu,thepiratebay,wanou,xuexizhinan,panyq,zhizhen,labi,muou,ouge,shandian,duoduo,huban,cyg,erxiao,miaoso,fox4k,pianku,clmao,wuji,cldi,xiaozhang,libvio,leijing,xb6v,xys,ddys,hdmoli,yuhuage,u3c3,javdb,clxiong,jutoushe,sdso,xiaoji,xdyh,haisou,bixin,djgou,nyaa,xinjuc,aikanzy,qupanshe,xdpan,discourse,yunsou,qqpd,ahhhhfs,nsgame,gying,quark4k,quarksoo,sousou,ash,weibo,feikuai,kkmao,alupan,ypfxw,mikuclub,daishudj,dyyj,meitizy,jsnoteclub,mizixing,lou1,yiove,zxzj,qingying,kkv,yulinshufa,duanjuw,jupansou,lingjisp,quarktv,dyyjpro,gaoqing888,panlian,panzun,qiwei,melost,yunso
      # Telegram 频道配置（注意：不能写 export，否则变量不生效）
      - CHANNELS=
      # 健康检查配置
      - HEALTH_CHECK_INTERVAL=30
      - HEALTH_CHECK_TIMEOUT=10
      - HEALTH_CHECK_RETRIES=3
    volumes:
      - ./data:/app/data
      - ./overrides/start.sh:/app/start.sh:ro
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "/app/healthcheck.sh"]
      interval: 30s
      timeout: 10s
      retries: 3
  autoheal:
    image: willfarrell/autoheal:latest
    container_name: pansou-autoheal
    restart: always
    environment:
      - AUTOHEAL_CONTAINER_LABEL=autoheal
      - AUTOHEAL_INTERVAL=30
      - AUTOHEAL_START_PERIOD=60
      - AUTOHEAL_DEFAULT_STOP_TIMEOUT=10
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
```

**部署要点：**

| 配置 | 说明 |
|---|---|
| `ASYNC_RESPONSE_TIMEOUT=30` | 插件「PanSou 搜索等待时间」需大于此值（默认 60 秒即可）；**切勿设 300**，会挂在网关导致 504 |
| `CHANNELS=`（留空） | 不聚合 TG 频道，资源全部来自网盘插件；磁力/115 类资源会因此偏少 |
| `PROXY` | 服务端出网代理，按实际环境填写，不需要可删掉整行 |
| 资源类型分布 | 该配置下聚合结果以**夸克/百度/阿里/UC**网盘为主，**115 与磁力通常较少甚至为 0** |

> **为什么订阅时 PanSou 显示 0 条？** 订阅自动搜索只召回 **115 网盘 + 磁力** 两种类型（插件只能把这两种自动转存/离线进 115，夸克/百度等链接无法自动处理）。若影片在盘搜聚合源里没有 115/磁力资源，就会显示 0 条——这是过滤行为，不是故障。手动搜索不限制类型，可看到全部网盘结果。

### 5️⃣ 聚影

- 填写聚影网站（jying.top）的**用户名 + 密码**（就是网页登录那套，无需开发者凭证）
- 点「测试连通」验证登录
- 可选开启**每日自动签到**：
  - 普通签到 / 幸运签到 **每天二选一**（站点规则）：开了普通，幸运会提示互斥（按成功处理）
  - 可配置签到时间（默认 9 点），支持「立即签到」手动触发
- 状态卡显示登录方式、账号、最近登录时间与有效期

### 6️⃣ 订阅搜索调优（可选）

| 配置 | 说明 |
|---|---|
| 订阅搜索总预算（秒） | 四个来源串行共享此预算。`0`=自动（PanSou 等待+90 秒）；来源多或站点慢时建议 **180-300** |
| PanSou 搜索等待时间 | 默认 60 秒 |
| 观影详情间隔 | 请求详情页的随机延迟，防爬 |

## 使用

### 手动搜索

插件页面 → 手动搜索 → 选搜索范围与资源类型 → 输入影片名（可带年份）→ 搜索。
结果按来源标注（TG/观影/PanSou/聚影），可复制链接、打开链接、直接转存 115。

### 订阅自动处理

在 MoviePilot 添加订阅后，插件按周期自动：搜索四来源 → 规则与媒体身份过滤 → 选最优资源 → 提交 115 磁力/直链离线下载 → 等待下载完成后由 MoviePilot 整理。每一步都有通知推送。

### 登录状态

插件设置内「观影 / 聚影」Tab 顶部各有登录状态卡（右上角可手动刷新）：
方式、状态（已登录/未登录）、用户名、最近登录时间、有效期。

## 常见问题（FAQ）

<details>
<summary><b>聚影手动/订阅搜索 0 条？</b></summary>

聚影站点（jying.top）响应**时段波动较大**：0 条多为站点慢导致请求超时。新版本会在来源状态显示具体原因（如"命中影片 X 部但未取到资源（站点响应慢）"）。**隔一两分钟再搜一次通常即可命中**；订阅路径下每轮都会自动重试。
</details>

<details>
<summary><b>PanSou 只返回 1-2 条？</b></summary>

插件侧无结果数限制（默认上限 100 条），结果少通常是 PanSou 服务端问题：检查站源/频道配置是否只启用了少数源、缓存是否正常，可在 PanSou 服务端手动重建缓存。
</details>

<details>
<summary><b>点「测试连通」没反应？</b></summary>

新版本点击后会立即提示"正在检测…"并在最长约 40 秒内返回结果（弹窗显示）。若仍无提示，请确认插件已更新到最新版并强制刷新浏览器（Ctrl+F5）。
</details>

<details>
<summary><b>聚影提示"用户名/邮箱或密码错误"？</b></summary>

确认在浏览器能用同组账号密码登录 www.jying.top（注意密码中的空格、大小写、全角字符）。登录成功后把完全一致的凭据填入插件。若浏览器也提示密码错误，走"忘记密码"重设。
</details>

<details>
<summary><b>怎么安装旧版本？</b></summary>

插件详情页的版本历史列表可点选任意历史版本安装（走 GitHub Release 的版本包）。
</details>

## 文档

- [变更历史（各版本迭代记录）](docs/CHANGELOG.md)
- [项目立项与迭代总结](项目立项与迭代总结.md)
- [MoviePilot V3 插件适配指南](https://github.com/jxxghp/MoviePilot-Plugins/blob/main/docs/V3_Plugin_Adaptation.md)

## 致谢

- [jxxghp/MoviePilot](https://github.com/jxxghp/MoviePilot) 与 [MoviePilot-Plugins](https://github.com/jxxghp/MoviePilot-Plugins)——插件框架与发布规范
- [fish2018/pansou](https://github.com/fish2018/pansou)——聚影网页登录流程参考
- [DDSRem-Dev/MoviePilot-Plugins](https://github.com/DDSRem-Dev/MoviePilot-Plugins)——插件 UI 交互参考

## 许可

本项目仅供学习与个人使用，请勿用于商业用途。使用本插件产生的任何行为与作者无关。
