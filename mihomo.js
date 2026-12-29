// Mihomo · Sub-Store 完整配置或本地复写任选其一。输入需含已展开的 proxies。
// 达到以下倍率只供手选。支持脚本链接参数 #manualFrom=4。
var OPTIONS = { manualFrom: 4 };

"use strict";
var ProxyConfig = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/mihomo/main.ts
  var main_exports = {};
  __export(main_exports, {
    compose: () => compose
  });

  // data/labels.json
  var labels_default = {
    patterns: {
      self: "(?:自建|\\[中转\\]|(?<![a-z])relay(?![a-z]))",
      exit: "(?:落地|(?<![a-z])exit(?![a-z]))",
      manual: "(?:手选|手动|手選|手動|manual)",
      notice: "(?:公告|剩余|剩餘|到期|流量重置|官网|官網|套餐)"
    },
    regionPatterns: {
      Korea: "(?<!North[ -])(?<![a-z])Korea(?![a-z])",
      美国: "美国(?!本土外小岛屿)",
      CN: "(?<![a-z])CN(?![a-z]|2(?![0-9]))",
      GB: "(?<![a-z0-9])GB(?![a-z])"
    },
    line: ["IPLC", "IEPL", "专线", "直连", "中转"],
    tags: ["游戏", "IPv6", "IPv4", "家宽", "原生", "三网优化", "CN2", "GIA"],
    type: {
      vless: "VLESS",
      vmess: "VMess",
      trojan: "Trojan",
      hysteria2: "Hy2",
      hy2: "Hy2",
      ss: "SS",
      ssr: "SSR",
      tuic: "TUIC",
      wireguard: "WireGuard",
      http: "HTTP",
      socks5: "SOCKS5",
      socks: "SOCKS5",
      anytls: "AnyTLS",
      snell: "Snell",
      mieru: "Mieru"
    },
    transport: {
      tcp: "",
      raw: "",
      ws: "WS",
      websocket: "WS",
      grpc: "gRPC",
      xhttp: "XHTTP",
      splithttp: "XHTTP",
      http: "HTTP",
      httpupgrade: "HTTPUpgrade",
      h2: "H2",
      quic: "QUIC"
    }
  };

  // data/regions.json
  var regions_default = {
    AD: ["安道尔", "Andorra"],
    AE: ["阿拉伯联合酋长国", "United Arab Emirates", "AE", "阿联酋", "阿聯酋", "UAE"],
    AF: ["阿富汗", "Afghanistan"],
    AG: ["安提瓜和巴布达", "Antigua & Barbuda"],
    AI: ["安圭拉", "Anguilla"],
    AL: ["阿尔巴尼亚", "Albania"],
    AM: ["亚美尼亚", "Armenia"],
    AO: ["安哥拉", "Angola"],
    AQ: ["南极洲", "Antarctica"],
    AR: ["阿根廷", "Argentina"],
    AS: ["美属萨摩亚", "American Samoa"],
    AT: ["奥地利", "Austria"],
    AU: ["澳大利亚", "Australia", "AU", "澳洲", "澳大利亞", "AUS"],
    AW: ["阿鲁巴", "Aruba"],
    AX: ["奥兰群岛", "Åland Islands"],
    AZ: ["阿塞拜疆", "Azerbaijan"],
    BA: ["波斯尼亚和黑塞哥维那", "Bosnia & Herzegovina"],
    BB: ["巴巴多斯", "Barbados"],
    BD: ["孟加拉国", "Bangladesh"],
    BE: ["比利时", "Belgium"],
    BF: ["布基纳法索", "Burkina Faso"],
    BG: ["保加利亚", "Bulgaria"],
    BH: ["巴林", "Bahrain"],
    BI: ["布隆迪", "Burundi"],
    BJ: ["贝宁", "Benin"],
    BL: ["圣巴泰勒米", "St. Barthélemy"],
    BM: ["百慕大", "Bermuda"],
    BN: ["文莱", "Brunei"],
    BO: ["玻利维亚", "Bolivia"],
    BQ: ["荷属加勒比区", "Caribbean Netherlands"],
    BR: ["巴西", "Brazil", "BR"],
    BS: ["巴哈马", "Bahamas"],
    BT: ["不丹", "Bhutan"],
    BV: ["布韦岛", "Bouvet Island"],
    BW: ["博茨瓦纳", "Botswana"],
    BY: ["白俄罗斯", "Belarus"],
    BZ: ["伯利兹", "Belize"],
    CA: ["加拿大", "Canada", "CA"],
    CC: ["科科斯（基林）群岛", "Cocos (Keeling) Islands"],
    CD: ["刚果（金）", "Congo - Kinshasa"],
    CF: ["中非共和国", "Central African Republic"],
    CG: ["刚果（布）", "Congo - Brazzaville"],
    CH: ["瑞士", "Switzerland", "CH"],
    CI: ["科特迪瓦", "Côte d’Ivoire"],
    CK: ["库克群岛", "Cook Islands"],
    CL: ["智利", "Chile"],
    CM: ["喀麦隆", "Cameroon"],
    CN: ["中国", "China", "CN", "中国大陆", "中國大陸", "中國", "Mainland China", "CHN"],
    CO: ["哥伦比亚", "Colombia"],
    CR: ["哥斯达黎加", "Costa Rica"],
    CU: ["古巴", "Cuba"],
    CV: ["佛得角", "Cape Verde"],
    CW: ["库拉索", "Curaçao"],
    CX: ["圣诞岛", "Christmas Island"],
    CY: ["塞浦路斯", "Cyprus"],
    CZ: ["捷克", "Czechia"],
    DE: ["德国", "Germany", "DE", "德國", "DEU"],
    DJ: ["吉布提", "Djibouti"],
    DK: ["丹麦", "Denmark"],
    DM: ["多米尼克", "Dominica"],
    DO: ["多米尼加共和国", "Dominican Republic"],
    DZ: ["阿尔及利亚", "Algeria"],
    EC: ["厄瓜多尔", "Ecuador"],
    EE: ["爱沙尼亚", "Estonia"],
    EG: ["埃及", "Egypt"],
    EH: ["西撒哈拉", "Western Sahara"],
    ER: ["厄立特里亚", "Eritrea"],
    ES: ["西班牙", "Spain", "ES"],
    ET: ["埃塞俄比亚", "Ethiopia"],
    FI: ["芬兰", "Finland"],
    FJ: ["斐济", "Fiji"],
    FK: ["福克兰群岛", "Falkland Islands"],
    FM: ["密克罗尼西亚", "Micronesia"],
    FO: ["法罗群岛", "Faroe Islands"],
    FR: ["法国", "France", "FR", "法國", "FRA"],
    GA: ["加蓬", "Gabon"],
    GB: ["英国", "United Kingdom", "GB", "英國", "UK", "GBR", "Britain"],
    GD: ["格林纳达", "Grenada"],
    GE: ["格鲁吉亚", "Georgia"],
    GF: ["法属圭亚那", "French Guiana"],
    GG: ["根西岛", "Guernsey"],
    GH: ["加纳", "Ghana"],
    GI: ["直布罗陀", "Gibraltar"],
    GL: ["格陵兰", "Greenland"],
    GM: ["冈比亚", "Gambia"],
    GN: ["几内亚", "Guinea"],
    GP: ["瓜德罗普", "Guadeloupe"],
    GQ: ["赤道几内亚", "Equatorial Guinea"],
    GR: ["希腊", "Greece"],
    GS: ["南乔治亚和南桑威奇群岛", "South Georgia & South Sandwich Islands"],
    GT: ["危地马拉", "Guatemala"],
    GU: ["关岛", "Guam"],
    GW: ["几内亚比绍", "Guinea-Bissau"],
    GY: ["圭亚那", "Guyana"],
    HK: ["香港", "中国香港特别行政区", "Hong Kong SAR China", "HK", "中国香港", "香港特别行政区", "中國香港", "Hong Kong", "HKG"],
    HM: ["赫德岛和麦克唐纳群岛", "Heard Island & McDonald Islands"],
    HN: ["洪都拉斯", "Honduras"],
    HR: ["克罗地亚", "Croatia"],
    HT: ["海地", "Haiti"],
    HU: ["匈牙利", "Hungary"],
    ID: ["印度尼西亚", "Indonesia", "ID", "印尼"],
    IE: ["爱尔兰", "Ireland"],
    IL: ["以色列", "Israel"],
    IM: ["马恩岛", "Isle of Man"],
    IN: ["印度", "India", "IN"],
    IO: ["英属印度洋领地", "British Indian Ocean Territory"],
    IQ: ["伊拉克", "Iraq"],
    IR: ["伊朗", "Iran"],
    IS: ["冰岛", "Iceland"],
    IT: ["意大利", "Italy", "IT"],
    JE: ["泽西岛", "Jersey"],
    JM: ["牙买加", "Jamaica"],
    JO: ["约旦", "Jordan"],
    JP: ["日本", "Japan", "JP", "JPN"],
    KE: ["肯尼亚", "Kenya"],
    KG: ["吉尔吉斯斯坦", "Kyrgyzstan"],
    KH: ["柬埔寨", "Cambodia"],
    KI: ["基里巴斯", "Kiribati"],
    KM: ["科摩罗", "Comoros"],
    KN: ["圣基茨和尼维斯", "St. Kitts & Nevis"],
    KP: ["朝鲜", "North Korea"],
    KR: ["韩国", "South Korea", "KR", "韓國", "南韩", "南韓", "Korea", "KOR"],
    KW: ["科威特", "Kuwait"],
    KY: ["开曼群岛", "Cayman Islands"],
    KZ: ["哈萨克斯坦", "Kazakhstan"],
    LA: ["老挝", "Laos"],
    LB: ["黎巴嫩", "Lebanon"],
    LC: ["圣卢西亚", "St. Lucia"],
    LI: ["列支敦士登", "Liechtenstein"],
    LK: ["斯里兰卡", "Sri Lanka"],
    LR: ["利比里亚", "Liberia"],
    LS: ["莱索托", "Lesotho"],
    LT: ["立陶宛", "Lithuania"],
    LU: ["卢森堡", "Luxembourg"],
    LV: ["拉脱维亚", "Latvia"],
    LY: ["利比亚", "Libya"],
    MA: ["摩洛哥", "Morocco"],
    MC: ["摩纳哥", "Monaco"],
    MD: ["摩尔多瓦", "Moldova"],
    ME: ["黑山", "Montenegro"],
    MF: ["法属圣马丁", "St. Martin"],
    MG: ["马达加斯加", "Madagascar"],
    MH: ["马绍尔群岛", "Marshall Islands"],
    MK: ["北马其顿", "North Macedonia"],
    ML: ["马里", "Mali"],
    MM: ["缅甸", "Myanmar (Burma)"],
    MN: ["蒙古", "Mongolia"],
    MO: ["澳门", "中国澳门特别行政区", "Macao SAR China", "MO", "澳門", "中国澳门", "澳门特别行政区", "Macau", "Macao"],
    MP: ["北马里亚纳群岛", "Northern Mariana Islands"],
    MQ: ["马提尼克", "Martinique"],
    MR: ["毛里塔尼亚", "Mauritania"],
    MS: ["蒙特塞拉特", "Montserrat"],
    MT: ["马耳他", "Malta"],
    MU: ["毛里求斯", "Mauritius"],
    MV: ["马尔代夫", "Maldives"],
    MW: ["马拉维", "Malawi"],
    MX: ["墨西哥", "Mexico"],
    MY: ["马来西亚", "Malaysia", "MY", "马来", "馬來西亞"],
    MZ: ["莫桑比克", "Mozambique"],
    NA: ["纳米比亚", "Namibia"],
    NC: ["新喀里多尼亚", "New Caledonia"],
    NE: ["尼日尔", "Niger"],
    NF: ["诺福克岛", "Norfolk Island"],
    NG: ["尼日利亚", "Nigeria"],
    NI: ["尼加拉瓜", "Nicaragua"],
    NL: ["荷兰", "Netherlands", "NL", "荷蘭"],
    NO: ["挪威", "Norway"],
    NP: ["尼泊尔", "Nepal"],
    NR: ["瑙鲁", "Nauru"],
    NU: ["纽埃", "Niue"],
    NZ: ["新西兰", "New Zealand", "NZ", "紐西蘭", "纽西兰"],
    OM: ["阿曼", "Oman"],
    PA: ["巴拿马", "Panama"],
    PE: ["秘鲁", "Peru"],
    PF: ["法属波利尼西亚", "French Polynesia"],
    PG: ["巴布亚新几内亚", "Papua New Guinea"],
    PH: ["菲律宾", "Philippines", "PH"],
    PK: ["巴基斯坦", "Pakistan"],
    PL: ["波兰", "Poland", "PL"],
    PM: ["圣皮埃尔和密克隆群岛", "St. Pierre & Miquelon"],
    PN: ["皮特凯恩群岛", "Pitcairn Islands"],
    PR: ["波多黎各", "Puerto Rico"],
    PS: ["巴勒斯坦领土", "Palestinian Territories"],
    PT: ["葡萄牙", "Portugal"],
    PW: ["帕劳", "Palau"],
    PY: ["巴拉圭", "Paraguay"],
    QA: ["卡塔尔", "Qatar"],
    RE: ["留尼汪", "Réunion"],
    RO: ["罗马尼亚", "Romania"],
    RS: ["塞尔维亚", "Serbia"],
    RU: ["俄罗斯", "Russia", "RU", "俄羅斯", "RUS"],
    RW: ["卢旺达", "Rwanda"],
    SA: ["沙特阿拉伯", "Saudi Arabia"],
    SB: ["所罗门群岛", "Solomon Islands"],
    SC: ["塞舌尔", "Seychelles"],
    SD: ["苏丹", "Sudan"],
    SE: ["瑞典", "Sweden"],
    SG: ["新加坡", "Singapore", "SG", "狮城", "獅城", "SGP"],
    SH: ["圣赫勒拿", "St. Helena, Ascension & Tristan da Cunha"],
    SI: ["斯洛文尼亚", "Slovenia"],
    SJ: ["斯瓦尔巴和扬马延", "Svalbard & Jan Mayen"],
    SK: ["斯洛伐克", "Slovakia"],
    SL: ["塞拉利昂", "Sierra Leone"],
    SM: ["圣马力诺", "San Marino"],
    SN: ["塞内加尔", "Senegal"],
    SO: ["索马里", "Somalia"],
    SR: ["苏里南", "Suriname"],
    SS: ["南苏丹", "South Sudan"],
    ST: ["圣多美和普林西比", "São Tomé & Príncipe"],
    SV: ["萨尔瓦多", "El Salvador"],
    SX: ["荷属圣马丁", "Sint Maarten"],
    SY: ["叙利亚", "Syria"],
    SZ: ["斯威士兰", "Eswatini"],
    TC: ["特克斯和凯科斯群岛", "Turks & Caicos Islands"],
    TD: ["乍得", "Chad"],
    TF: ["法属南部领地", "French Southern and Antarctic Lands"],
    TG: ["多哥", "Togo"],
    TH: ["泰国", "Thailand", "TH", "泰國"],
    TJ: ["塔吉克斯坦", "Tajikistan"],
    TK: ["托克劳", "Tokelau"],
    TL: ["东帝汶", "Timor-Leste"],
    TM: ["土库曼斯坦", "Turkmenistan"],
    TN: ["突尼斯", "Tunisia"],
    TO: ["汤加", "Tonga"],
    TR: ["土耳其", "Türkiye", "TR", "Turkey"],
    TT: ["特立尼达和多巴哥", "Trinidad & Tobago"],
    TV: ["图瓦卢", "Tuvalu"],
    TW: ["台湾", "Taiwan", "TW", "台灣", "臺灣", "中国台湾", "中國臺灣", "TWN"],
    TZ: ["坦桑尼亚", "Tanzania"],
    UA: ["乌克兰", "Ukraine"],
    UG: ["乌干达", "Uganda"],
    UM: ["美国本土外小岛屿", "U.S. Outlying Islands"],
    US: ["美国", "United States", "US", "美國", "United States of America", "USA"],
    UY: ["乌拉圭", "Uruguay"],
    UZ: ["乌兹别克斯坦", "Uzbekistan"],
    VA: ["梵蒂冈", "Vatican City"],
    VC: ["圣文森特和格林纳丁斯", "St. Vincent & Grenadines"],
    VE: ["委内瑞拉", "Venezuela"],
    VG: ["英属维尔京群岛", "British Virgin Islands"],
    VI: ["美属维尔京群岛", "U.S. Virgin Islands"],
    VN: ["越南", "Vietnam", "VN"],
    VU: ["瓦努阿图", "Vanuatu"],
    WF: ["瓦利斯和富图纳", "Wallis & Futuna"],
    WS: ["萨摩亚", "Samoa"],
    YE: ["也门", "Yemen"],
    YT: ["马约特", "Mayotte"],
    ZA: ["南非", "South Africa", "ZA"],
    ZM: ["赞比亚", "Zambia"],
    ZW: ["津巴布韦", "Zimbabwe"]
  };

  // data/cities.json
  var cities_default = {
    AU: { 悉尼: ["Sydney", "SYD"], 墨尔本: ["Melbourne"] },
    CA: { 多伦多: ["多倫多", "Toronto"], 温哥华: ["溫哥華", "Vancouver"] },
    DE: { 法兰克福: ["法蘭克福", "Frankfurt"], 柏林: ["Berlin"] },
    FR: { 巴黎: ["Paris"] },
    GB: { 伦敦: ["倫敦", "London", "LHR"] },
    JP: {
      东京: ["東京", "Tokyo", "TYO", "NRT", "HND"],
      大阪: ["Osaka", "KIX"],
      名古屋: ["Nagoya"],
      福冈: ["福岡", "Fukuoka"]
    },
    KR: { 首尔: ["首爾", "Seoul", "ICN"], 釜山: ["Busan"] },
    MY: { 吉隆坡: ["Kuala Lumpur"] },
    NL: { 阿姆斯特丹: ["Amsterdam"] },
    TW: {
      台北: ["臺北", "Taipei", "TPE"],
      台中: ["臺中", "Taichung"],
      高雄: ["Kaohsiung"]
    },
    US: {
      洛杉矶: ["洛杉磯", "Los Angeles", "LAX"],
      圣何塞: ["聖何塞", "San Jose", "SJC"],
      西雅图: ["西雅圖", "Seattle", "SEA"],
      旧金山: ["舊金山", "San Francisco", "SFO"],
      纽约: ["紐約", "New York", "NYC"],
      芝加哥: ["Chicago"],
      达拉斯: ["達拉斯", "Dallas"],
      华盛顿: ["華盛頓", "Washington"]
    }
  };

  // src/regions.ts
  var cities = cities_default;
  var codes = /* @__PURE__ */ new Map();
  var entries = /* @__PURE__ */ new Map();
  var specific = new Map(Object.entries(labels_default.regionPatterns));
  var patterns = /* @__PURE__ */ new Map();
  var vocabulary = [];
  function token(word) {
    return word.toLowerCase().replace(/[ -]/g, "");
  }
  function pattern(word) {
    const literal = word.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&").replace(/ /g, "[ -]?");
    return specific.get(word) ?? (/^[a-z]/i.test(word) ? "(?<![a-z])" + literal + "(?![a-z])" : literal);
  }
  for (const [code, names] of Object.entries(regions_default)) {
    const region = names[0] ?? "";
    const flag = Array.from(code, (c) => String.fromCodePoint(127462 + c.charCodeAt(0) - 65)).join(
      ""
    );
    const words = [...new Set(names.flatMap((word) => [word, word.normalize("NFKC")])), flag];
    codes.set(region, code);
    for (const word of words) entries.set(token(word), { region, city: "", flag });
    for (const [city, aliases] of Object.entries(cities[code] ?? {})) {
      for (const word of [city, ...aliases]) {
        words.push(word);
        entries.set(token(word), { region, city, flag });
      }
    }
    patterns.set(region, "(?:" + words.map(pattern).join("|") + ")");
    vocabulary.push(...words);
  }
  var places = new RegExp(
    vocabulary.sort((a, b) => b.length - a.length).map(pattern).join("|"),
    "gi"
  );
  function locate(name) {
    let result = { region: "", city: "", flag: "" };
    const rest = name.replace(places, (word) => {
      const place = entries.get(token(word));
      if (place && (!result.region || place.region === result.region && place.city)) result = place;
      return " ";
    });
    return { ...result, rest };
  }

  // src/nodes.ts
  var specialPatterns = labels_default.patterns;
  var self = new RegExp(specialPatterns.self, "i");
  var exit = new RegExp(specialPatterns.exit, "i");
  var manual = new RegExp(specialPatterns.manual, "i");
  var notice = new RegExp(specialPatterns.notice, "i");
  function multiplierPattern(amount) {
    const value = "(?![0０][1-9１-９][.．])[0０]*(?:" + amount + ")(?:[.．][0-9０-９]+)?";
    const start = "(?<![0-9０-９])(?:(?<![0-9０-９][.．])|(?<=(?<![0-9])0[1-9][.])|(?=[0-9]+[.][0-9]+ *[倍x×]))";
    return "(?:" + start + value + " *(?:倍(?!率)|×(?![0-9０-９])|[xｘ](?![a-z0-9０-９]))|(?:(?<![a-z])[xｘ×]|倍率 *[:：=]?) *" + value + "(?![0-9０-９]))";
  }
  var rates = new RegExp(multiplierPattern("0|[1-9][0-9]*"), "gi");
  function sourceInfo(node, options) {
    const id = typeof node["_subName"] === "string" ? node["_subName"] : "";
    const display = typeof node["_subDisplayName"] === "string" ? node["_subDisplayName"] : "";
    const source = Object.prototype.hasOwnProperty.call(options.sources, id) ? options.sources[id] : void 0;
    const title = display || id;
    const reserved = [self, exit, notice, manual].some((pattern2) => pattern2.test(title));
    return { alias: source?.alias, subscription: reserved ? "" : title, role: source?.role };
  }
  function identify(node, options) {
    const name = node.name.normalize("NFKC");
    const mapped = options && sourceInfo(node, options);
    let role = "ordinary";
    if (exit.test(name) || mapped?.role === "落地") role = "exit";
    else if (self.test(name) || mapped?.role === "自建") role = "self";
    let multiplier;
    const withoutRate = name.replace(rates, (rate) => {
      const value = Number(/[0-9]+(?:[.][0-9]+)?/.exec(rate)?.[0]);
      multiplier = Math.max(multiplier ?? 0, value);
      return " ";
    });
    const { region, city, flag, rest } = locate(withoutRate);
    const number = /(?<![a-z0-9])([0-9]{1,3})(?![a-z0-9])/i.exec(rest)?.[1] ?? "";
    return {
      region,
      city,
      flag,
      role,
      multiplier,
      number: number ? number.padStart(2, "0") : "",
      // 自建和落地已带身份，默认省去整条订阅的名称。显式简称仍可用。
      source: mapped?.alias ?? (role === "ordinary" ? mapped?.subscription ?? "" : ""),
      manual: manual.test(name),
      notice: notice.test(name)
    };
  }

  // src/menus.ts
  function expandMenus(menus, regions, available) {
    const known = /* @__PURE__ */ new Set([
      ...available,
      ...regions,
      ...menus.map((m) => m.name),
      "DIRECT",
      "REJECT"
    ]);
    return menus.map(({ name, proxies }) => {
      const entries2 = proxies.flatMap((p) => p === "地区" ? regions : [p]).filter((p) => known.has(p));
      return { name, proxies: [...new Set(entries2)] };
    });
  }

  // src/mihomo/groups.ts
  function groupNodes(nodes, plan, manualFrom) {
    const self2 = [], exits = [];
    const pools = new Map(
      plan.regions.map(({ name }) => [name, { auto: [], manual: [] }])
    );
    const others = [];
    for (const node of nodes) {
      const id = identify(node);
      if (id.notice) continue;
      if (id.role === "self") self2.push(node);
      else if (id.role === "exit") exits.push(node);
      else {
        const pool = pools.get(id.region);
        if (!pool) others.push(node);
        else if (id.manual || id.multiplier !== void 0 && id.multiplier >= manualFrom)
          pool.manual.push(node);
        else pool.auto.push(node);
      }
    }
    const providers = {};
    const areas = [], automatic = [], via = [];
    const testPools = [];
    const { probes } = plan;
    for (const { name, code } of plan.regions) {
      const pool = pools.get(name);
      if (!pool) continue;
      const { auto, manual: manual2 } = pool;
      const group = { name, type: "select" };
      const use = [];
      if (auto.length) {
        providers[code] = { type: "inline", "health-check": probes.health, payload: auto };
        use.push(code);
        testPools.push(code);
        group.proxies = [name + "自动"];
        automatic.push({
          name: name + "自动",
          type: "url-test",
          use: [code],
          ...probes.auto,
          hidden: true
        });
      }
      if (manual2.length) {
        const key = code + "_manual";
        providers[key] = { type: "inline", payload: manual2 };
        use.push(key);
      }
      if (use.length) areas.push({ ...group, use });
    }
    if (others.length) {
      providers["other"] = { type: "inline", payload: others };
      areas.push({ name: "其他", type: "select", use: ["other"] });
    }
    if (testPools.length)
      automatic.unshift({
        name: "自动选择",
        type: "url-test",
        use: testPools,
        ...probes.auto,
        hidden: true
      });
    const top = [...self2];
    const relays = self2.map((n) => n.name);
    if (relays.length && exits.length) {
      top.push(...exits.map((node) => ({ ...node, "dialer-proxy": "中转" })));
      via.push({ name: "落地", type: "select", proxies: exits.map((n) => n.name) });
      via.push({ name: "中转", type: "select", proxies: ["自动中转", ...relays] });
      via.push({
        name: "自动中转",
        type: "fallback",
        hidden: true,
        proxies: relays,
        ...probes.relay
      });
    }
    if (relays.length) via.push({ name: "自建", type: "select", proxies: relays });
    if (!areas.length && !self2.length) return void 0;
    const menus = expandMenus(
      plan.menus,
      areas.map((g) => g.name),
      [...via, ...automatic].map((g) => g.name)
    ).map(({ name, proxies }) => {
      if (name === "默认代理" && !testPools.length && !self2.length)
        proxies = ["REJECT", ...proxies.filter((p) => p !== "REJECT")];
      return { name, type: "select", proxies: proxies.length ? proxies : ["REJECT"] };
    });
    if (plan.ads) {
      const before = menus.findIndex((m) => m.name === "漏网之鱼");
      menus.splice(before < 0 ? menus.length : before, 0, {
        name: "广告拦截",
        type: "select",
        proxies: ["REJECT", "PASS"]
      });
    }
    const groups = [...menus, ...via, ...areas, ...automatic];
    groups.push({
      name: "GLOBAL",
      type: "select",
      hidden: true,
      proxies: groups.filter((g) => !g.hidden).map((g) => g.name)
    });
    for (const group of groups) {
      const icon = plan.icons[group.name];
      if (typeof icon === "string") group.icon = icon;
    }
    return { groups, providers, top };
  }

  // src/mihomo/main.ts
  function object(v) {
    return !!v && typeof v === "object" && !Array.isArray(v);
  }
  function isProxy(v) {
    return object(v) && typeof v["name"] === "string" && v["name"].trim() !== "" && !v["dialer-proxy"] && !v["underlying-proxy"];
  }
  function compose(input, plan, manualFrom, args) {
    const original = (why) => {
      if (typeof console !== "undefined" && typeof console.warn === "function")
        console.warn("[Mihomo] " + why + "，保留原配置。");
      return input;
    };
    if (!object(input)) return original("缺少配置对象");
    const providers = input["proxy-providers"];
    if (providers != null && (!object(providers) || Object.keys(providers).length))
      return original("需要已展开的节点订阅，发现已有代理集合");
    const nodes = input["proxies"];
    if (!Array.isArray(nodes) || !nodes.length || !nodes.every(isProxy))
      return original("缺少独立节点，或存在需要保留的代理链");
    if (new Set(nodes.map((n) => n.name)).size !== nodes.length)
      return original("存在重复节点名，请先在组合订阅上重命名");
    const threshold = Number(object(args) ? args["manualFrom"] ?? manualFrom : manualFrom);
    if (!Number.isSafeInteger(threshold) || threshold < 1) return original("manualFrom 应为正整数");
    const selected = groupNodes(nodes, plan, threshold);
    if (!selected) return original("找不到可用的一跳或普通节点");
    const groupNames = new Set(selected.groups.map((group) => group.name));
    if (selected.top.some((node) => groupNames.has(node.name)))
      return original("节点与策略组重名，请先重命名");
    return {
      ...plan.base,
      "proxy-groups": selected.groups,
      ...plan.geo,
      "rule-providers": plan.providers,
      rules: plan.rules,
      ...plan.network,
      ...Object.keys(selected.providers).length ? { "proxy-providers": selected.providers } : {},
      ...selected.top.length ? { proxies: selected.top } : {}
    };
  }
  return __toCommonJS(main_exports);
})();


