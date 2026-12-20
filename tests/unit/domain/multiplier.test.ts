import { describe, expect, it } from "vitest";

import { extractMultiplier } from "../../../src/domain/node/index.ts";

describe("节点倍率", () => {
  it.each([
    ["HK 3× 01", "3"],
    ["HK 3× 02", "3"],
    ["8× 07", "8"],
    ["10× 01", "10"],
    ["[示例机场] 🇭🇰 HK [trojan] 0.5× 100", "0.5"],
    ["HK4x 08", "4"],
    ["HK×4", "4"],
    ["HK×4.5", "4.5"],
    ["US×0.5 08", "0.5"],
    ["香港 3 × 09", "3"],
    ["香港 4.5倍 01", "4.5"],
    ["香港 01 倍率： 4.0", "4.0"],
    ["香港 01 x3", "3"],
    ["香港 02 X: 0.75", "0.75"],
    ["香港 03 [×6]", "6"],
    ["香港 x2 4× 01", "2"],
  ])("区分倍率和节点序号 %s", (name, raw) => {
    expect(extractMultiplier(name)).toEqual({ value: Number(raw), label: `${raw}×` });
  });

  it.each([
    "HK 1× 09",
    "HK 0× 09",
    "香港 倍率 1.0",
    "HK 04",
    "MEGABOX 09",
    "Netflix 12",
    "Max4",
    "HK 08 XHTTP",
    "SS2022 XHTTP",
    "HK 1920x1080",
    "HK 1920×1080",
    "HK×4K",
    "HK x4K",
  ])("忽略默认值、无效倍率和非倍率标记 %s", (name) => {
    expect(extractMultiplier(name)).toBeUndefined();
  });
});
