import type {
  GenerationResult,
  GenerationTypeOption,
  HistoryTask,
  ProgressStep,
  ResultTab,
  StyleInfoItem,
} from "../types";

const encodeSvg = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

export const mockHoodiePreview = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 520">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f8fafc"/>
      <stop offset="1" stop-color="#dbe4ef"/>
    </linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="18" flood-color="#475569" flood-opacity=".18"/>
    </filter>
  </defs>
  <rect width="520" height="520" rx="28" fill="url(#bg)"/>
  <path d="M192 126c20-42 116-42 136 0l-35 60h-66l-35-60Z" fill="#f8f2e8" stroke="#e4d7c7" stroke-width="4" filter="url(#shadow)"/>
  <path d="M167 174c27-23 54-35 93-35s66 12 93 35l44 186-53 23-25-128v166H201V255l-25 128-53-23 44-186Z" fill="#fbf6ed" stroke="#d7c8b7" stroke-width="5" filter="url(#shadow)"/>
  <path d="M205 170c16 26 31 37 55 37s39-11 55-37" fill="none" stroke="#d5c4b1" stroke-width="5" stroke-linecap="round"/>
  <path d="M222 303h76c20 0 35 16 35 36v39H187v-39c0-20 15-36 35-36Z" fill="#f5ebdd" stroke="#d9c9b7" stroke-width="4"/>
  <path d="M224 207v84M296 207v84" stroke="#cfbda9" stroke-width="4" stroke-linecap="round"/>
  <circle cx="224" cy="302" r="5" fill="#cfbda9"/>
  <circle cx="296" cy="302" r="5" fill="#cfbda9"/>
  <path d="M196 421h128" stroke="#d8c8b5" stroke-width="12" stroke-linecap="round"/>
</svg>
`);

const denimThumb = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 140">
  <rect width="180" height="140" rx="16" fill="#f8fafc"/>
  <path d="M62 31h56l28 24 10 58-27 7-12-50v55H63V70l-12 50-27-7 10-58 28-24Z" fill="#93b6d7" stroke="#527392" stroke-width="4"/>
  <path d="M75 34c6 13 24 13 30 0M67 59h46M79 70h22" stroke="#36556f" stroke-width="3" fill="none"/>
</svg>
`);

const shirtThumb = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 140">
  <rect width="180" height="140" rx="16" fill="#f8fafc"/>
  <path d="M62 28h56l24 26 8 58-27 7-10-46v52H67V73l-10 46-27-7 8-58 24-26Z" fill="#eef5ff" stroke="#b8c9dc" stroke-width="4"/>
  <path d="M74 31l16 19 16-19M90 50v73" stroke="#8aa2b8" stroke-width="3" fill="none"/>
</svg>
`);

const pantsThumb = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 140">
  <rect width="180" height="140" rx="16" fill="#f8fafc"/>
  <path d="M58 22h64l8 101H99l-9-67-9 67H50L58 22Z" fill="#e9ddc7" stroke="#b7a384" stroke-width="4"/>
  <path d="M61 42h58M72 45l-8 18M108 45l8 18" stroke="#8c795d" stroke-width="3"/>
</svg>
`);

export const generationTypes: GenerationTypeOption[] = [
  {
    id: "frontBack",
    title: "生成正反面款式图",
    description: "生成服装正面和背面款式图",
    generation_type: "front_back_flat",
    skill_name: "fashion-tech-flat-drawing",
  },
  {
    id: "details",
    title: "生成细节图",
    description: "生成局部工艺和细节图",
    generation_type: "detail_drawing",
    skill_name: "fashion-detail-drawing",
  },
  {
    id: "process",
    title: "生成工艺说明",
    description: "生成缝制工艺和说明",
    generation_type: "process_description",
    skill_name: "fashion-process-description",
  },
  {
    id: "techPack",
    title: "生成 Tech Pack",
    description: "生成完整的工艺说明和物料清单",
    generation_type: "tech_pack",
    skill_name: "fashion-tech-pack",
  },
];

export const progressSteps: ProgressStep[] = [
  { id: 1, title: "图片分析", description: "识别服装类型与特征" },
  { id: 2, title: "结构理解", description: "分析版型与工艺细节" },
  { id: 3, title: "生成技术图", description: "AI 生成正反面款式图" },
  { id: 4, title: "完成", description: "输出最终结果" },
];

export const resultTabs: ResultTab[] = [
  { id: "frontBack", label: "正反面款式图" },
  { id: "details", label: "细节图" },
  { id: "process", label: "工艺说明" },
  { id: "fabric", label: "面料建议" },
];

export const styleInfo: StyleInfoItem[] = [
  { label: "品类", value: "连帽卫衣 Hoodie" },
  { label: "版型", value: "宽松版型" },
  { label: "面料", value: "棉质卫衣面料" },
  { label: "风格", value: "休闲" },
  { label: "季节", value: "秋冬" },
];

export const processHighlights = [
  "连帽设计，抽绳调节",
  "袋鼠口袋",
  "罗纹袖口与下摆",
  "双针车缝工艺",
  "内部包边处理",
];

export const promptText =
  "fashion technical flat drawing of a hoodie, front and back view, white background, vector line art, clean professional technical illustration, showing hood with drawstring, kangaroo pocket, ribbed cuffs and hem, oversized fit.";

export const fallbackGenerationResult: GenerationResult = {
  title: "连帽卫衣正反面款式图",
  garment_type: "连帽卫衣 Hoodie",
  fit: "宽松版型",
  fabric: "棉质卫衣面料",
  style: "休闲",
  season: "秋冬",
  technical_notes: processHighlights,
  prompt: promptText,
  negative_prompt: "low quality, blurry, distorted garment proportion, messy background, photorealistic model, wrinkled fabric noise.",
};

export const historyTasks: HistoryTask[] = [
  {
    id: "hoodie",
    name: "连帽卫衣_款式图",
    time: "2024-11-25 14:30",
    status: "完成",
    thumbnail: mockHoodiePreview,
  },
  {
    id: "denim",
    name: "牛仔外套_款式图",
    time: "2024-11-25 11:20",
    status: "完成",
    thumbnail: denimThumb,
  },
  {
    id: "shirt",
    name: "衬衫_款式图",
    time: "2024-11-24 16:45",
    status: "完成",
    thumbnail: shirtThumb,
  },
  {
    id: "pants",
    name: "工装裤_款式图",
    time: "2024-11-24 09:15",
    status: "完成",
    thumbnail: pantsThumb,
  },
];
