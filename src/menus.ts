import type { Policy } from "./policy.ts";
import { regionCode } from "./regions.ts";

// 构建时确定两端共用的图标。只给实际配置的地区生成旗帜和自动组图标。
export function groupIcons(policy: Policy, regions: string[]) {
  const icons = { ...policy["generated-icons"] };
  for (const { name, icon } of policy.groups) {
    if (icon) icons[name] = icon;
  }
  for (const region of regions) {
    icons[region] ??= `https://flagcdn.com/w160/${regionCode(region).toLowerCase()}.png`;
    icons[region + "自动"] = icons[region];
  }
  return icons;
}

export interface Menu {
  name: string;
  proxies: string[];
}

export function menuPlan({ groups, menus }: Policy): Menu[] {
  return groups.map(({ name, menu }) => ({ name, proxies: menus[menu] ?? [] }));
}

// 两端沿用同一份候选顺序。写成 [美国, 地区] 时，美国优先且只出现一次。
export function expandMenus(menus: Menu[], regions: string[], available: string[]): Menu[] {
  const known = new Set([
    ...available,
    ...regions,
    ...menus.map((m) => m.name),
    "DIRECT",
    "REJECT",
  ]);
  return menus.map(({ name, proxies }) => {
    const entries = proxies
      .flatMap((p) => (p === "地区" ? regions : [p]))
      .filter((p) => known.has(p));
    return { name, proxies: [...new Set(entries)] };
  });
}
