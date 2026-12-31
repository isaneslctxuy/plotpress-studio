/**
 * PlotPress Publication-Grade Aesthetic Systems
 * 6 studio-calibrated visual systems:
 *  - FT / Economist Editorial
 *  - Nature / Science Academic (Okabe-Ito colorblind-safe)
 *  - Swiss International Grid
 *  - Five-Color Guofeng v2.5 (墨韵 / 青绿 / 青瓷 — invariant Xuan paper + mineral pigments + Song woodblock frame + seal)
 */

export const THEMES = {
  guofeng_moyun: {
    id: 'guofeng_moyun',
    name: '五色观 · 墨韵',
    shortName: '墨韵宣纸',
    badge: 'GUOFENG v2.5',
    isGuofeng: true,
    bg: '#FBF9F4',
    surface: '#F4F1EB',
    ink: '#1A1C1A',
    inkSoft: '#4A504C',
    muted: '#7B807C',
    grid: 'rgba(26, 28, 26, 0.09)',
    axis: '#2E322F',
    accent: '#823B2A',
    seal: '#823B2A',
    sealText: '墨谱',
    series: ['#823B2A', '#2B463C', '#C2A066', '#789A90', '#5A4A42', '#3F5E6B'],
    bandFill: 'rgba(194, 160, 102, 0.14)',
    bandStroke: '#C2A066',
    fontTitle: '"Noto Serif SC", "Songti SC", "STSong", Georgia, serif',
    fontBody: '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", -apple-system, sans-serif',
    fontMono: '"JetBrains Mono", "SFMono-Regular", Consolas, monospace',
    songFrame: true,
    paperNoise: true,
    topRuleColor: '#823B2A',
    topRuleHeight: 0
  },

  guofeng_qinglv: {
    id: 'guofeng_qinglv',
    name: '五色观 · 青绿',
    shortName: '千里青绿',
    badge: 'GUOFENG v2.5',
    isGuofeng: true,
    bg: '#FBF9F4',
    surface: '#F4F1EB',
    ink: '#1A1C1A',
    inkSoft: '#4A504C',
    muted: '#78827E',
    grid: 'rgba(47, 93, 115, 0.10)',
    axis: '#2C3A3F',
    accent: '#2F5D73',
    seal: '#823B2A',
    sealText: '青绿',
    series: ['#2F5D73', '#4E8270', '#A57850', '#8FB0A4', '#823B2A', '#5C6F7B'],
    bandFill: 'rgba(143, 176, 164, 0.16)',
    bandStroke: '#4E8270',
    fontTitle: '"Noto Serif SC", "Songti SC", "STSong", Georgia, serif',
    fontBody: '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", -apple-system, sans-serif',
    fontMono: '"JetBrains Mono", "SFMono-Regular", Consolas, monospace',
    songFrame: true,
    paperNoise: true,
    topRuleColor: '#2F5D73',
    topRuleHeight: 0
  },

  guofeng_qingci: {
    id: 'guofeng_qingci',
    name: '五色观 · 青瓷',
    shortName: '汝窑青瓷',
    badge: 'GUOFENG v2.5',
    isGuofeng: true,
    bg: '#FBF9F4',
    surface: '#F4F1EB',
    ink: '#1A1C1A',
    inkSoft: '#4A504C',
    muted: '#7E8684',
    grid: 'rgba(62, 106, 100, 0.10)',
    axis: '#344240',
    accent: '#3E6A64',
    seal: '#823B2A',
    sealText: '天青',
    series: ['#3E6A64', '#6C86A0', '#B89A62', '#A9C0B9', '#823B2A', '#54686B'],
    bandFill: 'rgba(169, 192, 185, 0.18)',
    bandStroke: '#3E6A64',
    fontTitle: '"Noto Serif SC", "Songti SC", "STSong", Georgia, serif',
    fontBody: '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", -apple-system, sans-serif',
    fontMono: '"JetBrains Mono", "SFMono-Regular", Consolas, monospace',
    songFrame: true,
    paperNoise: true,
    topRuleColor: '#3E6A64',
    topRuleHeight: 0
  },

  ft_economist: {
    id: 'ft_economist',
    name: 'FT / Economist Editorial',
    shortName: '财经杂志',
    badge: 'EDITORIAL',
    isGuofeng: false,
    bg: '#FFF7EE',
    surface: '#F7EBDD',
    ink: '#1E1A17',
    inkSoft: '#594F47',
    muted: '#867A70',
    grid: 'rgba(30, 26, 23, 0.10)',
    axis: '#1E1A17',
    accent: '#B71C2B',
    seal: '#B71C2B',
    sealText: '',
    series: ['#B71C2B', '#0D5E82', '#D97706', '#2A7B6F', '#6B4C7A', '#4B5563'],
    bandFill: 'rgba(13, 94, 130, 0.10)',
    bandStroke: '#0D5E82',
    fontTitle: 'Georgia, "Noto Serif SC", "Times New Roman", serif',
    fontBody: '"Inter", "PingFang SC", -apple-system, BlinkMacSystemFont, sans-serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    songFrame: false,
    paperNoise: false,
    topRuleColor: '#B71C2B',
    topRuleHeight: 4
  },

  nature_academic: {
    id: 'nature_academic',
    name: 'Nature / Science Journal',
    shortName: '顶刊学术',
    badge: 'ACADEMIC',
    isGuofeng: false,
    bg: '#FFFFFF',
    surface: '#F8FAFC',
    ink: '#0F172A',
    inkSoft: '#334155',
    muted: '#64748B',
    grid: 'rgba(15, 23, 42, 0.08)',
    axis: '#0F172A',
    accent: '#0072B2',
    seal: '#0072B2',
    sealText: '',
    // Okabe-Ito colorblind-safe publication palette
    series: ['#0072B2', '#D55E00', '#009E73', '#CC79A7', '#E69F00', '#56B4E9'],
    bandFill: 'rgba(0, 114, 178, 0.09)',
    bandStroke: '#0072B2',
    fontTitle: '"Helvetica Neue", Arial, "PingFang SC", sans-serif',
    fontBody: '"Helvetica Neue", Arial, "PingFang SC", sans-serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    songFrame: false,
    paperNoise: false,
    topRuleColor: '#0F172A',
    topRuleHeight: 2
  },

  swiss_grid: {
    id: 'swiss_grid',
    name: 'Swiss International Grid',
    shortName: '瑞士网格',
    badge: 'SWISS',
    isGuofeng: false,
    bg: '#F4F4F0',
    surface: '#EAEAE4',
    ink: '#111111',
    inkSoft: '#3F3F3C',
    muted: '#73736E',
    grid: 'rgba(17, 17, 17, 0.11)',
    axis: '#111111',
    accent: '#D92B2B',
    seal: '#D92B2B',
    sealText: '',
    series: ['#D92B2B', '#111111', '#1D4ED8', '#047857', '#B45309', '#52525B'],
    bandFill: 'rgba(217, 43, 43, 0.09)',
    bandStroke: '#D92B2B',
    fontTitle: '"Inter", "Helvetica Neue", "PingFang SC", sans-serif',
    fontBody: '"Inter", "Helvetica Neue", "PingFang SC", sans-serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    songFrame: false,
    paperNoise: false,
    topRuleColor: '#111111',
    topRuleHeight: 6
  }
};

export const ASPECT_RATIOS = {
  '16:9': { label: '16:9 Presentation', width: 1200, height: 675 },
  '4:3':  { label: '4:3 Journal / Report', width: 1080, height: 810 },
  '3:4':  { label: '3:4 Editorial Card', width: 900, height: 1200 },
  '1:1':  { label: '1:1 Square', width: 1000, height: 1000 }
};

export function getTheme(id) {
  return THEMES[id] || THEMES.guofeng_moyun;
}
