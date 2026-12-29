# Proxy Config Hub

用一个 Sub-Store 组合管理节点，在 Mihomo 和 Loon 中复用业务菜单和分流偏好。增删节点改一次，AI、社交、下载等业务在每台设备上独立选线。

[准备节点](#在-sub-store-准备节点) · [Mihomo](#mihomo-接入) · [Loon](#loon-接入) · [日常选线](#日常怎么选) · [更新方法](#改完后更新哪里) · [自定义](#按自己的习惯修改)

## 我该用哪个链接？

| 使用场景                        | 交给客户端的内容                                    | 在哪里更新                   |
| ------------------------------- | --------------------------------------------------- | ---------------------------- |
| ClashBar 等 Mihomo 客户端，推荐 | Sub-Store 中 `Mihomo` 文件的私人分享链接            | 刷新完整配置                 |
| 由客户端本地复写                | `Main` 组合的 Mihomo 纯节点链接，加一份 `mihomo.js` | 刷新节点，脚本变更后重新应用 |
| Loon 首次使用                   | [公开主配置 `loon.lcf`](#loon-接入)                 | 在「配置管理」中导入并选用   |
| Loon 添加或更新节点             | `Main` 组合的 Loon 格式私人分享链接                 | 在「节点」中启用并刷新订阅   |

**已经拿到私人链接？** Mihomo 直接订阅完整配置。Loon 先导入公开主配置，再添加私人节点链接。两端都可以跳过脚本设置。

**只有机场订阅？** 先在 Sub-Store 建一个组合，再按所用客户端接入。公开成品里没有真实节点。私人分享链接可以直接读取节点，请像保管密码一样保管。

## 获取三个成品

表中的链接指向 `dist` 分支，跟随通过检查的最新构建更新。可以直接引用、下载，或从源码自行构建。

| 成品        | 放在哪里                                             | 公开链接                                                                                                                                                                  |
| ----------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rename.js` | Sub-Store 组合的最后一个脚本操作                     | [GitHub Raw](https://raw.githubusercontent.com/mianm12/proxy-config-hub/dist/rename.js) · [jsDelivr](https://cdn.jsdelivr.net/gh/mianm12/proxy-config-hub@dist/rename.js) |
| `mihomo.js` | Sub-Store 的 Mihomo 配置文件，或支持 JS 复写的客户端 | [GitHub Raw](https://raw.githubusercontent.com/mianm12/proxy-config-hub/dist/mihomo.js) · [jsDelivr](https://cdn.jsdelivr.net/gh/mianm12/proxy-config-hub@dist/mihomo.js) |
| `loon.lcf`  | Loon 主配置，导入后填入自己的节点链接                | [GitHub Raw](https://raw.githubusercontent.com/mianm12/proxy-config-hub/dist/loon.lcf) · [jsDelivr](https://cdn.jsdelivr.net/gh/mianm12/proxy-config-hub@dist/loon.lcf)   |

<details>
<summary>从源码构建和预览</summary>

使用 Node.js 24 或以上版本，在仓库根目录执行以下命令。

```sh
npm ci
npm run build
```

`dist/` 包含上表的三个成品。`preview/nodes.txt` 展示原名、导出名称、倍率和实际分组。`preview/mihomo.yaml` 由打包后的脚本和[模拟节点](tests/fixtures/nodes.yaml)生成，只供预览。

</details>

## 在 Sub-Store 准备节点

1. **单条订阅**。普通机场保留原名，可用「正则过滤」排除公告。若订阅内全是自建或全是落地节点，用「正则改名」匹配 `^\s*(.+)$`，分别替换为 `自建 $1` 或 `落地 $1`。已有标记可跳过。混合订阅只给对应节点加标记。
2. **组合订阅**。将需要的来源加入一个组合，下面以 `Main` 为例。把 `rename.js` 放在组合最后一个「脚本操作」，统一改名一次。
3. **核对预览**。检查地区、自建和落地是否正确。使用 Loon 时，分享 `Main` 组合，选择 Loon 格式并复制完整的私人节点链接。两端支持的节点协议可能不同。

| 原名                | 默认导出示例                | 用途                       |
| ------------------- | --------------------------- | -------------------------- |
| `香港 03 · 3x`      | `香港 03 A 3x`              | 来源 A，3 倍，可自动或手选 |
| `自建 BWH-东京-Pro` | `日本 东京 自建 01 BWH Pro` | 可直接一跳，也可作为中转   |
| `落地 DMIT-US-EB`   | `美国 落地 01 DMIT EB`      | 两跳的末端                 |

### 脚本放在哪里？

只用 Loon 时，在组合末尾引用 `rename.js` 即可。使用 Mihomo 时再按接入方式配置 `mihomo.js`。

- **通过 Sub-Store 内部引用**。在「文件管理」按需创建 `rename.js` 或 `mihomo.js`，远程来源填上表的 Raw 链接，也可以选本地来源粘贴脚本。脚本操作选择「远程链接」，填对应的 `/api/file/rename.js` 或 `/api/file/mihomo.js`。路径取决于文件内部名，只在同一实例内使用。
- **直接引用公开脚本**。在上述脚本操作里填表格中的 Raw 或 jsDelivr 地址。已有私有改动时，继续使用自己的副本。

### 从 V2 迁移

先保留旧组合和分享链接，另建一个组合试用新版。旧版 Pages 地址仍指向 V2。

1. 在新组合中把旧版 `Transit` 或用于中转的节点标为「自建」，把旧版 `Relay` 或用于第二跳的节点标为「落地」。新版 `Relay` 表示自建，`Exit` 表示落地。「家宽」「直连」只描述线路。
2. 将旧版 `rename.js` 和 `override.js` 一起换成上表的 `rename.js` 和 `mihomo.js`，移除旧版 `profile`、`subscriptionFallback` 等脚本参数。重命名只在组合末尾执行一次。
3. 预览节点，确认「自建」「中转」「落地」中的成员符合预期，再切换客户端。遇到问题可切回原来的配置。

## Mihomo 接入

每台设备选下面一种方式。完整配置已包含分组、分流和 DNS，再做一次本地复写可能导致结果异常。

### 方式一 · Sub-Store 生成完整配置

1. 在「文件管理」新建 Mihomo 配置文件，例如 `Mihomo`，将节点来源设为组合 `Main`。
2. 在该文件的脚本操作中引用 `/api/file/mihomo.js` 或上面的公开脚本地址。
3. 分享 `Mihomo` 文件，在 ClashBar 等客户端中用该私人链接添加配置。更新后应能看到「默认代理」「AI」「下载」等策略组。

### 方式二 · 客户端本地复写

把 `Main` 组合导出为带 `proxies` 的 Mihomo 纯节点订阅。在支持 JavaScript 复写的客户端绑定 `mihomo.js`，入口是同步的 `main(config)`。本地脚本可使用文件、粘贴内容或客户端支持的脚本 URL。

脚本从展开的独立节点生成整份配置，原有分流和 DNS 会被项目设置替代。若输入带有非空 `proxy-providers`、已有代理链、节点重名或缺少可用节点，脚本会提示并保留原输入。客户端可能接管端口、DNS 或 TUN，也可能重排 YAML。

TUN 默认关闭，按设备开启后使用自动路由和严格路由。内核保留 IPv6 连接能力，内置 DNS 默认只返回 IPv4，不读取系统 hosts。

## Loon 接入

**从 GitHub 导入主配置，从 Sub-Store 的 `Main` 组合获取节点。** `loon.lcf` 提供规则、策略组、DNS 和插件，公开文件中的示例订阅默认关闭。无需在 Sub-Store「文件管理」中另存 Loon 配置。

### 1. 导入主配置

在 Loon「配置管理」中选择「从 URL 导入」，粘贴下面的地址，保存后选用这份配置。已有配置时，给新配置另取名称，方便切回。

```text
https://raw.githubusercontent.com/mianm12/proxy-config-hub/dist/loon.lcf
```

也可以选择「从文件导入」，打开下载好的 `loon.lcf` 或本地构建的 `dist/loon.lcf`。源码里的 `config/native/loon.lcf` 是无业务分流的底稿，单独加载时默认拒绝流量。

<details>
<summary>可选的 Mac 命令行与 iOS 快捷导入</summary>

Mac 在 Loon「更多 → Loon CLI」安装工具并按需授权。以下命令以公开主配置为例。导入会下载、校验并保存，随后在配置管理中选用。[官方 CLI 指南](https://nsloon.app/blog/loon-cli/)

```sh
loon-cli profile import 'https://raw.githubusercontent.com/mianm12/proxy-config-hub/dist/loon.lcf' 'Main-new.lcf'
```

iOS 可用 [Loon URL Scheme](https://nsloon.app/docs/Scheme/)。把完整 HTTPS 地址编码一次，再接到 `loon://import?sub=` 后。`nodelist` 用于节点订阅。下面用示例域名演示两种入口。

```text
loon://import?sub=https%3A%2F%2Fexample.com%2Floon.lcf
loon://import?nodelist=https%3A%2F%2Fexample.com%2Fnodes
```

私人链接建议直接粘贴到 Loon，避免提交给在线编码工具或写入命令历史。

</details>

### 2. 添加或刷新节点

在「节点」中编辑示例订阅 `Main`，将示例地址替换为 [Sub-Store 组合的 Loon 节点链接](#在-sub-store-准备节点)，启用并刷新一次。如果列表里没有 `Main`，直接添加该订阅即可。确认节点已出现后，日常增删节点只需刷新这个订阅。

也可以直接编辑主配置的 `[Remote Proxy]` 段。用复制的完整私人链接替换下方示例网址，保留 `parser-enabled=false`，将 `enabled` 设为 `true`。两种方式任选一种，避免重复添加。

```ini
[Remote Proxy]
Main = https://example.com/download/collection/Main?target=Loon,parser-enabled=false,enabled=true
```

左侧的 `Main` 可以改名。保存后在「节点」中更新对应订阅。也可以添加其他订阅或本地节点。[节点筛选](https://nsloon.app/docs/Node/nodefilter/)按当前配置中所有可用节点的名称分组。自建和落地节点需保留相应标记，否则可能进入普通地区组和自动选择。测试节点建议放在独立配置中。[Loon 订阅参数](https://nsloon.app/docs/Node/subscription/)

### 3. 首次导入后，在每台设备上核对

打开「配置」逐项核对。换设备或重新导入时请再检查一次，日常刷新节点订阅只更新该来源。

| 位置                      | 建议设置                                                                   | 说明                                                                   |
| ------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| DNS 服务器 → 解析行为     | 确认「包含系统 DNS 地址」和「查询回落」都已关闭                            | 优先使用阿里和腾讯的 DoH。关闭回落后，两者都失败时不再自动改用 UDP DNS |
| DNS 服务器 → DoH 流量模式 | `Rule`                                                                     | 让加密 DNS 请求按分流规则选路                                          |
| 高级功能 → 数据库         | 每 7 天自动更新，确认 GeoIP 和 ASN 都已更新成功                            | GeoIP 选用 Loyalsoldier 国家库，ASN 选用 P3TERX，两库共用更新周期      |
| 高级功能 → 路由系统服务   | 需要更全面接管时开启「包含所有网络」，本地网络、APNS、蜂窝系统服务保持关闭 | 仍按规则分流。切换网络或访问局域网异常时，可关掉总开关对照             |
| 插件                      | 如有插件总开关则开启，确认两个拦截插件已加载                               | HTTPDNS 拦截器和广告平台拦截器默认开启，可分别关闭                     |

`dns-server` 只列出 `223.5.5.5` 和 `119.29.29.29`，不包含 `system`。这样可以避免 Loon 在普通 DNS 列表为空时重新加入系统地址。新设备上仍需单独确认查询回落，开启后加密查询失败时会用这两个地址明文重试。

主配置通过 `geoip-url` 指定 [全球国家和地区库](https://github.com/Loyalsoldier/geoip#readme)，通过 `ipasn-url` 指定 [GeoLite2 ASN 库](https://github.com/P3TERX/GeoLite.mmdb#readme)。首次导入后分别打开两个数据库页面核对来源和更新时间，下载失败时可暂用内置库。

<details>
<summary>家里的路由器已经代理，如何只在这个 Wi-Fi 上交给路由器？</summary>

仅在路由器已经接管设备流量并提供 DNS 时使用。将下面两行分别并入私人主配置的对应段，替换两处 Wi-Fi 名称和路由器 DNS 地址。已有同名设置时合并，避免重复。

```ini
[General]
ssid-trigger = "HomeWiFi":DIRECT,"cellular":RULE,"default":RULE

[Host]
ssid:HomeWiFi = server:192.168.1.1
```

`DIRECT` 让 Loon 在这个 Wi-Fi 上直连，隧道仍在运行。DNS 映射把该网络的查询交给路由器。离开后恢复规则模式。若识别不到 Wi-Fi 名称，检查 Loon 的定位权限。

全局查询回落只影响加密 DNS 失败后的重试。若直接断开 Loon VPN，设备使用系统网络设置，无需为此开启回落。

[Loon 网络切换](https://nsloon.app/docs/General/#ssid-trigger) · [DNS 映射](https://nsloon.app/docs/DNS/hostmap/) · [查询回落](https://nsloon.app/docs/DNS/)

</details>

### 4. 插件和网络说明

- **订阅解析器**。已启用 [Sub-Store 官方解析器插件](https://github.com/sub-store-org/Sub-Store/blob/master/config/README.md)。Loon 3.5.0（969）起支持按订阅选用。Sub-Store 导出的 Loon 节点使用原生格式，保持 `parser-enabled=false`。额外导入需要转换的订阅时再为它选择「Loon 订阅解析器」。脚本可读取所选订阅的地址和内容。
- **可莉拦截插件**。HTTPDNS 拦截器和广告平台拦截器默认开启。首次导入若提示缺少文件，在插件各自的「更多操作 → 更新」下载。两者包含少量直连例外，登录或验证码异常时可逐个关闭排查。域名规则无需解密，HTTPS 复写按插件要求在设备上设置复写、MitM 和本机证书。
- **联网与测速**。Loon 使用 Vivo 检查联网状态，用 Google 的 HTTPS 204 地址检测节点延迟。自动选择和地区自动组的检测间隔为 300 秒，自动中转为 120 秒。Speedtest 网站和 App 的带宽测试另按分流规则选路。
- **网络**。默认自动选取网络接口，Wi-Fi 共享关闭，开启后 HTTP 端口为 `7222`，SOCKS5 端口为 `7221`。默认 `v4-only`，保留 STUN。`skip-proxy` 绕过 HTTP 代理，`bypass-tun` 沿用 [Loon 官方的 13 个网段](https://nsloon.app/docs/Loon/config-example/)。域名拒绝优先在 DNS 阶段返回回环地址。切换策略会保留已有连接，验证出口时请建立新连接。

## 日常怎么选

| 目标         | 操作                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| 分别选地区   | 例如 AI 选美国，社交选日本，下载选香港。进入地区后可用地区自动，也可固定节点。多个业务选同一地区时共用该地区的选择 |
| 使用自建一跳 | 业务直接选「自建」，与「中转」共用候选，选择互相独立                                                               |
| 使用两跳     | 业务选「落地」，先经过「中转」。末端在 Mihomo 的「落地」或 Loon 的「落地节点」中选择。多个业务使用同一末端         |
| 暂时放行广告 | Mihomo 的「广告拦截」从 `REJECT` 切到 `PASS`，继续匹配后续业务规则。Loon 使用独立的插件开关                        |
| 玩 Steam     | 商店、社区和创意工坊网页走「Steam 访问」，识别出的游戏下载使用直连                                                 |

首次使用时，**默认代理**优先选「自建」，其次是「自动选择」、落地和各地区。AI、社交、金融、开发服务、Google、微软、Apple 优先落地。下载、流媒体、Steam 访问和「漏网之鱼」跟随默认代理。「漏网之鱼」也可以单独选落地、自建、地区、`DIRECT` 或 `REJECT`。设备会保留已有的手选。

**金融**。支付、境外银行、证券和海外购物按平台选取，加密货币用合集。PayPal（含 `paypal.cn`）、加密货币和部分境外券商入口优先匹配。富途、长桥的 `.cn` 主站以及国内银行、购物网站仍优先直连。Amazon 和乐天只选部分商城及支付入口。未列入的银行、券商或第三方验证服务沿用其他规则。

**开发服务**。GitHub、GitLab、Atlassian、JetBrains、Stack Exchange、Docker 和常用云平台的管理入口共用一组。Copilot 等已识别的 AI 服务仍走「AI」，发布包、软件包和镜像仓库优先走「下载」。云平台只补控制台、登录和管理 API，公共验证和 STUN 保持原有分流。

两个业务可以独立选线。都选「落地」时会共用末端，切换末端会一起生效。需要稳定出口时，先固定末端，并在客户端连接记录中核对实际访问的域名和策略。

Mihomo 会省略没有节点的选项。Loon 没有自建节点时，请把「默认代理」切到「自动选择」或可用地区。没有两跳线路时，把选了「落地」的业务切到「默认代理」。

**自动范围**。香港、日本、美国、新加坡、台湾、韩国的普通节点中，未标倍率或低于 4 倍的可参加自动选择。达到 4 倍或标记手选的仅供手选。其余地区归「其他」手选。Loon 固定生成常用地区，可能出现空组。Mihomo 只生成有节点的地区，只有手选节点时默认代理先选 `REJECT`，需手动选线。

**中转回退**。「自动中转」按候选顺序选择首个可用的自建节点。手动指定中转后不再自动回退。

## 改完后更新哪里？

| 改动                                         | 需要更新的内容                                           |
| -------------------------------------------- | -------------------------------------------------------- |
| 新增节点、调整来源、改变中转顺序             | 更新 Sub-Store 组合，刷新 Mihomo 和 Loon 中对应的订阅    |
| 改名、来源或协议别名                         | 替换 `rename.js`，预览组合，再刷新两端订阅               |
| 共用的地区、倍率门槛、菜单、图标、测速或分流 | 重新构建，更新 `mihomo.js` 和 `loon.lcf`                 |
| 仅改 Mihomo 网络设置或专属分流               | 更新 `mihomo.js`，刷新完整配置或重新应用本地复写         |
| 仅改 Loon 网络、规则源或插件                 | 在 Loon 中更新主配置，保留自己的订阅、本地节点和设备设置 |

**刷新 Loon 节点订阅不会更新主配置。** 从 URL 导入的配置保存在设备上。需要新版菜单、分流或 DNS 设置时，保留旧配置，另取名称导入新版 `loon.lcf`，迁移自己的订阅和本地节点并核对设备设置。

直接粘贴或存为本地文件的脚本需要替换内容。通过 URL 引用的脚本由宿主拉取，未看到更新时检查脚本缓存。

## 按自己的习惯修改

按要改的内容选一个入口。保存后运行 `npm run build`，从 `preview/mihomo.yaml` 和 `dist/loon.lcf` 检查效果。

| 想改什么                                               | 维护位置                                               |
| ------------------------------------------------------ | ------------------------------------------------------ |
| 节点命名、来源、协议别名、地区、手选门槛               | [config/nodes.yaml](config/nodes.yaml)                 |
| 菜单、图标、自动组测速、分流顺序、域名、IP 和规则集合  | [config/policy.yaml](config/policy.yaml)               |
| Loon 的远程规则地址和显示名称                          | [config/loon-sources.yaml](config/loon-sources.yaml)   |
| Mihomo 的 DNS、TUN、嗅探、地理数据库和 HTTP 规则提供者 | [config/native/mihomo.yaml](config/native/mihomo.yaml) |
| Loon 的网络、DNS、测速地址、订阅、插件和 MITM          | [config/native/loon.lcf](config/native/loon.lcf)       |

**`config/native/` 下的两份底稿可以单独做原生校验，单独加载会拒绝未匹配的流量。** Mihomo 的 DNS 和规则下载引用「默认代理」，所以底稿只保留一个候选为 `REJECT` 的同名组和一条 `MATCH`。Loon 底稿只保留 `FINAL,REJECT`。生成器会完整替换这些兜底，按实际需要生成策略组、代理链和规则。额外的业务组和规则写在 `policy.yaml`，可避免手写内容被覆盖。

**调整测速**。在 `policy.yaml` 的 `probes` 中修改两端自动组的间隔和容差。`auto.interval` 和 `relay.interval` 按秒计，`auto.tolerance` 按毫秒计。Mihomo 的探测地址、预期状态码和中转懒检测在 `probes.mihomo`，Loon 的中转超时在 `probes.loon`。

**更换图标**。业务组在 `groups` 的 `name`、`menu` 旁填写可选的 `icon`，自建、中转、落地和地区等自动生成的组在 `generated-icons` 中按组名填写。两处都用完整的 HTTPS 图片链接，链接中的逗号写成 `%2C`。默认图标来自 [Koolson 的 Qure Color](https://github.com/Koolson/Qure)，仅供非商业使用。未指定图片的地区从 [FlagCDN](https://flagcdn.com/) 取旗帜，地区自动组沿用同一张图。Loon 的「落地节点」沿用「落地」图标。

识别词表放在 [地区](data/regions.json)、[城市](data/cities.json)、[线路与协议](data/labels.json)、[厂商与套餐](data/vendors.json)。地区与旗帜由同一份代码表生成。地区名称源自 Unicode CLDR 49.0，见[许可](data/UNICODE-LICENSE.txt)。

### 调整脚本参数

可以直接用默认脚本、编辑私人副本顶部的 `OPTIONS`，或在支持 `$arguments` 的宿主中给**脚本地址**加参数。`rename.js` 接受 `fields`、`sep`，`mihomo.js` 接受正整数 `manualFrom`。脚本参数只影响本次执行。

```text
rename.js#fields=flag,region,city,role,number,source,vendor,tier,multiplier,manual,protocol&sep=_
mihomo.js#manualFrom=3
```

- 合并后靠名称分组，建议保留 `region`、`role`、`multiplier` 和 `manual`。加上 `protocol` 可显示 `Reality-Vision`、`gRPC-TLS`、`WS-TLS` 等，清空 `rename.aliases.protocol` 恢复全称。用点连接时，编号 10 后跟 3 倍会写作 `10.x3`。
- `source` 是订阅简称。普通节点默认沿用订阅名称，自建和落地默认省去来源。`vendor` 和 `tier` 分别从原名提取厂商和套餐，先识别厂商再找套餐，缺失时留空。`DMIT-US-PRO-WEE` 识别为 `DMIT` 和 `WEE`。`line`、`tags` 可显示专线、家宽、IPv6 等描述。
- `自建`、`[中转]`、独立的 `Relay` 表示自建，`落地` 或独立的 `Exit` 表示末端。普通的「中转」「家宽」「原生」是线路描述。来源简称尽量避开身份、地区、倍率和公告关键词。

也可以在私人 `rename.js` 的 `OPTIONS.sources` 中按 Sub-Store 子订阅**内部名**指定角色和别名。空字符串隐藏来源。同一订阅有多种用途时，按节点标记身份。

```json
{
  "airport-a": { "alias": "A" },
  "home": { "alias": "Lab", "role": "自建" },
  "exit-us": { "alias": "", "role": "落地" }
}
```

### 增加一个网站或一组规则

`menus` 管每组候选和首次默认项，`groups` 管面板顺序，`routes` 从上往下决定业务归属。想让 AI 组优先美国，可新建菜单 `美国优先: [美国, 默认代理, 地区]` 并只改该组的 `menu`。设备记住的手选可能优先于新的首项。

一个域名可直接插入 `routes`。多个条件可先定义集合，再用名字引用。将下例合并到已有字段，精确域名放在整个后缀之前。示例 IP 属于文档保留段，使用时换成实际目标，已绕过 TUN 的流量不会命中 IP 规则。

```yaml
rule-sets:
  company_a:
    - DOMAIN-SUFFIX,a.example
    - IP-CIDR,192.0.2.24/32,no-resolve

routes:
  # ... 放在可能提前匹配这些域名的上游分类之前
  - { to: 下载, match: ["DOMAIN,files.a.example"] }
  - { to: 默认代理, match: [company_a] }
  # ... 保留其余规则和两端兜底
```

Mihomo 直接内联集合，Loon 将条件展开到本地规则。只有需要单独切换出口时，才在 `groups` 增加组并改 `to`。公开规则由客户端直接更新。Loon 的本地规则和远程订阅分段保存，段内按声明顺序排列，两端的上游覆盖与跨段优先级可能有差异。

### 分别指定两端的匹配方式

在 `policy.yaml` 中，`to` 指定整条分流的出口，`match` 按顺序列出可以独立命中的条件。通常直接写来源名或条件即可。两个客户端有差异时，在同一项里分开写 `mihomo` 和 `loon`。每端都接受一条条件或一个列表，省略的一端会跳过该项。

```yaml
routes:
  - to: 社交
    match:
      - discord
      - mihomo: ["GEOSITE,telegram", "GEOIP,telegram,no-resolve"]
        loon: telegram
      - loon: IP-CIDR,192.0.2.0/24,no-resolve

  # ... 其他分流
  - { to: DIRECT, match: ["GEOIP,CN,no-resolve"] }
  - { to: 漏网之鱼, match: [{ mihomo: MATCH, loon: FINAL }] }
  - { to: REJECT, match: [{ mihomo: "NETWORK,UDP" }] }
```

- `discord` 在 Mihomo 中生成同名 `GEOSITE`，在 Loon 中按标识查找来源表。新增同类来源时，在 `loon-sources.yaml` 为它填写 `url` 和 `tag`。只更换链接时，保留标识即可。
- Telegram 在 Mihomo 中按域名或 IP 匹配，Loon 使用包含两者的远程订阅。单独改出口时，把这一整项移到新目标下，并放在可能提前命中的大类之前。
- `GEOIP,CN` 两端可共用。服务名称依赖具体的数据库，例如 `GEOIP,telegram` 写在 `mihomo` 分支。`no-resolve` 让条件只检查已有 IP。使用 YAML 行内列表时，含逗号的单条条件要加引号。
- Mihomo 外部提供者在底稿的 `rule-providers` 声明，用 `mihomo: RULE-SET,download` 引用。自定义集合直接写集合名。只在 Loon 引用的集合（如 `steam-web`）仅展开成 Loon 本地规则。

保留两端的 `MATCH` 和 `FINAL` 兜底。Mihomo 可在 `MATCH` 后保留 UDP 拒绝回退，Loon 通过原生 `udp-fallback-mode` 控制。

## 检查与发布

`npm run check` 依次检查格式、ESLint 和类型，再构建并运行测试。依赖就绪后可离线执行。安装了 Loon CLI 的 Mac 可分别运行 `loon-cli profile validate config/native/loon.lcf` 和 `loon-cli profile validate dist/loon.lcf`。Mihomo 可在准备好 Geo 数据和规则缓存的独立目录下，分别用 `mihomo -t -d <数据目录> -f <配置文件>` 检查原生底稿和模拟预览。文件校验通过后，在设备上确认订阅已加载、业务可独立选线，按需测试两跳和实际连接。

推送 `main` 后，[GitHub Actions](.github/workflows/publish.yml) 执行 `npm ci` 和 `npm run check`，再把通过检查的三个成品发布到 `dist` 分支根目录。过期或内容相同的构建会跳过。需要固定版本时，将 Raw 链接里的 `dist` 或 jsDelivr 的 `@dist` 中的分支名换成**产物分支的提交号**。

`config/nodes.yaml` 中的来源映射会打包进 `rename.js`。公开发布前检查脚本和配置，私人映射、订阅地址、节点凭据和证书留在 Sub-Store 或设备副本里。
