# proxy-config-hub v2 配置设计

> 本文描述 v2 已实现的人类配置格式和装配语义；真实装配入口为 `config/manifest.yaml`。

## 1. 配置原则

1. YAML 是唯一人工配置格式。
2. `config/manifest.yaml` 是唯一装配入口。
3. 业务配置按领域纵向组织，组与其规则放在一起。
4. 展示顺序与匹配顺序分别显式声明。
5. 常见重复由有限模板消除，不使用通用继承或隐式 deep merge。
6. 项目 DSL 严格校验，原生 Mihomo 前向兼容字段放入显式 `mihomo` 区。
7. 所有引用使用稳定 ID，不引用中文显示名。
8. 声明顺序只有在 schema 明确说明时才具备业务语义。
9. 配置不得包含 secret、token、密码或私有 URL 凭据。
10. 构建错误必须包含文件、行、列和字段路径。

## 2. 目录结构

```text
config/
├── manifest.yaml
├── runtime/
│   ├── base.yaml
│   ├── dns.yaml
│   ├── profile.yaml
│   ├── sniffer.yaml
│   └── tun.yaml
├── nodes/
│   ├── catalog.yaml
│   ├── routing-regions.yaml
│   └── chains.yaml
├── routing/
│   ├── group-templates.yaml
│   ├── provider-sources.yaml
│   ├── router-management.yaml
│   └── modules/
│       ├── system.yaml
│       ├── core.yaml
│       ├── ai.yaml
│       ├── social.yaml
│       ├── media.yaml
│       ├── gaming.yaml
│       ├── developer.yaml
│       ├── cloud.yaml
│       ├── commerce.yaml
│       └── regional.yaml
└── rename/
    └── profiles.yaml

public/
└── rules/
    └── _template.yaml
```

模块名称以实际内容为准，目标是约 10–12 个领域模块；不要求严格采用示例中的十个文件名。

## 3. ID 与文件命名

- 领域 ID：延续当前 `snake_case`，例如 `ai_service`、`proxy_select`。
- provider ID：允许上游常见的 kebab 名，例如 `category-ai-chat-!cn`，但必须全局唯一。
- module/block/source/template ID：使用 `snake_case`。
- YAML 文件：使用 `kebab-case.yaml`。
- 显示名：允许中文、emoji 和空格。
- ID 一旦进入规则引用或用户选中状态，应视为稳定契约；显示名可以单独迁移。

## 4. 根 manifest

示意：

```yaml
schema-version: 2

runtime:
  - source: runtime/base.yaml
    target: root
    apply: overlay
  - value: 7897
    target: mixed-port
    apply: if-absent
  - source: runtime/profile.yaml
    target: profile
    apply: if-absent
    per-field: true
  - source: runtime/dns.yaml
    target: dns
    apply: replace
  - source: runtime/sniffer.yaml
    target: sniffer
    apply: replace
  - source: runtime/tun.yaml
    target: tun
    apply: if-absent
    per-field: true
  - value: false
    target: allow-lan
    apply: if-absent

nodes:
  catalog: nodes/catalog.yaml
  routing-regions: nodes/routing-regions.yaml
  chains: nodes/chains.yaml

routing:
  group-templates: routing/group-templates.yaml
  provider-sources: routing/provider-sources.yaml
  router-management: routing/router-management.yaml
  modules:
    - routing/modules/system.yaml
    - routing/modules/core.yaml
    - routing/modules/ai.yaml
    - routing/modules/social.yaml
    - routing/modules/media.yaml
    - routing/modules/gaming.yaml
    - routing/modules/developer.yaml
    - routing/modules/cloud.yaml
    - routing/modules/commerce.yaml
    - routing/modules/regional.yaml

  group-layout:
    - group: proxy_select
    - group: manual_select
    - group: auto_select
    - generated: chain_groups
    - generated: transit_groups
    - group: ad_block
    - group: private
    - group: cn_service
    - group: non_cn
    - group: ai_service
    - group: youtube
    - group: google
    - group: microsoft
    - group: apple
    - group: telegram
    - group: developer_service
    - group: developer_downloads
    - group: twitter
    - group: meta_social
    - group: discord
    - group: tiktok
    - group: reddit
    - group: social_other
    - group: netflix
    - group: disney_plus
    - group: western_streaming
    - group: asia_streaming
    - group: steam
    - group: game_pc
    - group: game_console
    - group: storage_service
    - group: commerce
    - generated: region_groups
    - group: fallback

  rule-pipeline:
    - { module: core, block: ads }
    - { module: core, block: private }
    - { module: system, block: connectivity }
    - { module: developer, block: downloads }
    - { module: developer, block: copilot }
    - { module: cloud, block: google_accounts }
    - { module: cloud, block: microsoft_accounts }
    - { module: media, block: sites }
    - { module: ai, block: services }
    - { module: media, block: youtube }
    - { module: social, block: telegram }
    - { module: social, block: twitter }
    - { module: social, block: meta }
    - { module: social, block: discord }
    - { module: social, block: tiktok }
    - { module: social, block: reddit }
    - { module: social, block: other }
    - { module: media, block: netflix }
    - { module: media, block: disney_cn }
    - { module: media, block: disney }
    - { module: media, block: western }
    - { module: media, block: asia }
    - module: gaming
    - { module: cloud, block: google_downloads }
    - { module: cloud, block: google }
    - { module: cloud, block: icloud }
    - { module: cloud, block: apple_downloads }
    - { module: cloud, block: apple }
    - { module: developer, block: registries }
    - { module: developer, block: jetbrains_downloads }
    - { module: developer, block: services }
    - { module: developer, block: storage }
    - { module: commerce, block: payments }
    - { module: commerce, block: crypto }
    - { module: cloud, block: cloud_accounts }
    - { module: cloud, block: azure_accounts }
    - { module: cloud, block: hosting }
    - { module: cloud, block: microsoft_downloads }
    - { module: cloud, block: microsoft }
    - { module: commerce, block: shopping }
    - { module: cloud, block: shared_ip }
    - module: regional
    - { fallback: fallback, reject-unsupported-udp: true }

rename:
  profiles: rename/profiles.yaml

deployment:
  channel: v2
  public-base-url: null # 可由 CI PUBLIC_BASE_URL 注入
```

