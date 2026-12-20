import fs from "node:fs";
import path from "node:path";

import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { compileProject } from "../../../src/compiler/compile-project.ts";
import { compileOverride } from "../../../src/runtime/override/index.ts";

const configSchema = z.looseObject({ proxies: z.array(z.unknown()) });
const realIpRuleSets = "rule-set:router-management,home-lan,private,time-sync";
const directDnsRuleSets = "rule-set:time-sync,cn,geolocation-cn";
const voiceProviderUrl = "https://ruleset.skk.moe/LegacyClashPremium/ip/ai.txt";
const timeDomains = [
  "time.apple.com",
  "time-macos.apple.com",
  "time-ios.apple.com",
  "time.asia.apple.com",
  "time.windows.com",
  "time.cloudflare.com",
  "time.google.com",
  "time.nist.gov",
  "+.pool.ntp.org",
];
const fixtureSchema = z.object({
  cases: z.array(
    z.object({
      name: z.string(),
      config: configSchema.optional(),
      template: z.boolean().optional(),
    }),
  ),
});
const goldenSchema = z.object({
  fixture: z.string(),
  cases: z.array(
    z.object({
      name: z.string(),
      config: z.looseObject({}),
      logs: z.array(z.unknown()),
    }),
  ),
});

function readJson(file: string): unknown {
  return JSON.parse(fs.readFileSync(file, "utf8")) as unknown;
}

function loadTemplateConfig(): z.infer<typeof configSchema> {
  const template = configSchema.parse(
    parse(
      fs.readFileSync(
        path.resolve(process.cwd(), "tests/fixtures/override/full-example-input.yaml"),
        "utf8",
      ),
    ),
  );
  return { proxies: template.proxies };
}