var PLAN = {
  "base": {
    "mixed-port": 7890,
    "allow-lan": false,
    "mode": "rule",
    "log-level": "info",
    "ipv6": true,
    "unified-delay": true,
    "tcp-concurrent": true,
    "profile": {
      "store-selected": true,
      "store-fake-ip": true
    }
  },
  "geo": {
    "geodata-mode": true,
    "geo-auto-update": true,
    "geo-update-interval": 24,
    "geox-url": {
      "geosite": "https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/geosite.dat",
      "geoip": "https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/geoip.dat",
      "mmdb": "https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/geoip.metadb",
      "asn": "https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/GeoLite2-ASN.mmdb"
    }
  },
  "providers": {
    "game_download": {
      "type": "http",
      "behavior": "domain",
      "format": "text",
      "url": "https://ruleset.skk.moe/Clash/domainset/game-download.txt",
      "path": "./rulesets/game-download.txt",
      "proxy": "默认代理",
      "interval": 86400
    },
    "download": {
      "type": "http",
      "behavior": "domain",
      "format": "text",
      "url": "https://ruleset.skk.moe/Clash/domainset/download.txt",
      "path": "./rulesets/download.txt",
      "proxy": "默认代理",
      "interval": 86400
    },
    "chatgpt_voice": {
      "type": "http",
      "behavior": "classical",
      "format": "text",
      "url": "https://ruleset.skk.moe/LegacyClashPremium/ip/ai.txt",
      "path": "./rulesets/chatgpt-voice.txt",
      "proxy": "默认代理",
      "interval": 86400
    },
    "payment-extra": {
      "type": "inline",
      "behavior": "classical",
      "payload": [
        "DOMAIN-SUFFIX,braintree-api.com",
        "DOMAIN-SUFFIX,cardinalcommerce.com",
        "DOMAIN-SUFFIX,cardinaltrusted.com",
        "DOMAIN-SUFFIX,square.link",
        "DOMAIN-SUFFIX,americanexpress.com",
        "DOMAIN-SUFFIX,amex.com",
        "DOMAIN-SUFFIX,revolut.com",
        "DOMAIN-SUFFIX,payoneer.com",
        "DOMAIN-SUFFIX,adyen.com",
        "DOMAIN-SUFFIX,adyenpayments.com",
        "DOMAIN-SUFFIX,checkout.com",
        "DOMAIN-SUFFIX,klarna.com",
        "DOMAIN-SUFFIX,worldpay.com"
      ]
    },
    "bank-extra": {
      "type": "inline",
      "behavior": "classical",
      "payload": [
        "DOMAIN-SUFFIX,bochk.com",
        "DOMAIN-SUFFIX,hangseng.com",
        "DOMAIN-SUFFIX,citibank.com.hk",
        "DOMAIN-SUFFIX,dbs.com.hk",
        "DOMAIN-SUFFIX,dbs.com.sg",
        "DOMAIN-SUFFIX,dbs.com",
        "DOMAIN-SUFFIX,ocbc.com",
        "DOMAIN-SUFFIX,chase.com",
        "DOMAIN-SUFFIX,bankofamerica.com",
        "DOMAIN-SUFFIX,citi.com",
        "DOMAIN-SUFFIX,citibank.com",
        "DOMAIN-SUFFIX,wellsfargo.com",
        "DOMAIN-SUFFIX,capitalone.com"
      ]
    },
    "broker-extra": {
      "type": "inline",
      "behavior": "classical",
      "payload": [
        "DOMAIN-SUFFIX,firstrade.com",
        "DOMAIN-SUFFIX,fidelity.com",
        "DOMAIN-SUFFIX,webull.com",
        "DOMAIN-SUFFIX,robinhood.com",
        "DOMAIN-SUFFIX,tradingview.com"
      ]
    },
    "storefront": {
      "type": "inline",
      "behavior": "classical",
      "payload": [
        "DOMAIN,amazon.com",
        "DOMAIN,www.amazon.com",
        "DOMAIN,pay.amazon.com",
        "DOMAIN,payments.amazon.com",
        "DOMAIN,amazon.co.jp",
        "DOMAIN,www.amazon.co.jp",
        "DOMAIN-SUFFIX,rakuten.co.jp",
        "DOMAIN-SUFFIX,rakuten.ne.jp",
        "DOMAIN-SUFFIX,rakuten.com"
      ]
    },
    "cloud-console": {
      "type": "inline",
      "behavior": "classical",
      "payload": [
        "DOMAIN-SUFFIX,dash.cloudflare.com",
        "DOMAIN,api.cloudflare.com",
        "DOMAIN-SUFFIX,console.aws.amazon.com",
        "DOMAIN-SUFFIX,signin.aws.amazon.com",
        "DOMAIN-SUFFIX,signin.aws",
        "DOMAIN-SUFFIX,console.api.aws",
        "DOMAIN-SUFFIX,console.aws.a2z.com",
        "DOMAIN-SUFFIX,console-api.aws.amazon.com",
        "DOMAIN,vercel.com",
        "DOMAIN,api.vercel.com",
        "DOMAIN,app.netlify.com",
        "DOMAIN,api.netlify.com",
        "DOMAIN,cloud.digitalocean.com",
        "DOMAIN,api.digitalocean.com"
      ]
    }
  },
  "rules": [
    "GEOSITE,private,DIRECT",
    "GEOIP,private,DIRECT,no-resolve",
    "GEOSITE,category-ads-all,广告拦截",
    "AND,((NETWORK,UDP),(DST-PORT,3478),(RULE-SET,chatgpt_voice,no-resolve)),AI",
    "AND,((NETWORK,UDP),(DST-PORT,3478),(RULE-SET,chatgpt_voice,no-resolve)),REJECT",
    "AND,((NETWORK,TCP),(DST-PORT,443),(RULE-SET,chatgpt_voice,no-resolve)),AI",
    "DOMAIN-SUFFIX,hf.co,下载",
    "DOMAIN,cdn-lfs.huggingface.co,下载",
    "DOMAIN,registry.ollama.ai,下载",
    "DOMAIN,registry.ollama.com,下载",
    "DOMAIN,download.pytorch.org,下载",
    "DOMAIN,copilot.github.com,AI",
    "GEOSITE,category-ai-!cn,AI",
    "GEOSITE,category-social-media-!cn,社交",
    "GEOSITE,meta,社交",
    "GEOSITE,discord,社交",
    "GEOSITE,reddit,社交",
    "GEOSITE,tiktok,社交",
    "GEOSITE,line,社交",
    "GEOSITE,signal,社交",
    "GEOSITE,snap,社交",
    "GEOSITE,pinterest,社交",
    "GEOSITE,telegram,社交",
    "GEOIP,telegram,社交,no-resolve",
    "GEOIP,facebook,社交,no-resolve",
    "GEOIP,twitter,社交,no-resolve",
    "GEOSITE,youtube,流媒体",
    "GEOSITE,netflix,流媒体",
    "GEOIP,netflix,流媒体,no-resolve",
    "GEOSITE,disney,流媒体",
    "GEOSITE,hbo,流媒体",
    "GEOSITE,primevideo,流媒体",
    "GEOSITE,twitch,流媒体",
    "GEOSITE,spotify,流媒体",
    "GEOSITE,vimeo,流媒体",
    "GEOSITE,category-netdisk-!cn,下载",
    "DOMAIN,drive.google.com,下载",
    "DOMAIN,drive.usercontent.google.com,下载",
    "GEOSITE,category-container,下载",
    "DOMAIN,proxy.golang.org,下载",
    "DOMAIN,maven.google.com,下载",
    "GEOSITE,google,Google",
    "DOMAIN-SUFFIX,futu.cn,DIRECT",
    "DOMAIN-SUFFIX,longbridge.cn,DIRECT",
    "GEOSITE,paypal,金融",
    "DOMAIN-SUFFIX,paypal.cn,金融",
    "GEOSITE,category-cryptocurrency,金融",
    "DOMAIN-SUFFIX,phantom.com,金融",
    "DOMAIN-SUFFIX,pancakeswap.finance,金融",
    "GEOSITE,futu,金融",
    "GEOSITE,longbridge,金融",
    "DOMAIN-SUFFIX,itiger.com,金融",
    "DOMAIN-SUFFIX,tigerbrokers.com,金融",
    "DOMAIN-SUFFIX,tigerbrokers.com.sg,金融",
    "GEOSITE,category-ntp,DIRECT",
    "GEOSITE,connectivity-check,DIRECT",
    "GEOSITE,apple-update,DIRECT",
    "GEOSITE,win-update,DIRECT",
    "GEOSITE,category-games@cn,DIRECT",
    "GEOSITE,apple@cn,DIRECT",
    "GEOSITE,microsoft@cn,DIRECT",
    "GEOSITE,nvidia@cn,DIRECT",
    "GEOSITE,cn,DIRECT",
    "GEOSITE,stripe,金融",
    "GEOSITE,wise,金融",
    "GEOSITE,squareup,金融",
    "GEOSITE,visa,金融",
    "GEOSITE,mastercard,金融",
    "RULE-SET,payment-extra,金融",
    "GEOSITE,hsbc,金融",
    "GEOSITE,standardchartered,金融",
    "GEOSITE,n26,金融",
    "GEOSITE,ifast,金融",
    "RULE-SET,bank-extra,金融",
    "GEOSITE,ibkr,金融",
    "GEOSITE,schwab,金融",
    "RULE-SET,broker-extra,金融",
    "GEOSITE,ebay,金融",
    "GEOSITE,shopify,金融",
    "GEOSITE,shopee,金融",
    "GEOSITE,walmart,金融",
    "RULE-SET,storefront,金融",
    "AND,((GEOSITE,steam),(RULE-SET,game_download)),DIRECT",
    "DOMAIN-SUFFIX,steam.cdn.on.net,DIRECT",
    "DOMAIN-SUFFIX,steam.cdn.orcon.net.nz,DIRECT",
    "DOMAIN-SUFFIX,steam.cdn.slingshot.co.nz,DIRECT",
    "DOMAIN-SUFFIX,steam.cdn.webra.ru,DIRECT",
    "AND,((GEOSITE,steam),(DST-PORT,80/443)),Steam 访问",
    "GEOSITE,category-game-platforms-download,下载",
    "DOMAIN,api.nuget.org,下载",
    "DOMAIN,globalcdn.nuget.org,下载",
    "RULE-SET,download,下载",
    "GEOSITE,github,开发服务",
    "GEOSITE,gitlab,开发服务",
    "GEOSITE,atlassian,开发服务",
    "GEOSITE,jetbrains,开发服务",
    "GEOSITE,stackexchange,开发服务",
    "GEOSITE,docker,开发服务",
    "RULE-SET,cloud-console,开发服务",
    "GEOSITE,microsoft,微软",
    "GEOSITE,apple,Apple",
    "GEOSITE,geolocation-!cn,默认代理",
    "GEOIP,CN,DIRECT,no-resolve",
    "MATCH,漏网之鱼",
    "NETWORK,UDP,REJECT"
  ],
  "network": {
    "tun": {
      "enable": false,
      "stack": "mips",
      "mtu": 1500,
      "auto-route": true,
      "strict-route": true,
      "auto-detect-interface": true,
      "dns-hijack": [
        "any:53",
        "tcp://any:53"
      ]
    },
    "dns": {
      "enable": true,
      "ipv6": false,
      "use-system-hosts": false,
      "enhanced-mode": "fake-ip",
      "fake-ip-range": "198.18.0.1/16",
      "fake-ip-filter": [
        "geosite:private,category-ntp,connectivity-check"
      ],
      "default-nameserver": [
        "https://223.5.5.5/dns-query#DIRECT",
        "https://1.12.12.12/dns-query#DIRECT"
      ],
      "proxy-server-nameserver": [
        "https://223.5.5.5/dns-query#DIRECT",
        "https://doh.pub/dns-query#DIRECT"
      ],
      "direct-nameserver": [
        "https://223.5.5.5/dns-query#DIRECT",
        "https://doh.pub/dns-query#DIRECT"
      ],
      "direct-nameserver-follow-policy": true,
      "nameserver": [
        "https://1.1.1.1/dns-query#默认代理",
        "https://8.8.8.8/dns-query#默认代理"
      ],
      "nameserver-policy": {
        "geosite:private": "system",
        "geosite:category-ai-!cn,category-netdisk-!cn": [
          "https://1.1.1.1/dns-query#默认代理",
          "https://8.8.8.8/dns-query#默认代理"
        ],
        "geosite:cn,category-ntp,connectivity-check": [
          "https://223.5.5.5/dns-query#DIRECT",
          "https://doh.pub/dns-query#DIRECT"
        ]
      }
    },
    "sniffer": {
      "enable": true,
      "force-dns-mapping": false,
      "override-destination": false,
      "skip-dst-address": [
        "geoip:private"
      ],
      "sniff": {
        "HTTP": {
          "ports": [
            80,
            8080
          ]
        },
        "TLS": {
          "ports": [
            443,
            8443
          ]
        },
        "QUIC": {
          "ports": [
            443,
            8443
          ]
        }
      }
    }
  },
  "probes": {
    "health": {
      "enable": true,
      "url": "https://www.gstatic.com/generate_204",
      "expected-status": 204,
      "interval": 300
    },
    "auto": {
      "tolerance": 50,
      "expected-status": 204
    },
    "relay": {
      "url": "https://www.gstatic.com/generate_204",
      "expected-status": 204,
      "interval": 120,
      "lazy": false
    }
  },
  "menus": [
    {
      "name": "默认代理",
      "proxies": [
        "自建",
        "自动选择",
        "落地",
        "地区"
      ]
    },
    {
      "name": "AI",
      "proxies": [
        "落地",
        "默认代理",
        "自建",
        "地区"
      ]
    },
    {
      "name": "社交",
      "proxies": [
        "落地",
        "默认代理",
        "自建",
        "地区"
      ]
    },
    {
      "name": "金融",
      "proxies": [
        "落地",
        "默认代理",
        "自建",
        "地区"
      ]
    },
    {
      "name": "开发服务",
      "proxies": [
        "落地",
        "默认代理",
        "自建",
        "地区"
      ]
    },
    {
      "name": "下载",
      "proxies": [
        "默认代理",
        "地区",
        "自建",
        "落地",
        "DIRECT"
      ]
    },
    {
      "name": "流媒体",
      "proxies": [
        "默认代理",
        "地区",
        "自建",
        "落地",
        "DIRECT"
      ]
    },
    {
      "name": "Steam 访问",
      "proxies": [
        "默认代理",
        "地区",
        "自建",
        "落地",
        "DIRECT"
      ]
    },
    {
      "name": "Google",
      "proxies": [
        "落地",
        "默认代理",
        "自建",
        "地区"
      ]
    },
    {
      "name": "微软",
      "proxies": [
        "落地",
        "默认代理",
        "自建",
        "地区",
        "DIRECT"
      ]
    },
    {
      "name": "Apple",
      "proxies": [
        "落地",
        "默认代理",
        "自建",
        "地区",
        "DIRECT"
      ]
    },
    {
      "name": "漏网之鱼",
      "proxies": [
        "默认代理",
        "落地",
        "自建",
        "地区",
        "DIRECT",
        "REJECT"
      ]
    }
  ],
  "icons": {
    "落地": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Domestic.png",
    "中转": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Round_Robin.png",
    "自建": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Server.png",
    "自动中转": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Loop.png",
    "自动选择": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Auto.png",
    "其他": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Global.png",
    "香港": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Hong_Kong.png",
    "日本": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Japan.png",
    "美国": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/United_States.png",
    "新加坡": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Singapore.png",
    "台湾": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Taiwan.png",
    "韩国": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Korea.png",
    "广告拦截": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Advertising.png",
    "GLOBAL": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Area.png",
    "默认代理": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Proxy.png",
    "AI": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/AI.png",
    "社交": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Telegram.png",
    "金融": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Cryptocurrency_1.png",
    "开发服务": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Codex.png",
    "下载": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Download.png",
    "流媒体": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Streaming.png",
    "Steam 访问": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Steam.png",
    "Google": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Google_Search.png",
    "微软": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Microsoft.png",
    "Apple": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Apple_2.png",
    "漏网之鱼": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Final.png",
    "香港自动": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Hong_Kong.png",
    "日本自动": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Japan.png",
    "美国自动": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/United_States.png",
    "新加坡自动": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Singapore.png",
    "台湾自动": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Taiwan.png",
    "韩国自动": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Korea.png"
  },
  "regions": [
    {
      "name": "香港",
      "code": "hk"
    },
    {
      "name": "日本",
      "code": "jp"
    },
    {
      "name": "美国",
      "code": "us"
    },
    {
      "name": "新加坡",
      "code": "sg"
    },
    {
      "name": "台湾",
      "code": "tw"
    },
    {
      "name": "韩国",
      "code": "kr"
    }
  ],
  "ads": true
};