### 4.1 manifest 校验

- `schema-version` 必须是编译器支持的精确版本。
- 所有 source 路径必须位于 `config/` 内，不允许 `..` 越界。
- modules 必须显式列出；禁止目录自动扫描后静默加入模块。
- runtime item 必须在 `source` 与 `value` 中二选一；`value` 用于 `allow-lan` 这类单值默认项。
- 每个已启用策略组必须在 `group-layout` 中精确出现一次，除非声明为 hidden。
- 每个 rule block 必须在 `rule-pipeline` 中精确出现一次。
- `fallback` 只能出现一次并位于流水线末尾。
- `reject-unsupported-udp: true` 在 `MATCH,🐟 漏网之鱼` 后追加 `NETWORK,UDP,REJECT`。当选中节点不支持 UDP 时，Mihomo 会继续匹配，连 MATCH 也可能跳过。末尾规则阻止此时隐式直连，保留前面明确指定的直连和可用的代理出口。它无法检测已声明支持 UDP 但实际不可达的节点。省略此选项时仍以 MATCH 结束。
- 生成段 `chain_groups`、`transit_groups`、`region_groups` 最多各出现一次。
- module 展开顺序等于模块内部声明顺序；编译器不得隐式重排。

### 4.2 精细 pipeline 引用

只有模块的全部 rule blocks 在最终顺序中连续时，才使用 `{ module: cloud }` 展开。当前规则存在跨模块交错，因此 manifest 对关键阶段直接引用 block：

```yaml
rule-pipeline:
  - module: cloud
    block: specific_services
  - module: commerce
    block: payments
  - module: cloud
    block: broad_vendors
```

编译器仍要求每个 block 精确出现一次，避免重复或遗漏。

## 5. Runtime 配置

`runtime/*.yaml` 尽量保持 Mihomo 原生形状，便于直接对照官方文档。

### 5.1 apply 语义

| apply       | 语义                                          |
| ----------- | --------------------------------------------- |
| `overlay`   | 将 source 根键浅覆盖到目标；不递归 deep merge |
| `replace`   | 用 source 完整替换 target                     |
| `if-absent` | 只有 target 为 `undefined` 时写入             |

非 root 的 source item 可显式加 `per-field: true`：target 缺失时写入整节，已存在时只补全值为 `undefined` 的直接子字段。`false`、`0`、空数组及已有嵌套对象均保留，不递归合并；非对象 target 抛出结构化错误。

当前映射：

