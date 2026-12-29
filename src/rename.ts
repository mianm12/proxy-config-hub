import labels from "../data/labels.json" with { type: "json" };
import vendors from "../data/vendors.json" with { type: "json" };
import { identify, renameFields, type NodeConfig, type ProxyNode } from "./nodes.ts";

type Field = (typeof renameFields)[number];
type Display = NodeConfig["rename"];

function displayOptions(defaults: Display, args: unknown) {
  if (!args || typeof args !== "object") return defaults;
  const raw = "fields" in args ? args.fields : undefined;
  const fields = typeof raw === "string" ? raw.split(",").map((field) => field.trim()) : raw;
  const valid = (field: unknown): field is Field => renameFields.some((key) => key === field);
  return {
    ...defaults,
    fields:
      Array.isArray(fields) && fields.length && fields.every(valid) ? fields : defaults.fields,
    sep: "sep" in args && typeof args.sep === "string" ? args.sep : defaults.sep,
  };
}

function alias(table: Record<string, string>, key: string) {
  return Object.prototype.hasOwnProperty.call(table, key) ? (table[key] ?? key) : key;
}

// 只用原名里的独立词。按词表顺序选一个，避免把 PRO-WEE 简化成 Pro。
function matcher(dictionary: Record<string, string[]>) {
  const rules = Object.entries(dictionary).map(([label, words]) => {
    const terms = [label, ...words].map((term) => {
      const literal = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return /^[a-z0-9]/i.test(term) ? "(?<![a-z0-9])" + literal + "(?![a-z0-9])" : literal;
    });
    return { label, pattern: new RegExp(terms.join("|"), "i") };
  });
  return (name: string) => rules.find((rule) => rule.pattern.test(name));
}

const vendorOf = matcher(vendors.vendors);
const tierOf = matcher(vendors.tiers);

function protocol(node: ProxyNode, aliases: Display["aliases"]) {
  const text = (key: string) => (typeof node[key] === "string" ? node[key] : "");
  const type = alias(labels.type, text("type").toLowerCase());
  const transport = alias(labels.transport, text("network").toLowerCase());
  const reality = Boolean(node["reality-opts"]) || text("security").toLowerCase() === "reality";
  const tls = node["tls"] === true || text("security").toLowerCase() === "tls";
  const security = reality ? "REALITY" : tls ? "TLS" : "";
  const flow = /vision/i.test(text("flow")) ? "Vision" : text("flow");
  const full = [type, transport, security, flow].filter(Boolean).join("+");
  return { type, transport, security, flow, protocol: alias(aliases.protocol, full) };
}

function format(
  node: ProxyNode,
  options: NodeConfig,
  { fields, sep, extraTags, aliases }: Display,
) {
  const name = node.name.normalize("NFKC").toLowerCase();
  const vendor = vendorOf(name);
  const tier = vendor && tierOf(name);
  // 先隔开档位，避免 W1.4x 被当成 1.4 倍。
  const facts = identify(tier ? { ...node, name: name.replace(tier.pattern, " ") } : node, options);
  const matches = (words: string[], table: Record<string, string>) =>
    [...new Set(words)]
      .filter((word) => name.includes(word.toLowerCase()))
      .map((word) => alias(table, word))
      .filter(Boolean)
      .join("+");
  const parts = {
    ...facts,
    region: facts.region || "其他",
    role: { ordinary: "", self: "自建", exit: "落地" }[facts.role],
    vendor: vendor ? alias(aliases.vendor ?? {}, vendor.label) : "",
    tier: tier ? alias(aliases.tier ?? {}, tier.label) : "",
    manual: facts.manual ? "手选" : "",
    multiplier:
      facts.multiplier === undefined || facts.multiplier === 1
        ? ""
        : String(facts.multiplier) + "x",
    ...protocol(node, aliases),
    line: matches(labels.line, aliases.line),
    tags: matches([...labels.tags, ...extraTags], aliases.tags),
  };
  // 保留公告原文，防止下游把改名后的公告误当作节点。
  const numbered = !facts.notice && fields.includes("number");
  const render = (number: string) => {
    if (facts.notice) return node.name;
    const values: string[] = [];
    for (const field of fields) {
      const value = field === "number" ? number : parts[field];
      if (!value) continue;
      // 点号连接两个数字会产生歧义。用「10.x3」避免把编号 10 和 3 倍读成 10.3 倍。
      if (field === "multiplier" && sep === "." && /[0-9]$/.test(values[values.length - 1] ?? "")) {
        values.push("x" + value.slice(0, -1));
      } else values.push(value);
    }
    return values.join(sep) || node.name;
  };
  const title = render(facts.number);
  return { node, title, numbered, missing: numbered && !facts.number, render };
}

export function rename(proxies: ProxyNode[], options: NodeConfig, args?: unknown): ProxyNode[] {
  const display = displayOptions(options.rename, args);
  const rows = proxies.map((node) => format(node, options, display));
  // 先为整批原编号留位，避免前面的无号节点占用后面的原编号。
  const reserved = new Set(rows.filter((row) => !row.missing).map((row) => row.title));
  const used = new Set<string>();
  const counters = new Map<string, number>();
  return rows.map(({ node, title, numbered, missing, render }) => {
    let name = title;
    if (missing || used.has(title)) {
      const key = numbered ? render("") : title;
      let index = counters.get(key) ?? 0;
      do {
        const number = String(++index).padStart(2, "0");
        name = numbered ? render(number) : title + display.sep + number;
      } while (reserved.has(name) || used.has(name));
      counters.set(key, index);
    }
    used.add(name);
    return { ...node, name };
  });
}
