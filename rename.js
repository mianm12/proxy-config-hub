// Sub-Store · 在组合订阅的最后添加一次脚本操作。可在链接后加 #fields=region,role,number,source,vendor,tier,multiplier,manual&sep=_
// vendor 和 tier 只读取节点原名，source 是订阅简称。自建和落地订阅可先用正则改名标注身份。
// 可编辑下方字段、分隔符与来源别名。保留角色、地区、倍率和手选标记以供两端分组。
var OPTIONS = {
  "rename": {
    "fields": [
      "region",
      "city",
      "role",
      "number",
      "source",
      "vendor",
      "tier",
      "multiplier",
      "manual"
    ],
    "sep": " ",
    "extraTags": [],
    "aliases": {
      "protocol": {
        "VLESS+REALITY+Vision": "Reality-Vision",
        "VLESS+REALITY": "Reality",
        "VLESS+TLS+Vision": "TLS-Vision",
        "VLESS+XHTTP+REALITY": "XHTTP-Reality",
        "VLESS+XHTTP+TLS": "XHTTP-TLS",
        "VLESS+gRPC+REALITY": "gRPC-Reality",
        "VLESS+gRPC+TLS": "gRPC-TLS",
        "VLESS+WS": "WS",
        "VLESS+WS+TLS": "WS-TLS"
      },
      "line": {},
      "tags": {},
      "vendor": {},
      "tier": {}
    }
  },
  "sources": {}
};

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

  // src/rename.ts
  var rename_exports = {};
  __export(rename_exports, {
    rename: () => rename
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

  // data/vendors.json
  var vendors_default = {
    vendors: {
      DMIT: [],
      BWH: ["搬瓦工", "BandwagonHost", "Bandwagon Host", "Bandwagon"],
      VIRCS: [],
      AAITR: [],
      QQPW: [],
      Vultr: [],
      Hetzner: [],
      Linode: [],
      DigitalOcean: ["Digital Ocean"],
      AWS: ["Amazon Web Services"],
      Oracle: ["甲骨文", "Oracle Cloud"],
      VPS: [],
      AS: []
    },
    tiers: {
      WEE: [],
      W1: [],
      EB: [],
      Pro: []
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
  var renameFields = [
    "flag",
    "region",
    "city",
    "role",
    "number",
    "source",
    "vendor",
    "tier",
    "multiplier",
    "manual",
    "protocol",
    "type",
    "transport",
    "security",
    "flow",
    "line",
    "tags"
  ];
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

  // src/rename.ts
  function displayOptions(defaults, args) {
    if (!args || typeof args !== "object") return defaults;
    const raw = "fields" in args ? args.fields : void 0;
    const fields = typeof raw === "string" ? raw.split(",").map((field) => field.trim()) : raw;
    const valid = (field) => renameFields.some((key) => key === field);
    return {
      ...defaults,
      fields: Array.isArray(fields) && fields.length && fields.every(valid) ? fields : defaults.fields,
      sep: "sep" in args && typeof args.sep === "string" ? args.sep : defaults.sep
    };
  }
  function alias(table, key) {
    return Object.prototype.hasOwnProperty.call(table, key) ? table[key] ?? key : key;
  }
  function matcher(dictionary) {
    const rules = Object.entries(dictionary).map(([label, words]) => {
      const terms = [label, ...words].map((term) => {
        const literal = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return /^[a-z0-9]/i.test(term) ? "(?<![a-z0-9])" + literal + "(?![a-z0-9])" : literal;
      });
      return { label, pattern: new RegExp(terms.join("|"), "i") };
    });
    return (name) => rules.find((rule) => rule.pattern.test(name));
  }
  var vendorOf = matcher(vendors_default.vendors);
  var tierOf = matcher(vendors_default.tiers);
  function protocol(node, aliases) {
    const text = (key) => typeof node[key] === "string" ? node[key] : "";
    const type = alias(labels_default.type, text("type").toLowerCase());
    const transport = alias(labels_default.transport, text("network").toLowerCase());
    const reality = Boolean(node["reality-opts"]) || text("security").toLowerCase() === "reality";
    const tls = node["tls"] === true || text("security").toLowerCase() === "tls";
    const security = reality ? "REALITY" : tls ? "TLS" : "";
    const flow = /vision/i.test(text("flow")) ? "Vision" : text("flow");
    const full = [type, transport, security, flow].filter(Boolean).join("+");
    return { type, transport, security, flow, protocol: alias(aliases.protocol, full) };
  }
  function format(node, options, { fields, sep, extraTags, aliases }) {
    const name = node.name.normalize("NFKC").toLowerCase();
    const vendor = vendorOf(name);
    const tier = vendor && tierOf(name);
    const facts = identify(tier ? { ...node, name: name.replace(tier.pattern, " ") } : node, options);
    const matches = (words, table) => [...new Set(words)].filter((word) => name.includes(word.toLowerCase())).map((word) => alias(table, word)).filter(Boolean).join("+");
    const parts = {
      ...facts,
      region: facts.region || "其他",
      role: { ordinary: "", self: "自建", exit: "落地" }[facts.role],
      vendor: vendor ? alias(aliases.vendor ?? {}, vendor.label) : "",
      tier: tier ? alias(aliases.tier ?? {}, tier.label) : "",
      manual: facts.manual ? "手选" : "",
      multiplier: facts.multiplier === void 0 || facts.multiplier === 1 ? "" : String(facts.multiplier) + "x",
      ...protocol(node, aliases),
      line: matches(labels_default.line, aliases.line),
      tags: matches([...labels_default.tags, ...extraTags], aliases.tags)
    };
    const numbered = !facts.notice && fields.includes("number");
    const render = (number) => {
      if (facts.notice) return node.name;
      const values = [];
      for (const field of fields) {
        const value = field === "number" ? number : parts[field];
        if (!value) continue;
        if (field === "multiplier" && sep === "." && /[0-9]$/.test(values[values.length - 1] ?? "")) {
          values.push("x" + value.slice(0, -1));
        } else values.push(value);
      }
      return values.join(sep) || node.name;
    };
    const title = render(facts.number);
    return { node, title, numbered, missing: numbered && !facts.number, render };
  }
  function rename(proxies, options, args) {
    const display = displayOptions(options.rename, args);
    const rows = proxies.map((node) => format(node, options, display));
    const reserved = new Set(rows.filter((row) => !row.missing).map((row) => row.title));
    const used = /* @__PURE__ */ new Set();
    const counters = /* @__PURE__ */ new Map();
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
  return __toCommonJS(rename_exports);
})();


function operator(proxies) {
  return ProxyConfig.rename(proxies, OPTIONS, typeof $arguments === "undefined" ? {} : $arguments);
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