- base/geodata 顶层键合并进 `runtime/base.yaml`，使用 root overlay。
- `mixed-port: 7897` 使用 if-absent，保留客户端端口。
- profile 使用 if-absent + per-field，缺省启用 `store-selected` 和 `store-fake-ip`，保留客户端显式开关。
- DNS 使用 replace。
- sniffer 使用 replace。`skip-dst-address` 复用 `private-ip` 和 `telegram-ip` 两个 IP 规则集，随分流规则集同步更新。已知目标为私有地址时可避免 HTTP Host 改写局域网 IP。跳过嗅探的连接仍按正常分流规则选路。
- TUN 使用 if-absent + per-field，补全协议栈、MTU、IPv6 地址、路由、接口探测与 DNS 劫持字段，保留客户端显式的 `enable`、`stack`、`mtu` 等设置。默认使用 `stack: mips`，需 [Mihomo v1.19.31](https://github.com/MetaCubeX/mihomo/releases/tag/v1.19.31) 或更新版本。缺省 `mtu: 1500` 用于统一宿主未指定时的行为，不保证提速，也不等同于 WAN 接口的 MTU。顶层 `ipv6: true` 允许 TUN 接管 IPv6，`dns.ipv6: false` 独立控制 AAAA 空响应，不代表系统 IPv6 被关闭。
- `allow-lan: false` 作为 manifest 单值 item，目标为 `allow-lan`，使用 `if-absent`；不得用 truthy/falsy 判断替代 undefined 判断。
- `proxies`、`proxy-groups`、`rule-providers`、`rules` 由运行时装配器独占，runtime source 和 target 均不得声明这些键。

### 5.2 不支持通用 deep merge

复杂 deep merge 很难判断数组是覆盖、追加还是去重。若某段需要部分保留，应拆成明确模块或为该字段设计专用语义，而不是引入全局 merge 魔法。

### 5.3 DNS 查询分流

- `default-nameserver` 通过阿里与腾讯纯 IP DoH（`https://223.5.5.5/dns-query#DIRECT`、`https://1.12.12.12/dns-query#DIRECT`）引导解析 DNS 上游域名，避免引导查询使用明文 UDP/TCP 53，并保留跨厂商冗余。腾讯已[公告不再推荐免费版 IP 接入](https://docs.dnspod.cn/notices/mian-fei-ban-dot-dohbu-zai-gong-kai-ipjie-ru-de-gong-gao/)，因此部署时需验证其可用性；不以关闭证书校验或恢复明文 DNS 作为兜底。
- `proxy-server-nameserver` 使用 `https://223.5.5.5/dns-query#DIRECT` 和 `https://doh.pub/dns-query#DIRECT` 直连解析节点。阿里入口无需先解析 DoH 服务器域名，腾讯沿用推荐的域名接入。两者并发查询，不能保证固定优先级。该设置不会改变普通网站的解析策略。
- 仅为 `captive.apple.com` 使用 `system` DNS 并排除 Fake-IP，配合 `system/connectivity` 中的直连规则，便于 macOS 在代理尚不可用时检测公共 Wi-Fi 认证页。当前网络的 DNS 可能看到这个查询。认证站点及其跳转域名仍按各自规则处理。
- 校时域名排除 Fake-IP，使用与国内直连相同的 DoH。仅在域名可识别且目标为 UDP 123 时使用校时直连规则，纯 IP 请求和其他端口继续按普通规则匹配。DNS、Fake-IP 排除和分流共用 `routing/modules/system.yaml` 的 `time-sync` 内联清单。
- `routing/router-management.yaml` 是品牌、管理域名与 LAN DNS 的唯一配置源。编译器把上游地址、顺序和参数都相同的域名合并为一个逗号分隔的 `nameserver-policy` 键。内联 `router-management` 仍按品牌原顺序列出域名，供 Fake-IP 排除和私有网络分流共同引用。域名范围参考 [MetaCubeX private 域名集合](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/private.list)，只摘取路由器管理域名。
- `routing/modules/core.yaml` 通过 `{ generated: router_management }` 引用生成的 provider，所在 block 决定分流目标与顺序。`runtime/dns.yaml` 只维护普通 DNS 策略和 Fake-IP 排除引用；编译器为品牌映射中的 IPv4 DNS 自动追加 `#DIRECT`，保留精确域名及 `+.` 后缀范围，不依赖网卡名或 DHCP 探测。
- `routing/modules/core.yaml` 的内联 `home-lan` 只包含 `+.lan`、`+.home.arpa` 和 `192.168.50.0/24` 对应的反向解析域 `+.50.168.192.in-addr.arpa`。DNS 策略、Fake-IP 排除和私有网络分流共用这份清单。即使远程 `private` 缺少这些条目，家庭域名也会查询真实地址，连接仍交给 `🏠 私有网络` 组。
- `runtime/dns.yaml` 为 `rule-set:home-lan` 单独指定 `192.168.50.1#DIRECT`。本地 DNS 超时可能导致解析失败，内核不回退到公共上游。该地址按可信家庭网络配置，**不会自动识别网络身份**。换网后同一地址可能属于其他设备，路由器也可能继续向外转发查询。更换家庭网段时同步调整解析器和反向解析域。常在陌生网络使用且不需要这些名称时，可将该策略的上游改为 `["rcode://name_error"]`，在本地返回名称不存在。
- Fake-IP 排除用 `rule-set:router-management,home-lan,private,time-sync` 引用四个域名集合，另保留 `+.local`、localhost 和应用兼容条目。仅排除 Fake-IP 不能限制查询发往哪个上游。其他私有域名（含 mDNS、Tailscale 等）不统一交给家庭 DNS。`private-ip` 是 IP 集合，不参与域名匹配。
- `nameserver-policy` 用 `rule-set:time-sync,cn,geolocation-cn` 让校时和国内域名共用直连 DoH。
- 其他默认查询使用 Cloudflare 与 Google DoH，通过 `🚀 代理选择` 连接；实际出口取决于该组选择。
- `direct-nameserver` 保留直连 DoH，并启用 `direct-nameserver-follow-policy`，确保连接阶段重新解析管理域名时仍使用对应品牌的 LAN DNS。国内策略使用的 DoH 与默认直连解析相同，其他未命中策略的直连域名继续使用原直连 DoH。

不再同时配置 `fallback` 和 GEO 筛选。编译器逐项校验 DNS policy 和 Fake-IP 排除中的 rule-set 引用与类型，并要求上游 `#` 出口引用稳定策略组或 `DIRECT/REJECT/RULES`。DNS 其余原生参数由官方 Mihomo 校验。

增加品牌或域名只需修改这一份映射，例如：

```yaml
brands:
  - brand: 示例品牌
    domains: [router.example, "+.wifi.example"]
    dns: [192.168.10.1]
```

`brand`、`domains` 和 `dns` 都必须非空；域名只允许小写精确域名或 `+.域名`，DNS 只填 IPv4 地址，不手写 `#DIRECT`。品牌与域名不得重复；原生 `nameserver-policy` 不得再次声明相同管理域名或引用 `rule-set:router-management`，冲突会在编译时定位报错。生成引用必须精确出现一次，DNS 必须通过 `apply: replace` 的 source 装配。生成顺序跟随品牌及域名声明顺序，普通策略接在生成策略之后。现有候选地址及来源链接直接维护在 [品牌映射](../../config/routing/router-management.yaml) 中；`peiluyou` 仍是品牌映射未核实的兼容项。

这些地址来自常见默认 LAN 配置，不保证对应设备启用了 DNS 服务或能解析管理域名。此方案仅覆盖部分默认网段：改过 LAN 地址、AP/中继模式、运营商定制型号和公司网络需另行验收；失败时不做公共 DNS 回退。同一品牌的多个地址由 Mihomo 并发查询，不是按列表顺序回退；若另一台可达设备更早返回否定答案，仍可能影响正确解析。该配置不要求修改系统 DNS；顶层开启 IPv6，TUN 使用 `fdfe:dcba:9876::1/126` 接管 IPv6，DNS 继续关闭 AAAA 响应，并保留原 TUN DNS 劫持配置。

华硕三个管理域名默认只使用已验证的 `192.168.50.1`。单 DNS 对照中，该地址返回正确 LAN IP，而 `192.168.1.1` 返回空答案或 NXDOMAIN。双 DNS 并发时否定答案可能先返回并被缓存。使用旧版或自定义 LAN 网段时，应在品牌映射中替换华硕的 DNS 地址，避免把不同网段的地址当作备用项追加。其他品牌的候选地址仍需在各自网络中独立验收。

品牌条目的可选布尔字段 `disable-ipv6` 仅对该品牌的管理域名生效。华硕三个入口实测只有 A 记录，故设置为 `true`，编译器生成 `192.168.50.1#DIRECT&disable-ipv6=true`。在 v1.19.35 下，直连重查时只向这台 DNS 发出 A 查询，避免等待空 AAAA 响应。该选项保留私有网络组的出口选择，不改变其他域名或 TUN 的 IPv6 设置。如管理入口需要 IPv6，请删除此字段或将其设为 `false`。

Fake-IP 持久化依赖内核数据目录可写且重启后保留。这里的 DNS 分流仅约束进入内核的查询；应用自带 DoH、系统 DNS 和 IPv6 网络设置需在部署时单独验收。macOS/Windows 的局域网 DNS 不能依靠 TUN 自动全部劫持；客户端可能覆盖运行设置，必须核对实际 TUN IPv6 地址和路由。`strict-route` 不能替代内核退出时的系统级断线保护。路由器管理域名应验收 A 返回当前内网地址、AAAA 返回空答案、访问命中私有网络直连；上游 `private` 中的非管理域名应返回真实解析结果或正确的否定响应，不能要求每个特殊名称都有 IP；同时验证普通域名继续返回 Fake-IP、国内与默认解析出口不变，以及公网 IPv6 TCP/UDP 和 DNS 请求未旁路。

## 6. 节点目录

### 6.1 catalog.yaml

catalog 是 override 的地区/别名真相源，也是 rename 在宿主 `ProxyUtils` 不可用或未识别时的确定性后备。

catalog 当前维护实际使用的地区以及 rename fixture 所需行为。扩展地区时必须从许可可确认的标准来源逐项加入，并同步补充测试。

```yaml
regions:
  - id: HK
    name: 香港
    emoji: "🇭🇰"
    codes: [HK]
    names:
      zh: [香港]
      en: [Hong Kong, HongKong]
    aliases: [港, Hongkong]
    cities: []

  - id: US
    name: 美国
    emoji: "🇺🇸"
    codes: [US, USA]
    names:
      zh: [美国]
      en: [United States]
    aliases: [美]
    cities: [Los Angeles, San Jose, Seattle, New York]
```

识别优先级由代码固定，catalog 只声明事实，不通过数组位置控制优先级。

约束：

- region ID 全局唯一。
- emoji、code 和规范名称冲突为构建错误。
- alias/city 冲突允许存在，但必须能由固定优先级解决，并产生可审阅诊断。
- 英文短 code 默认使用字母边界匹配，不再要求配置作者手写负向后行断言。
- `OTHER` 是编译器内置 fallback ID，不能被普通条目重定义。

### 6.2 routing-regions.yaml

catalog 可以识别大量地区；routing 只为实际需要的地区生成策略组。

```yaml
regions:
  - id: HK
    group-name: "🇭🇰 香港"
    type: select
  - id: TW
    group-name: "🇹🇼 台湾"
    type: select
  - id: JP
    group-name: "🇯🇵 日本"
    type: select
  - id: OTHER
    group-name: "🏳️ 其他"
    type: select
```

声明顺序等于地区组展示顺序，但不影响地区识别结果。

### 6.3 chains.yaml

首期一跳链路示意：

```yaml
chains:
  - id: default_chain
    transit:
      id: transit
      group-name: "🔀 中转"
      type: select
      selector:
        any-name:
          - Transit
          - 中转
        all-names:
          - 自建
          - 直连
        exclude-name:
          - XHTTP
      include-direct: false
      fallback:
        group-name: "🔄 自动回退"
        priority: [BWH, "DMIT 01", "DMIT 02"]
        mihomo:
          hidden: true
          url: https://www.gstatic.com/generate_204
          expected-status: 204
          interval: 120
          timeout: 5000
          lazy: false

    landing:
      id: landing
      group-name: "🚪 落地"
      type: select
      selector:
        any-name:
          - Relay
          - 落地
        all-names:
          - 直连
          - 家宽
```

关键词 selector 使用不区分大小写的名称子串匹配：`any-name` 中任意关键词命中，或
`all-names` 中全部关键词命中，即满足正向条件；`exclude-name` 中任意关键词命中都会排除该节点。
因此整体语义为 `(any-name || all-names) && !exclude-name`。`exclude-name` 不能单独作为
selector，仍须同时声明 `any-name` 或 `all-names`。

selector 优先使用结构化关键词组合。确实无法表达时允许显式 regex：

```yaml
selector:
  regex: "..."
  flags: i
```

关键词 selector 与 regex selector 不得同时存在。

运行时行为：

1. 先识别 landing 节点并从普通池移除。
2. 在剩余节点中选择 transit 成员。
3. 两边都非空时生成组，并给 landing 节点注入 `dialer-proxy = transit group name`。
4. 任一端为空时输出 warning，并让链路整体不生效。
5. 节点已有 `dialer-proxy` 时保留原值并 warning。

可选的 `transit.fallback` 只在链路生效且中转候选至少有两个时生成。外层「🔀 中转」保留手动选择，首项为「🔄 自动回退」，后面是各个中转节点。两组按 `priority` 中第一个匹配的名称子串排序，忽略大小写。同级和未匹配节点各自保持订阅顺序，未匹配节点排在最后。即使开启 `include-direct`，直连也只供手选。

子组每 120 秒探测一次各中转到测速站的可用性，超时 5000 毫秒，要求 HTTP 204。即使暂时没有流量也会探测。自动模式优先使用排在前面的可用中转，恢复后新连接可切回。探测不覆盖中转到落地这一段，无法修复落地故障或迁移已断开的连接。

`hidden: true` 由客户端决定是否隐藏子组卡片。开启 `profile.store-selected` 的客户端可能沿用上次手选的节点。要启用回退，在「🔀 中转」中选择「🔄 自动回退」。要锁定某条中转，直接选择该节点。

内部 IR 使用 edge 表达 `landing -> transit`；未来两跳通过新增中转 edge 扩展。

## 7. 策略组模板

`group-templates.yaml` 示例：

```yaml
templates:
  proxy_service:
    type: select
    members:
      - group: proxy_select
      - group: manual_select
      - group: auto_select
      - builtin: DIRECT
      - generated: chain_groups
      - generated: region_groups

  landing_first:
    type: select
    members:
      - generated: chain_groups
      - group: proxy_select
      - group: manual_select
      - group: auto_select
      - builtin: DIRECT
      - generated: region_groups

  direct_first:
    type: select
    members:
      - builtin: DIRECT
      - group: proxy_select
      - group: manual_select
      - group: auto_select
      - generated: chain_groups
      - generated: region_groups

  reject_first:
    type: select
    members:
      - builtin: REJECT
      - builtin: DIRECT

  auto_test:
    type: url-test
    members:
      - pool: all_nodes
        exclude-multiplier-at-or-above: 4
    mihomo:
      url: https://www.gstatic.com/generate_204
      expected-status: 204
      interval: 300
      tolerance: 50
      lazy: true
```

`exclude-multiplier-at-or-above` 是 `all_nodes` 成员的可选阈值，取大于 1 的数字。当前仅自动选择启用。覆写脚本直接从该组候选列表排除名称标注 4× 及以上的节点，避免该组仍对这些节点测速。无标注或未识别的倍率保留，实际计费以订阅提供方为准。手动、地区、中转和落地组不受此阈值影响。过滤后整个组为空时只保留 `REJECT` 并输出 `OVERRIDE_FILTERED_POOL_EMPTY` 警告，此时可切换到手动选择。

自动选择组要求测速站返回 HTTP 204，避免登录跳转、拒绝访问或错误页因响应快而被优先选中。测速站被局部限制时，其他业务仍可能可用。所有节点都不满足状态码时，内核仍可能选择列表首项。更换测速 URL 时应同步核对 `expected-status`。

自动选择组保留 300 秒探测间隔、50 ms 切换容差和内核默认失败阈值（v1.19.35 为 5），减少短暂抖动引起的额外探测和出口切换。`lazy: true` 在未使用该组时跳过定时测速，重新使用时测速信息可能不够新。

### 7.1 成员引用类型

```yaml
- group: proxy_select # 稳定策略组 ID
- pool: all_nodes # 动态节点池
- generated: region_groups # 动态生成组集合
- generated: chain_groups
- generated: transit_groups
- builtin: DIRECT # Mihomo 内置目标
- node: "某个固定节点名" # 少数必要场景
```

每个对象必须只包含一种引用类型。禁止未识别的 `@xxx` 字符串。

### 7.2 模板覆盖

普通模块：

```yaml
groups:
  - id: ai_service
    name: "🤖 AI 服务"
    template: landing_first
```

特殊组完整覆盖：

```yaml
groups:
  - id: ad_block
    name: "🛑 广告拦截"
    type: select
    members:
      - builtin: REJECT
      - builtin: DIRECT
```

规则：

- `template` 与顶层 `type/members` 不得同时使用，避免隐式 merge。
- 模板实例可以使用 `mihomo` 覆盖原生选项，但不能覆盖模板的项目领域字段。
- 若模板已经不适合，应完整声明特殊组，而不是增加复杂 patch 语法。

### 7.3 业务分流与首选出口

| 业务                       | 首选出口 | 匹配边界                                                                                                                                |
| -------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| AI、谷歌、X、Meta、Discord | 落地     | 谷歌 AI 及 YouTube 登录归谷歌，视频仍归油管。Grok 与 Meta AI 专用域名留在 AI 组。                                                       |
| TikTok、Reddit             | 落地     | 各有独立选择器，复用原有域名集。广告规则仍优先。视频和图片跟随所属服务，切换共享落地会同时影响两组。                                    |
| 其他社交                   | 代理选择 | LINE、LinkedIn、Snapchat、Pinterest、Tumblr 共用一个选择器。                                                                            |
| 苹果、微软                 | 代理选择 | iCloud 跟随苹果，OneDrive、SharePoint 和 Bing 集合中的 Microsoft Copilot 跟随微软。Apple TV+ 归欧美流媒体。联网检测和校时保留直连规则。 |
| Disney+                    | 代理选择 | `disney` 包含 Hulu，共用 Disney+ 选择器。`disney@cn` 先匹配上海迪士尼度假区，归国内服务，默认直连。                                     |
| 网盘存储                   | 代理选择 | `category-netdisk-!cn` 覆盖 Dropbox、MEGA、PikPak、TeraBox 和 UsersDrive。OneDrive 先匹配微软，Google Drive 跟随谷歌。                  |
| 购物与金融                 | 落地     | 购物、支付和加密货币共用一个选择器。AWS 先于 Amazon 匹配，避免云托管流量跟随购物。                                                      |
| 开发服务                   | 落地     | GitHub、GitHub Copilot、开发工具账号、指定云平台控制台和 Cloudflare 验证及 STUN 域名。Azure 管理入口单独跟随微软服务。                  |
| 开发资源                   | 代理选择 | 仅匹配 `developer-downloads` 中的文件主机，包括模型 CDN、发布包和镜像文件。私有资源需要同一出口时，可切回落地。                         |
| Steam                      | 代理选择 | `steam@cn` 先直连，其余匹配 `steam` 的商店、社区、创意工坊页面和国际下载走 Steam 组。文件按实际下载主机匹配。                           |
| 通用云托管                 | 国外服务 | 保留 AWS、Azure、Cloudflare、DigitalOcean、Vercel 和 Netlify 规则，取消独立云服务选择器。共享 Cloudflare IP 规则位于具体业务之后。      |

Envato、ThemeForest 和 IMDb、Box Office Mojo 通过 `envato`、`imdb` 先归国外服务，避免被 AI 和购物规则收走。RedotPay 由 `category-cryptocurrency` 覆盖。广告拦截仍先于业务规则生效。

Notion、教育和新闻不设专组。Google 学术等先匹配所属服务，其他域名继续按现有地区规则匹配，全部未命中时才进入漏网之鱼。具体结果随上游规则集更新。

`proxy_service` 的顺序为代理选择、手动选择、自动选择、DIRECT、落地和地区组。开发资源、苹果、微软各自保留独立选择器。要让这些业务通过某个中转节点直接出网，可在「代理选择 → 手动选择」里选中该节点。若手动选择仍指向落地，下载也会经过落地。

`landing_first` 优先放入动态落地组。订阅中落地或中转任一端缺失时，链路组均不生成，首选回到代理选择。临时断线时，只有选中「🔄 自动回退」的中转会按可用性切换，手选节点保持固定。

启用 `store-selected` 时，客户端可能恢复同名组的历史选择。合并或改名后应核对新组首选项。域名规则无法区分同一主机上的公私资源，也无法覆盖只提供目标 IP 的 STUN 连接。

[ChatGPT Voice](https://help.openai.com/en/articles/9247338-network-recommendations-for-chatgpt-errors-on-web-and-apps) 可能直接连接服务器 IP。AI 域名规则之后的两条语音规则只检查已有的 IPv4 地址，不触发额外解析。目标地址命中 [Sukka 兼容版](https://ruleset.skk.moe/LegacyClashPremium/ip/ai.txt) 且使用 UDP 3478 或 TCP 443 时，连接交给「🤖 AI 服务」。集合外的 STUN 服务仍按原规则处理。兼容版不包含额外的 ASN 规则。若[官方清单](https://openai.com/chatgpt-voice.json)新增 IPv6 或上游扩展范围，需要重新核对条件。

首次导入时应确认 `openai` 和 `chatgpt-voice` 均已加载有效条目，并验证节点域名解析及完整链路。下载失败时应保留上次有效缓存。没有可用缓存时，语音 IP 可能被后续规则接管。

### 7.4 大流量下载

下载规则复用上游集合，在对应厂商通用规则前匹配。已有开发资源、账号专用规则和 `steam@cn` 仍优先。Sukka 的通用下载和静态 CDN 集合只用于交集，避免把无关网站也改为直连。

| 业务             | 匹配条件                                                                                          | 出口               |
| ---------------- | ------------------------------------------------------------------------------------------------- | ------------------ |
| 游戏平台大陆下载 | MetaCubeX `category-game-platforms-download@cn`                                                   | 国内服务，默认直连 |
| Epic、虚幻引擎   | Sukka `download` 与 `epicgames` 的交集，或游戏平台下载集合内归属 Epic 或名称含 `epicgames` 的主机 | DIRECT             |
| Epic 系静态资源  | 同时命中 `epicgames` 和 Sukka `cdn`，首段为 `cdn` 或 `cdn` 加数字                                 | DIRECT             |
| Google           | `google@cn` 与 Sukka `download` 的交集                                                            | DIRECT             |
| Apple            | `apple-update` 与 `apple@cn` 的交集，iCloud 优先                                                  | DIRECT             |
| JetBrains        | `jetbrains@cn` 内名称含 `download` 的主机                                                         | DIRECT             |
| Microsoft        | Sukka `microsoft_cdn` 与 `microsoft` 的交集，OneDrive 等专用规则优先                              | DIRECT             |

规则按主机名匹配，可能同时覆盖更新检查和静态素材。命中 `DIRECT` 后若网络不可达，连接不会自动切到代理。辅助集合没有匹配时继续向下分流。联网审计检查所有远程集合的下载与格式，只按独立 `RULE-SET` 的实际顺序统计整集合遮蔽。

## 8. Provider source

### 8.1 标准来源模板

`provider-sources.yaml` 示例：

```yaml
sources:
  metacubex_geosite:
    id-template: "{name}"
    url-template: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/{name}.mrs"
    path-template: "./ruleset/{id}.mrs"
    provider:
      type: http
      behavior: domain
      format: mrs
      interval: 86400
    mihomo:
      proxy: "🚀 代理选择"

  metacubex_geoip:
    id-template: "{name}-ip"
    url-template: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/{name}.mrs"
    path-template: "./ruleset/{id}.mrs"
    provider:
      type: http
      behavior: ipcidr
      format: mrs
      interval: 86400
    mihomo:
      proxy: "🚀 代理选择"
```

模板变量只允许白名单，例如 `{name}`、`{id}`；禁止执行任意表达式。

MetaCubeX 的 GeoSite 和 GeoIP 从 GitHub Raw 下载，缓存为 `./ruleset/{id}.mrs`。Sukka 的 `domainset` 用 `domain`，`non_ip` 用 `classical`，均从 [Sukka 发布站](https://ruleset.skk.moe/) 获取 Clash 文本，缓存为 `./ruleset/{id}.txt`。两家规则集都通过「🚀 代理选择」下载。语音地址每 12 小时更新，其他远程集合每 24 小时更新。首次加载时，所选节点及其 DNS 解析需要可用。

`mihomo.proxy` 只指定规则集下载出口。业务流量的目标组和匹配顺序由分流模块与 manifest 决定。GeoX 整库的下载地址由 `runtime/base.yaml` 中的 `geox-url` 单独配置。

来源模板的 `mihomo` 区还可统一声明 `size-limit`、公开 header 等原生扩展。这些字段不能覆盖 `type/url/path` 等领域字段，也不能包含凭据。

### 8.2 标准简写

```yaml
providers:
  - source: metacubex_geosite
    name: openai
  - source: metacubex_geosite
    name: anthropic
  - source: metacubex_geosite
    name: category-ai-chat-!cn
  - source: metacubex_geoip
    name: telegram
    no-resolve: true
```

可用 `id` 显式覆盖生成 ID，但仍需通过唯一性校验。

### 8.3 自定义 provider

```yaml
providers:
  - id: company_public
    provider:
      type: http
      behavior: classical
      format: yaml
      url: https://example.com/public/company.yaml
      path: ./ruleset/company-public.yaml
      interval: 3600
```

自定义 provider 是正式能力，不是仅供调试的 fallback。

标准简写和自定义 provider 默认生成对应的 `RULE-SET` 分流规则。设置 `emit-rule: false` 时只注册规则集，具体匹配条件由使用它的配置声明。例如 `time-sync` 只在 `NETWORK,UDP` 与 `DST-PORT,123` 同时成立时触发直连，访问同一域名的 HTTPS 请求仍按原规则分流。

完整自定义声明还支持 `file` 与 `inline`。`file` 必须显式声明 `path`；`inline` 在 `mihomo.payload` 中声明非空规则。根据 Mihomo 原生约束，`mrs` 只允许 `domain` 或 `ipcidr` behavior。

`provider` 对常见 Mihomo 字段做类型校验；尚未建模的新字段放入显式透传区：

```yaml
- id: future_provider
  provider:
    type: http
    behavior: domain
    url: https://example.com/future.mrs
    path: ./ruleset/future.mrs
    format: mrs
  mihomo:
    future-option: true
```

最终仍由 `mihomo -t` 验证原生字段。

## 9. 业务路由模块

### 9.1 单组模块示例

`routing/modules/ai.yaml`：

```yaml
id: ai

groups:
  - id: ai_service
    name: "🤖 AI 服务"
    template: landing_first

rule-blocks:
  - id: services
    target: ai_service
    providers:
      - source: metacubex_geosite
        name: openai
      - source: metacubex_geosite
        name: anthropic
      - source: metacubex_geosite
        name: category-ai-chat-!cn
```

### 9.2 多组领域模块示例

`routing/modules/social.yaml`：

```yaml
id: social

groups:
  - { id: telegram, name: "📲 电报消息", template: proxy_service }
  - { id: twitter, name: "🐦 推特/X", template: landing_first }
  - { id: meta_social, name: "📘 Meta 系", template: landing_first }
  - { id: discord, name: "🎙️ Discord", template: landing_first }
  - { id: tiktok, name: "🎵 TikTok", template: landing_first }
  - { id: reddit, name: "👽 Reddit", template: landing_first }
  - { id: social_other, name: "💬 其他社交", template: proxy_service }

rule-blocks:
  - id: telegram
    target: telegram
    providers:
      - { source: metacubex_geosite, name: telegram }
      - { source: metacubex_geoip, name: telegram, no-resolve: true }

  - id: twitter
    target: twitter
    providers:
      - { source: metacubex_geosite, name: twitter }
      - { source: metacubex_geoip, name: twitter, no-resolve: true }

  - id: meta
    target: meta_social
    providers:
      - { source: metacubex_geosite, name: facebook }
      - { source: metacubex_geosite, name: instagram }
      - { source: metacubex_geosite, name: whatsapp }
      - { source: metacubex_geosite, name: threads }
      - { source: metacubex_geosite, name: messenger }
      - id: meta-accounts
        provider: { type: inline, behavior: domain, format: yaml }
        mihomo:
          payload: ["+.meta.com", "+.atmeta.com"]
      - { source: metacubex_geoip, name: facebook, no-resolve: true }

  # 其余 block 省略
```

### 9.3 内联规则

内联规则属于 rule block，不再集中到一个全局 `inlineRules.yaml`：

```yaml
rule-blocks:
  - id: steam
    target: steam
    rules:
      - type: RULE-SET
        provider: steam-cn
        target: DIRECT
      - type: RULE-SET
        provider: steam
```

对于暂未结构化建模的 Mihomo 规则，允许显式 raw：

```yaml
rules:
  - raw: "AND,((PROCESS-NAME,ssh),(NETWORK,tcp)),🔑 SSH"
```

raw 规则仍解析并校验目标引用；无法可靠解析时要求显式声明 `target` 供交叉校验。

### 9.4 顺序约束

已知覆盖关系应写成可验证约束，而不是只留注释：

```yaml
constraints:
  - before: azure
    after: microsoft
    reason: microsoft provider 完全覆盖 azure
  - before: aws
    after: amazon
    reason: amazon provider 完全覆盖 aws
```

编译器验证最终 pipeline 满足约束。联网 audit 负责重新发现上游内容变化，不负责在普通构建中拉取远程内容。

## 10. Rename profiles

`rename/profiles.yaml` 定义默认命名规则与命名 profile。最终配置按 `defaults → profile → $arguments` 覆盖；省略 `profile` 时使用 `default-profile`。

```yaml
default-profile: standard

defaults:
  fields: [subscription, flag, iso, protocol, traits, multiplier, sequence]
  separator: " "
  brackets: [subscription, protocol]
  subscription-fallback: null
  extra-traits: []
  sequence: always

profiles:
  standard: {}
  airport:
    extra-traits: [AWS]
  self_hosted:
    subscription-fallback: 自建
    extra-traits: [AWS, BWH, DMIT, vircs, MEGABOX, proWee, ebCorona, down]
```

### 10.1 字段与格式

`fields` 是输出字段和顺序，支持：

- `subscription`：按 `_subDisplayName → _subName → _collectionDisplayName → _collectionName → subscription-fallback` 取订阅名。
- `flag`、`iso`：国家地区 Emoji 和两位大写地区代码。宿主负责代码的地区语义，runtime 只校验格式。
- `protocol`：小写规范化后的 `proxy.type`；缺失时为 `unknown`。
- `traits`：规范化特征和配置扩展词。
- `multiplier`：非 1 倍倍率，统一使用 `×`。重命名和覆写共用解析器，`3× 08` 中的 `08` 是序号，`01 x4` 中的 `4` 是倍率。
- `sequence`：防重名序号，必须存在。

`airport` 是通用机场 profile，不绑定具体机场名称。正常情况下直接读取每个节点携带的 Sub-Store 订阅显示名或订阅名，因此同一 profile 可用于多个机场；仅在节点没有有效订阅元数据时，才使用 `subscriptionFallback` 参数补名。

`separator` 连接非空字段且不得包含控制字符；`brackets` 指定使用 `[]` 包裹的已启用字段。空字段不会留下空括号或重复分隔符。`sequence: always` 给每个标准化基础名从 `01` 开始编号；`duplicates` 只在同一基础名重复时编号，并要求同时启用 `flag/iso/protocol` 之一，或为启用的 `subscription` 配置非空 fallback，保证单节点名称仍非空。

默认输出示例：

```text
[示例机场] 🇭🇰 HK [hysteria2] 直连 01
[示例机场] 🇹🇼 TW [vless] IPv6 家宽 2× 01
[自建] 🇺🇸 US [vless] XHTTP REALITY DMIT proWee 01
```

### 10.2 地区、特征与过滤

Sub-Store 中优先使用 `ProxyUtils.getISO` 识别地区，再回落到内置 catalog；Emoji 始终由最终 ISO 生成。无法识别的节点不会删除，而是输出 `🏳️ ZZ` 并产生 `RENAME_UNKNOWN_REGION` warning。

地区识别前，`type: ss` 节点会从名称副本中移除独立的 `SS`、`SS2022`、`Shadowsocks` 和 `Shadowsocks2022` 协议标签（忽略大小写，`2022` 前可有空白、连字符或下划线），避免将 `SS2022` 中的 `SS` 误判为南苏丹。例如 `VIRCS-US-SS2022` 识别为美国，只有 `SS2022` 的名称归为未知地区。SS 节点仅写 `SS` 无法区分协议与地区，应使用 `南苏丹`、`🇸🇸` 或 `SSD` 明确地区。清理同时适用于宿主识别和 catalog 后备，不改变原始节点、协议字段及特征提取。

内置特征固定按网络版本、接入属性、运营商/优化、路线、用途、传输/安全的顺序输出。`V6/IPv6` 统一为 `IPv6`，路线类按 `IPLC/IEPL > 专线 > 中转 > 直连` 只保留最具体项，`XHTTP/REALITY/Vision/TLS/CDN` 统一拼写。`extra-traits` 进行大小写不敏感的字面匹配，并按声明顺序追加配置拼写。

重命名前会跳过强确定的订阅信息项：流量、到期、重置，以“建议/提示/公告/通知”开头的提示，以及同时包含官网类关键词和 URL 的广告。普通 `GB` 地区代码、含“测试”的节点名、普通 URL 或单独出现的英文 `Traffic` 不会被过滤。被跳过的项产生 `RENAME_SUBSCRIPTION_METADATA_SKIPPED` warning。

### 10.3 `$arguments` 覆盖

允许的直接参数为：

- `profile`
- `fields`
- `separator`
- `brackets`
- `subscriptionFallback`
- `extraTraits`
- `sequence`
- `noCache`（仅宿主缓存控制）

`fields`、`brackets` 和 `extraTraits` 使用逗号列表，并整体替换 profile 对应数组；`brackets=`、`extraTraits=` 可清空列表，`subscriptionFallback=` 可清除 fallback。其他参数替换同名标量。同一链接的参数在首个 `#` 后使用 `&` 分隔，参数值按 URI 编码；Sub-Store 负责解码一次，bundle 直接校验宿主传入的已解码字符串。fallback 与扩展词会 trim，trim 后为空或包含控制字符均拒绝。未知参数、未知或重复字段、缺少 `sequence`、`duplicates` 缺少稳定非空字段、括号引用未启用字段、空分隔符、控制字符分隔符和未知 profile 都是结构化错误。

```text
rename.js#noCache
rename.js#profile=airport&noCache
rename.js#profile=airport&subscriptionFallback=MyAirport&noCache
rename.js#profile=self_hosted&separator=-&noCache
rename.js#fields=subscription,iso,protocol,sequence&brackets=protocol&separator=-&noCache
```

在 Sub-Store 中，`rename.js` 必须作为节点列表的“脚本操作”远程链接加载，不能放入内置“重命名操作”；后者有独立的命名规则，不会调用本 bundle 的 `operator`。例如：

```text
https://www.quietus.icu/proxy-config-hub/v2/rename.js#noCache
https://www.quietus.icu/proxy-config-hub/v2/rename.js#profile=airport&noCache
https://www.quietus.icu/proxy-config-hub/v2/rename.js#profile=airport&subscriptionFallback=MyAirport&noCache
https://www.quietus.icu/proxy-config-hub/v2/rename.js#profile=self_hosted&noCache
```

## 11. 严格 DSL 与 Mihomo 透传

所有项目对象默认 strict：

```yaml
group:
  templete: proxy_service # 拼写错误，构建失败
```

只有显式 `mihomo` 对象允许未建模的原生字段：

```yaml
group:
  id: special
  template: proxy_service
  mihomo:
    future-option: true
```

透传规则：

- 不能覆盖 `name`、`type`、`proxies` 等由领域编译器拥有的关键字段。
- 不能包含 `target-group` 等项目私有字段。
- 最终输出必须通过 Mihomo 官方配置测试。
- 常用的新字段稳定后应提升为正式 schema，不长期滥用透传区。

## 12. YAML 语法限制

为了让配置可读、可定位、可迁移：

- 只接受 YAML 1.2 单文档。
- 禁止自定义 tags。
- 禁止跨文件 include。
- 禁止 YAML merge key 和 alias/anchor 继承；复用通过项目模板表达。
- duplicate keys 直接报错。
- 文件编码必须是 UTF-8。
- 不依赖解析器隐式日期类型；日期如有需要必须写成字符串。

## 13. 编译阶段

```text
1. Discover（仅按 manifest）
2. Parse YAML + source locations
3. Zod structural validation
4. Resolve files and stable IDs
5. Expand group/provider templates
6. Build normalized IR
7. Semantic validation
8. Emit runtime data and publication assets
```

语义校验至少覆盖：

- 全局 ID/名称唯一性。
- module、group、provider、source、template 引用存在。
- group layout 和 rule pipeline 精确覆盖。
- fallback 唯一且最后。
- provider 输出 path/ID 唯一。
- rule target 合法。
- 内置目标使用允许列表。
- selector/regex 合法。
- topology 无环、landing/transit 互斥。
- runtime target/apply 组合合法。
- `mihomo` 透传不能覆盖领域拥有字段。
- 公共 URL 不含凭据。
- 所有 YAML（包括 `mihomo` 透传区）拒绝非空 `secret`、`token`、`password`、`Authorization`、私钥等敏感字段。

## 14. 输出确定性

相同源码、依赖锁文件、环境变量和 git commit 必须产生结构相同的 bundle 数据与配置输出。

- 不读取当前时间参与 bundle 逻辑；构建时间只写 manifest 元数据。
- 不在构建时拉取远程 provider 内容。
- 不按文件系统枚举顺序决定模块或规则顺序。
- 不在序列化时自动排序有业务顺序的对象/数组。
- golden 比较忽略 manifest 中明确标记为非确定性的构建时间字段。