function main(config) {
  return ProxyConfig.compose(config, PLAN, OPTIONS.manualFrom, typeof $arguments === "undefined" ? {} : $arguments);
}

/*!
UNICODE LICENSE V3

COPYRIGHT AND PERMISSION NOTICE

Copyright © 1991-2026 Unicode, Inc.

NOTICE TO USER: Carefully read the following legal agreement. BY
DOWNLOADING, INSTALLING, COPYING OR OTHERWISE USING DATA FILES, AND/OR
SOFTWARE, YOU UNEQUIVOCALLY ACCEPT, AND AGREE TO BE BOUND BY, ALL OF THE
TERMS AND CONDITIONS OF THIS AGREEMENT. IF YOU DO NOT AGREE, DO NOT
DOWNLOAD, INSTALL, COPY, DISTRIBUTE OR USE THE DATA FILES OR SOFTWARE.

Permission is hereby granted, free of charge, to any person obtaining a
copy of data files and any associated documentation (the "Data Files") or
software and any associated documentation (the "Software") to deal in the
Data Files or Software without restriction, including without limitation
the rights to use, copy, modify, merge, publish, distribute, and/or sell
copies of the Data Files or Software, and to permit persons to whom the
Data Files or Software are furnished to do so, provided that either (a)
this copyright and permission notice appear with all copies of the Data
Files or Software, or (b) this copyright and permission notice appear in
associated Documentation.

THE DATA FILES AND SOFTWARE ARE PROVIDED "AS IS", WITHOUT WARRANTY OF ANY
KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF
THIRD PARTY RIGHTS.

IN NO EVENT SHALL THE COPYRIGHT HOLDER OR HOLDERS INCLUDED IN THIS NOTICE
BE LIABLE FOR ANY CLAIM, OR ANY SPECIAL INDIRECT OR CONSEQUENTIAL DAMAGES,
OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS,
WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION,
ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THE DATA
FILES OR SOFTWARE.

Except as contained in this notice, the name of a copyright holder shall
not be used in advertising or otherwise to promote the sale, use or other
dealings in these Data Files or Software without prior written
authorization of the copyright holder.

SPDX-License-Identifier: Unicode-3.0
*/