describe("override 行为回归", () => {
  const project = compileProject(path.resolve(process.cwd(), "config"));
  const fixtureRoot = path.resolve(process.cwd(), "tests/fixtures/override");
  const expectedRoot = path.resolve(process.cwd(), "tests/expected/override");
  const expectedNames = fs
    .readdirSync(expectedRoot)
    .filter((name) => name.endsWith(".json"))
    .sort();

  it("补全部分客户端配置并保留显式关闭与端口，缺省启用 Fake-IP 持久化", () => {
    const input = {
      ...loadTemplateConfig(),
      "mixed-port": 22227,
      tun: { enable: false, stack: "gvisor" },
      profile: { "store-selected": false },
    };
    const snapshot = structuredClone(input);
    const result = compileOverride(input, project).config;
    expect(result["mixed-port"]).toBe(22227);
    expect(result["tun"]).toMatchObject({
      enable: false,
      stack: "gvisor",
      mtu: 1500,
      "inet6-address": ["fdfe:dcba:9876::1/126"],
      "auto-route": true,
      "dns-hijack": ["any:53", "tcp://any:53"],
    });
    expect(result["profile"]).toEqual({ "store-selected": false, "store-fake-ip": true });
    expect(
      compileOverride({ ...input, profile: { "store-fake-ip": false } }, project).config["profile"],
    ).toEqual({ "store-selected": true, "store-fake-ip": false });
    expect(
      compileOverride({ ...input, tun: { ...input.tun, mtu: 1400 } }, project).config["tun"],
    ).toHaveProperty("mtu", 1400);
    expect(input).toEqual(snapshot);
  });

  it("TUN 接管 IPv6，DNS 保持关闭 AAAA 并使用加密引导，保留域名分流", () => {
    const result = compileOverride(loadTemplateConfig(), project).config;
    const direct = ["https://dns.alidns.com/dns-query#DIRECT", "https://doh.pub/dns-query#DIRECT"];
    const policy = z
      .object({ "nameserver-policy": z.record(z.string(), z.array(z.string())) })
      .parse(result["dns"])["nameserver-policy"];
    expect(result["dns"]).toMatchObject({
      ipv6: false,
      "enhanced-mode": "fake-ip",
      "default-nameserver": [
        "https://223.5.5.5/dns-query#DIRECT",
        "https://1.12.12.12/dns-query#DIRECT",
      ],
      nameserver: [
        "https://cloudflare-dns.com/dns-query#🚀 代理选择",
        "https://dns.google/dns-query#🚀 代理选择",
      ],
      "proxy-server-nameserver": [
        "https://223.5.5.5/dns-query#DIRECT",
        "https://doh.pub/dns-query#DIRECT",
      ],
      "direct-nameserver": direct,
      "direct-nameserver-follow-policy": true,
    });
    expect(result["dns"]).toHaveProperty(
      "fake-ip-filter",
      expect.arrayContaining([realIpRuleSets, "+.local"]),
    );
    expect(policy).toMatchObject({
      "asusrouter.com,www.asusrouter.com,router.asus.com": [
        "192.168.50.1#DIRECT&disable-ipv6=true",
      ],
      "miwifi.com,www.miwifi.com": ["192.168.31.1#DIRECT"],
      "tplogin.cn,+.tplinkwifi.net,routerlogin.com,www.routerlogin.com,+.tendawifi.com,+.peiluyou.com":
        ["192.168.1.1#DIRECT", "192.168.0.1#DIRECT"],
      "+.zte.home": ["192.168.5.1#DIRECT"],
      "+.hiwifi.com": ["192.168.199.1#DIRECT"],
      "+.phicomm.me": ["192.168.2.1#DIRECT"],
      "+.leike.cc": ["192.168.0.1#DIRECT", "192.168.1.1#DIRECT"],
      [directDnsRuleSets]: direct,
    });
    expect(result["ipv6"]).toBe(true);
    expect(result["tun"]).toMatchObject({
      stack: "mips",
      "inet6-address": ["fdfe:dcba:9876::1/126"],
      "auto-route": true,
      "strict-route": true,
      "dns-hijack": ["any:53", "tcp://any:53"],
    });
    expect(result["dns"]).not.toHaveProperty("fallback");

    const routers = z
      .object({
        "router-management": z.object({
          type: z.literal("inline"),
          behavior: z.literal("domain"),
          format: z.literal("yaml"),
          payload: z.array(z.string()),
        }),
      })
      .parse(result["rule-providers"])["router-management"];
    const keys = Object.keys(policy);
    expect(keys.slice(7)).toEqual(["rule-set:home-lan", "captive.apple.com", directDnsRuleSets]);
    const routerDomains = keys.slice(0, 7).flatMap((key) => key.split(","));
    expect(routers.payload).toHaveLength(15);
    expect(routerDomains.sort()).toEqual([...routers.payload].sort());
    for (const unrelated of ["+.ts.net", "+.local", "+.lan"]) {
      expect(routers.payload).not.toContain(unrelated);
    }
  });

  it("家庭 DNS、Fake-IP 排除和私有网络分流共用限定范围的内联规则", () => {
    const { config } = compileOverride(loadTemplateConfig(), project);
    expect(config["dns"]).toMatchObject({
      "nameserver-policy": { "rule-set:home-lan": ["192.168.50.1#DIRECT"] },
    });
    expect(config["dns"]).toHaveProperty(
      "fake-ip-filter",
      expect.arrayContaining([realIpRuleSets]),
    );
    expect(config["rule-providers"]).toHaveProperty("home-lan", {
      type: "inline",
      behavior: "domain",
      format: "yaml",
      payload: ["+.lan", "+.home.arpa", "+.50.168.192.in-addr.arpa"],
    });
    const rules = z.array(z.string()).parse(config["rules"]);
    expect(rules.slice(0, 5)).toEqual([
      "RULE-SET,category-ads-all,🛑 广告拦截",
      "RULE-SET,router-management,🏠 私有网络",
      "RULE-SET,home-lan,🏠 私有网络",
      "RULE-SET,private,🏠 私有网络",
      "RULE-SET,private-ip,🏠 私有网络,no-resolve",
    ]);
  });

  it("私有地址和 Telegram 嗅探例外复用分流的 IP 规则集", () => {
    const { config } = compileOverride(loadTemplateConfig(), project);
    expect(config["sniffer"]).toHaveProperty("skip-dst-address", [
      "rule-set:private-ip",
      "rule-set:telegram-ip",
    ]);
    expect(config["rule-providers"]).toMatchObject({
      "private-ip": { type: "http", behavior: "ipcidr" },
      "telegram-ip": { type: "http", behavior: "ipcidr" },
    });
    expect(config["rules"]).toContain("RULE-SET,telegram-ip,📲 电报消息,no-resolve");
  });

  it("语音地址仅按 UDP 3478 和 TCP 443 匹配，无需为业务域名解析 IP", () => {
    const { config } = compileOverride(loadTemplateConfig(), project);
    expect(config["rule-providers"]).toHaveProperty("chatgpt-voice", {
      type: "http",
      behavior: "classical",
      format: "text",
      path: "./ruleset/chatgpt-voice.txt",
      url: voiceProviderUrl,
      proxy: "🚀 代理选择",
      interval: 43200,
    });
    const rules = z.array(z.string()).parse(config["rules"]);
    const voice = rules.filter((rule) => rule.includes(",chatgpt-voice,"));
    expect(voice).toEqual([
      "AND,((NETWORK,UDP),(DST-PORT,3478),(IP-CIDR,0.0.0.0/0,no-resolve),(RULE-SET,chatgpt-voice,no-resolve)),🤖 AI 服务",
      "AND,((NETWORK,TCP),(DST-PORT,443),(IP-CIDR,0.0.0.0/0,no-resolve),(RULE-SET,chatgpt-voice,no-resolve)),🤖 AI 服务",
    ]);
    const lastAiDomain = rules.indexOf("RULE-SET,category-ai-chat-!cn,🤖 AI 服务");
    expect(lastAiDomain).toBeGreaterThanOrEqual(0);
    expect(rules.slice(lastAiDomain + 1, lastAiDomain + 1 + voice.length)).toEqual(voice);
    expect(rules.indexOf("MATCH,🐟 漏网之鱼")).toBeGreaterThan(lastAiDomain + voice.length);
  });

  it("macOS 联网检测使用系统 DNS 和真实 IP，校时只直连指定域名的 UDP 123", () => {
    const { config } = compileOverride(loadTemplateConfig(), project);
    const dns = z
      .object({
        "nameserver-policy": z.record(z.string(), z.array(z.string())),
        "fake-ip-filter": z.array(z.string()),
      })
      .parse(config["dns"]);
    const rules = z.array(z.string()).parse(config["rules"]);
    const policy = dns["nameserver-policy"];
    expect(Object.keys(policy).filter((key) => policy[key]?.includes("system"))).toEqual([
      "captive.apple.com",
    ]);
    expect(dns["fake-ip-filter"]).toEqual(
      expect.arrayContaining(["captive.apple.com", realIpRuleSets]),
    );
    expect(policy[directDnsRuleSets]).toEqual([
      "https://dns.alidns.com/dns-query#DIRECT",
      "https://doh.pub/dns-query#DIRECT",
    ]);
    expect(config["rule-providers"]).toHaveProperty("time-sync", {
      type: "inline",
      behavior: "domain",
      format: "yaml",
      payload: timeDomains,
    });
    expect(rules.slice(5, 7)).toEqual([
      "DOMAIN,captive.apple.com,DIRECT",
      "AND,((NETWORK,UDP),(DST-PORT,123),(RULE-SET,time-sync)),DIRECT",
    ]);
    expect(rules).not.toContain("RULE-SET,time-sync,DIRECT");
  });

  it("优先使用漏网之鱼，仅在 UDP 无可用出口时拒绝", () => {
    const { config } = compileOverride(loadTemplateConfig(), project);
    const rules = z.array(z.string()).parse(config["rules"]);
    expect(rules.slice(-2)).toEqual(["MATCH,🐟 漏网之鱼", "NETWORK,UDP,REJECT"]);
    expect(rules.filter((rule) => rule === "NETWORK,UDP,REJECT")).toHaveLength(1);
  });

  it("关闭 UDP 保护时仍以单条 MATCH 结束", () => {
    const { config } = compileOverride(loadTemplateConfig(), {
      ...project,
      rejectUnsupportedUdp: false,
    });
    const rules = z.array(z.string()).parse(config["rules"]);
    expect(rules.at(-1)).toBe("MATCH,🐟 漏网之鱼");
    expect(rules).not.toContain("NETWORK,UDP,REJECT");
  });

  for (const fixtureFile of expectedNames) {
    const fixtureId = path.basename(fixtureFile, ".json");
    const fixture = fixtureSchema.parse(readJson(path.join(fixtureRoot, fixtureFile)));
    const golden = goldenSchema.parse(readJson(path.join(expectedRoot, fixtureFile)));

    it(`${fixtureId} 生成审阅后的预期配置`, () => {
      expect(golden.fixture).toBe(fixtureId);
      expect(fixture.cases).toHaveLength(golden.cases.length);

      fixture.cases.forEach((fixtureCase, index) => {
        const goldenCase = golden.cases[index];
        const input = fixtureCase.template === true ? loadTemplateConfig() : fixtureCase.config;
        expect(input, `${fixtureCase.name} 缺少输入配置`).toBeDefined();
        expect(goldenCase?.name).toBe(fixtureCase.name);

        const inputSnapshot = structuredClone(input);
        const result = compileOverride(input, project);

        expect(input).toEqual(inputSnapshot);
        expect(result.config["ipv6"]).toBe(true);
        expect(result.config["dns"]).toHaveProperty("ipv6", false);
        expect(result.config["proxy-groups"]).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              type: "url-test",
              url: "https://www.gstatic.com/generate_204",
              "expected-status": 204,
              interval: 300,
              tolerance: 50,
              lazy: true,
            }),
          ]),
        );
        expect(result.config["geox-url"]).toEqual({
          geoip: "https://cdn.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geoip.dat",
          geosite: "https://cdn.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geosite.dat",
          mmdb: "https://cdn.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/country.mmdb",
          asn: "https://github.com/xishang0128/geoip/releases/download/latest/GeoLite2-ASN.mmdb",
        });
        const providers = z
          .record(
            z.string(),
            z.union([
              z.looseObject({
                type: z.literal("http"),
                url: z.string(),
                proxy: z.literal("🚀 代理选择"),
                interval: z.union([z.literal(86400), z.literal(43200)]),
              }),
              z.looseObject({
                type: z.literal("inline"),
                payload: z.array(z.string()),
                proxy: z.never().optional(),
              }),
            ]),
          )
          .parse(result.config["rule-providers"]);
        expect(Object.keys(providers)).toHaveLength(109);
        const remoteProviders = Object.values(providers).filter(
          (provider) => provider.type === "http",
        );
        expect(remoteProviders).toHaveLength(99);
        expect(result.config["proxy-groups"]).toContainEqual(
          expect.objectContaining({ name: "🚀 代理选择", type: "select" }),
        );
        for (const [id, provider] of Object.entries(providers)) {
          if (provider.type === "http") {
            expect(provider.interval).toBe(id === "chatgpt-voice" ? 43200 : 86400);
          }
        }
        const sukka = remoteProviders.filter(({ url }) =>
          url.startsWith("https://ruleset.skk.moe/"),
        );
        expect(sukka.map(({ url }) => url)).toEqual([
          voiceProviderUrl,
          "https://ruleset.skk.moe/Clash/domainset/download.txt",
          "https://ruleset.skk.moe/Clash/domainset/cdn.txt",
          "https://ruleset.skk.moe/Clash/non_ip/microsoft_cdn.txt",
        ]);
        for (const provider of remoteProviders.filter((item) => !sukka.includes(item))) {
          expect(provider.url).toMatch(
            /^https:\/\/raw\.githubusercontent\.com\/MetaCubeX\/meta-rules-dat\/meta\/geo\/(geosite|geoip)\/[^/]+\.mrs$/,
          );
        }
        expect(result.config).toEqual(goldenCase?.config);
      });
    });
  }
});
