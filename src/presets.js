/**
 * PlotPress Studio Curated Editorial Datasets (5 Showcase Presets)
 */
export const PRESETS = {
  guofeng_ai_cost: {
    label: '宣纸墨韵 · 算力成本演进',
    chartType: 'line_area',
    themeId: 'guofeng_moyun',
    aspectRatio: '16:9',
    kicker: '五色观 · 产业刻度',
    title: '大模型百万 Token 推理成本三年演进',
    subtitle: '2024 Q1 – 2026 Q4 主流闭源与开源模型单位推理成本对比（美元）',
    source: '数据口径：公开 API 定价加权指数 · 墨谱 PlotPress 离线精制',
    unitPrefix: '$',
    unitSuffix: '',
    sealText: '墨谱',
    showRefBand: true,
    showTrendline: true,
    csv: `Quarter,Flagship API,Fast Tier,Open Weights
2024 Q1,15.0,3.2,1.8
2024 Q2,10.5,2.4,1.2
2024 Q3,7.2,1.6,0.85
2024 Q4,5.0,1.1,0.55
2025 Q1,3.6,0.75,0.38
2025 Q2,2.8,0.52,0.26
2025 Q3,2.1,0.38,0.19
2025 Q4,1.6,0.28,0.14
2026 Q1,1.25,0.22,0.11
2026 Q2,0.95,0.18,0.09`
  },

  ft_dumbbell: {
    label: 'FT Editorial · Dumbbell Leap',
    chartType: 'dumbbell',
    themeId: 'ft_economist',
    aspectRatio: '16:9',
    kicker: 'MARKET BENCHMARK',
    title: 'Direct-to-Store Conversion Lift After Localization',
    subtitle: 'Checkout conversion rate (%) before vs. after 9-locale store optimization',
    source: 'Source: Crismon Studio Product Telemetry · PlotPress Engine',
    unitPrefix: '',
    unitSuffix: '%',
    sealText: '',
    showRefBand: false,
    showTrendline: false,
    csv: `Channel,Before,After
Chrome Web Store,2.1,5.4
Microsoft Edge Add-ons,1.8,4.6
Firefox AMO,1.4,3.9
VS Code Marketplace,2.6,6.1
Apify Store PPE,3.2,8.4
Microsoft Store Win32,1.9,5.1`
  },

  nature_ranked: {
    label: 'Nature Academic · Ranked Bar',
    chartType: 'ranked_bar',
    themeId: 'nature_academic',
    aspectRatio: '4:3',
    kicker: 'BENCHMARK · FIGURE 2',
    title: 'Token Reduction Across HTML-to-Markdown Extractors',
    subtitle: 'Mean LLM token savings (%) across 500 technical documentation pages',
    source: 'Source: Reproducible Benchmark Suite (n = 500 docs) · Okabe-Ito Palette',
    unitPrefix: '',
    unitSuffix: '%',
    sealText: '',
    showRefBand: false,
    showTrendline: false,
    csv: `Extractor,Token Savings
Cheerio Structural Stripper,78.4
Readability + Turndown,64.2
Playwright Full DOM,51.8
Basic Regex Cleaner,42.5
Raw InnerText Dump,29.1`
  },

  swiss_slope: {
    label: 'Swiss Grid · Slopegraph Shift',
    chartType: 'slope',
    themeId: 'swiss_grid',
    aspectRatio: '4:3',
    kicker: 'ECOSYSTEM SHARE',
    title: 'Developer Distribution Channel Share, 2024 vs 2026',
    subtitle: 'Percentage of solo-developer revenue by acquisition marketplace',
    source: 'Source: Indie Software Distribution Survey 2026',
    unitPrefix: '',
    unitSuffix: '%',
    sealText: '',
    showRefBand: false,
    showTrendline: false,
    csv: `Channel,2024,2026
AI Agent & API Stores,9,27
IDE & Editor Plugins,18,24
Browser Extensions,24,21
Standalone Cold SaaS,36,15
Desktop App Stores,13,13`
  },

  qinglv_grouped: {
    label: '千里青绿 · 季度分组对比',
    chartType: 'grouped_bar',
    themeId: 'guofeng_qinglv',
    aspectRatio: '16:9',
    kicker: '五色观 · 千里青绿',
    title: '多平台被动收入季度结构对比',
    subtitle: '2026 年 Q1–Q4 各分销渠道净结算收入（美元）',
    source: '口径：扣除平台抽成后净入账 · 五色观青绿矿彩',
    unitPrefix: '$',
    unitSuffix: '',
    sealText: '青绿',
    showRefBand: false,
    showTrendline: false,
    csv: `Quarter,Apify PPE,Creem Kits,Store Pro
Q1,420,680,310
Q2,890,1120,640
Q3,1540,1480,1020
Q4,2380,1960,1580`
  }
};
