import { describe, expect, it } from "vitest";
import { z } from "zod";

import { CONFIG_ROOT } from "../../../src/build/paths.ts";
import { compileProject } from "../../../src/compiler/compile-project.ts";
import { compileOverride } from "../../../src/runtime/override/index.ts";

const project = compileProject(CONFIG_ROOT);
const groupsSchema = z.array(z.object({ name: z.string(), proxies: z.array(z.string()) }));

function routing(...names: string[]) {
  const proxies = names.map((name) => ({ name, type: "socks5" }));
  const { config } = compileOverride({ proxies }, project);
  const groups = groupsSchema.parse(config["proxy-groups"]);
  return {
    members: new Map(groups.map((group) => [group.name, group.proxies])),
    rules: z.array(z.string()).parse(config["rules"]),
    providers: config["rule-providers"],
  };
}

describe("业务分流和默认出口", () => {
  const { members, rules, providers } = routing("Transit-01", "Relay-01", "普通-01");
  const accounts = [
    "🤖 AI 服务",
    "🔍 谷歌服务",
    "🐱 开发服务",
    "🐦 推特/X",
    "📘 Meta 系",
    "🎙️ Discord",
    "🎵 TikTok",
    "👽 Reddit",
    "💳 购物与金融",
  ];

  function expectBefore(first: string, second: string) {
    expect(rules.filter((rule) => rule === first || rule === second)).toEqual([first, second]);
  }

  it("稳定出口组默认走落地，单中转无需自动回退", () => {
    for (const group of accounts) expect(members.get(group)?.[0], group).toBe("🚪 落地");
    expect(members.get("🔀 中转")).toEqual(["Transit-01"]);
    expect(members.has("🔄 自动回退")).toBe(false);
    expect(members.get("🚪 落地")).toEqual(["Relay-01"]);
  });

  it("开发资源和苹果服务复用微软服务的顺序，可经代理选择手动指定中转节点", () => {
    const standard = members.get("Ⓜ️ 微软服务");
    expect(standard?.slice(0, 5)).toEqual([
      "🚀 代理选择",
      "🔧 手动选择",
      "⚡ 自动选择",
      "DIRECT",
      "🚪 落地",
    ]);
    expect(members.get("🍏 苹果服务")).toEqual(standard);
    expect(members.get("📥 开发资源")).toEqual(standard);
    expect(members.get("🚀 代理选择")).toContain("🔧 手动选择");
    expect(members.get("🔧 手动选择")).toContain("Transit-01");
  });

  it.each([["Transit-01"], ["Relay-01"], ["普通-02"]])(
    "链路不完整时账号与开发资源都回退到代理选择（%s）",
    (name) => {
      const fallback = routing(name, "普通-01").members;
      expect(fallback.has("🔀 中转")).toBe(false);
      expect(fallback.has("🔄 自动回退")).toBe(false);
      expect(fallback.has("🚪 落地")).toBe(false);
      for (const group of [...accounts, "📥 开发资源", "🍏 苹果服务", "Ⓜ️ 微软服务"]) {
        expect(fallback.get(group)?.[0], group).toBe("🚀 代理选择");
      }
    },
  );

  it("购物、支付和加密货币共用选择器，AWS 先于 Amazon 匹配", () => {
    for (const name of ["🛒 购物平台", "💳 支付服务", "🔐 加密货币", "☁️ 云服务"]) {
      expect(members.has(name), name).toBe(false);
    }
    for (const id of ["amazon", "ebay", "paypal", "stripe", "wise", "category-cryptocurrency"]) {
      expect(rules).toContain(`RULE-SET,${id},💳 购物与金融`);
    }
    expectBefore("RULE-SET,aws,🌐 国外服务", "RULE-SET,amazon,💳 购物与金融");
    expectBefore("RULE-SET,imdb,🌐 国外服务", "RULE-SET,amazon,💳 购物与金融");
    expect(providers).not.toHaveProperty("redotpay");
  });

  it("网盘合集先于云托管，OneDrive 跟随微软，Notion 回到地区规则", () => {
    const storage = "RULE-SET,category-netdisk-!cn,📦 网盘存储";
    expect(members.get("📦 网盘存储")?.[0]).toBe("🚀 代理选择");
    expect(rules.filter((rule) => rule.endsWith(",📦 网盘存储"))).toEqual([storage]);
    expectBefore("RULE-SET,onedrive,Ⓜ️ 微软服务", storage);
    expectBefore("RULE-SET,google,🔍 谷歌服务", storage);
    expectBefore(storage, "RULE-SET,aws,🌐 国外服务");
    expect(providers).not.toHaveProperty("notion");
    expect(providers).not.toHaveProperty("dropbox");
  });

  it("上海迪士尼走国内服务，Hulu 由 Disney 集合统一处理", () => {
    expectBefore("RULE-SET,disney-cn,🔒 国内服务", "RULE-SET,disney,🧞‍♂️ Disney+");
    expect(providers).toHaveProperty("disney-cn.url", expect.stringContaining("/disney@cn.mrs"));
    expect(providers).not.toHaveProperty("hulu");
  });

  it("Steam 大陆规则直连优先于通用规则，保留商店和社区的出口选择", () => {
    expectBefore("RULE-SET,steam-cn,DIRECT", "RULE-SET,steam,🎮 Steam");
    expect(providers).toHaveProperty("steam-cn.url", expect.stringContaining("/steam@cn.mrs"));
  });

  it("游戏平台大陆下载默认直连，Epic 下载和静态资源先于 PC 游戏匹配", () => {
    const china = "RULE-SET,game-download-cn,🔒 国内服务";
    expect(members.get("🔒 国内服务")?.[0]).toBe("DIRECT");
    expectBefore("RULE-SET,steam-cn,DIRECT", china);
    expectBefore(china, "RULE-SET,steam,🎮 Steam");
    expect(providers).toHaveProperty(
      "game-download-cn.url",
      expect.stringContaining("/category-game-platforms-download@cn.mrs"),
    );
    for (const rule of [
      "AND,((RULE-SET,bulk),(RULE-SET,epicgames)),DIRECT",
      "AND,((RULE-SET,game-download),(OR,((RULE-SET,epicgames),(DOMAIN-KEYWORD,epicgames)))),DIRECT",
      "AND,((RULE-SET,epicgames),(RULE-SET,static-cdn),(DOMAIN-REGEX,^cdn[0-9]*[.])),DIRECT",
    ]) {
      expectBefore(china, rule);
      expectBefore(rule, "RULE-SET,epicgames,🖥️ PC 游戏");
    }
  });

  it.each([
    ["google-gemini", "AND,((RULE-SET,google-cn),(RULE-SET,bulk)),DIRECT", "google"],
    ["icloud", "AND,((RULE-SET,apple-update),(RULE-SET,apple-cn)),DIRECT", "apple"],
    [
      "developer-downloads",
      "AND,((RULE-SET,jetbrains-cn),(DOMAIN-KEYWORD,download)),DIRECT",
      "jetbrains",
    ],
    ["onedrive", "AND,((RULE-SET,ms-cdn),(RULE-SET,microsoft)),DIRECT", "microsoft"],
  ])("下载例外排在 %s 之后、厂商通用规则之前", (priority, exception, vendor) => {
    const index = rules.indexOf(exception);
    const first = rules.findIndex((rule) => rule.startsWith(`RULE-SET,${priority},`));
    expect(first).toBeGreaterThanOrEqual(0);
    expect(index).toBeGreaterThan(first);
    expect(index).toBeLessThan(rules.findIndex((rule) => rule.startsWith(`RULE-SET,${vendor},`)));
  });

  it("交集中的规则集必须存在，辅助集合不能单独触发分流", () => {
    const referenced = new Set<string>();
    for (const rule of rules) {
      for (const [, id] of rule.matchAll(/\(RULE-SET,([^,)]+)\)/gu)) {
        if (id === undefined) throw new Error("规则集名称缺失");
        expect(providers).toHaveProperty(id);
        referenced.add(id);
      }
    }
    for (const id of [
      "bulk",
      "game-download",
      "static-cdn",
      "google-cn",
      "apple-update",
      "apple-cn",
      "jetbrains-cn",
      "ms-cdn",
    ]) {
      expect(referenced.has(id), id).toBe(true);
      expect(
        rules.some((rule) => rule.startsWith(`RULE-SET,${id},`)),
        id,
      ).toBe(false);
    }
  });

  it("TikTok 和 Reddit 各用一个选择器，广告优先，其余五项共用其他社交", () => {
    const ads = "RULE-SET,category-ads-all,🛑 广告拦截";
    expectBefore(ads, "RULE-SET,tiktok,🎵 TikTok");
    expectBefore(ads, "RULE-SET,reddit,👽 Reddit");
    expect(members.get("💬 其他社交")?.[0]).toBe("🚀 代理选择");
    expect(rules.filter((rule) => rule.endsWith(",💬 其他社交"))).toEqual(
      ["line", "linkedin", "snap", "pinterest", "tumblr"].map((id) => `RULE-SET,${id},💬 其他社交`),
    );
  });

  it("教育和新闻不再单列，先按所属服务和地区匹配，最后才到漏网之鱼", () => {
    expect(members.has("🎓 教育服务")).toBe(false);
    expect(members.has("📰 新闻资讯")).toBe(false);
    for (const id of [
      "category-scholar-!cn",
      "coursera",
      "udemy",
      "edx",
      "khanacademy",
      "wikimedia",
      "bbc",
      "cnn",
      "nytimes",
      "wsj",
      "bloomberg",
    ]) {
      expect(providers).not.toHaveProperty(id);
    }
    const global = "RULE-SET,geolocation-!cn,🌐 国外服务";
    expectBefore("RULE-SET,google,🔍 谷歌服务", global);
    expectBefore(global, "MATCH,🐟 漏网之鱼");
    expectBefore("RULE-SET,cn,🔒 国内服务", "MATCH,🐟 漏网之鱼");
  });

  it("谷歌账号覆盖 Gemini 和 YouTube 登录，Grok 和 Meta AI 仍优先匹配 AI", () => {
    const ai = "RULE-SET,category-ai-chat-!cn,🤖 AI 服务";
    expectBefore("RULE-SET,google-gemini,🔍 谷歌服务", ai);
    expectBefore("RULE-SET,youtube-login,🔍 谷歌服务", "RULE-SET,youtube,📹 油管视频");
    expect(providers).toHaveProperty("youtube-login.payload", ["accounts.youtube.com"]);
    expectBefore(ai, "RULE-SET,twitter,🐦 推特/X");
    expectBefore(ai, "RULE-SET,meta-accounts,📘 Meta 系");
    expect(rules).toContain("RULE-SET,threads,📘 Meta 系");
    expect(rules).toContain("RULE-SET,messenger,📘 Meta 系");
  });

  it("两种 Copilot 各跟随所属账号，设计素材站先于 AI 合集匹配", () => {
    const ai = "RULE-SET,category-ai-chat-!cn,🤖 AI 服务";
    expectBefore("RULE-SET,github-copilot,🐱 开发服务", ai);
    expectBefore("RULE-SET,bing,Ⓜ️ 微软服务", ai);
    expectBefore("RULE-SET,envato,🌐 国外服务", ai);
  });

  it("开发资源先于通用 AI、代码托管和镜像仓库规则", () => {
    const ai = "RULE-SET,category-ai-chat-!cn,🤖 AI 服务";
    const downloads = "RULE-SET,developer-downloads,📥 开发资源";
    expectBefore(downloads, ai);
    expectBefore(downloads, "RULE-SET,github,🐱 开发服务");
    expectBefore(downloads, "RULE-SET,docker,🐱 开发服务");
    expect(providers).toHaveProperty(
      "developer-downloads.payload",
      expect.arrayContaining([
        "release-assets.githubusercontent.com",
        "files.pythonhosted.org",
        "us.aws.cdn.hf.co",
      ]),
    );
  });

  it("云控制台和验证服务优先于通用托管服务，Azure 账号跟随微软", () => {
    expectBefore("RULE-SET,cloud-accounts,🐱 开发服务", "RULE-SET,cloudflare,🌐 国外服务");
    expectBefore("RULE-SET,cloud-accounts,🐱 开发服务", "RULE-SET,aws,🌐 国外服务");
    expectBefore("RULE-SET,azure-accounts,Ⓜ️ 微软服务", "RULE-SET,azure,🌐 国外服务");
    expectBefore("RULE-SET,amazon,💳 购物与金融", "RULE-SET,cloudflare-ip,🌐 国外服务,no-resolve");
    expect(providers).toHaveProperty(
      "cloud-accounts.payload",
      expect.arrayContaining(["+.challenges.cloudflare.com", "stun.cloudflare.com"]),
    );
  });
});
