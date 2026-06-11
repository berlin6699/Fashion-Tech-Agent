import { Copy, Download, FileText, Maximize2, Palette, Scissors } from "lucide-react";
import { resultTabs } from "../data/mockData";
import { resolveApiAssetUrl } from "../services/api";
import type { GenerationResult, ResultTabId } from "../types";

interface ResultCanvasProps {
  activeTab: ResultTabId;
  result: GenerationResult | null;
  resultReady: boolean;
  isGenerating: boolean;
  onTabChange: (tab: ResultTabId) => void;
  onDownload: () => void;
  onCopyCanvas: () => void;
  onZoom: () => void;
}

function HoodieTechnicalDrawing() {
  return (
    <svg
      aria-label="连帽卫衣正反面技术图"
      className="h-full w-full"
      fill="none"
      viewBox="0 0 920 560"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="920" height="560" rx="24" fill="#ffffff" />
      <text fill="#0F172A" fontFamily="Arial" fontSize="16" fontWeight="700" x="190" y="50">
        正面 / FRONT
      </text>
      <text fill="#0F172A" fontFamily="Arial" fontSize="16" fontWeight="700" x="610" y="50">
        背面 / BACK
      </text>

      <g stroke="#151A24" strokeLinecap="round" strokeLinejoin="round">
        <path d="M236 108c28-52 146-52 174 0l-45 74h-84l-45-74Z" strokeWidth="4" />
        <path d="M260 122c18 36 43 54 63 54s45-18 63-54" strokeWidth="3" />
        <path d="M288 168c6 21 18 36 35 36s29-15 35-36" strokeWidth="2.6" />
        <path d="M219 169c35-28 65-43 104-43s69 15 104 43l50 232-62 18-27-152v220H258V267l-27 152-62-18 50-232Z" strokeWidth="4" />
        <path d="M260 486h126" strokeWidth="15" />
        <path d="M172 401l59 18M415 419l59-18" strokeWidth="13" />
        <path d="M282 310h82c31 0 55 24 55 55v54H227v-54c0-31 24-55 55-55Z" strokeWidth="3" />
        <path d="M240 368h178M258 419h130" strokeWidth="2" />
        <path d="M300 196v92M346 196v92" strokeWidth="2.6" />
        <circle cx="300" cy="304" fill="#151A24" r="4" />
        <circle cx="346" cy="304" fill="#151A24" r="4" />
        <path d="M220 170c25 56 35 114 35 179M426 170c-25 56-35 114-35 179" strokeWidth="1.8" />
      </g>

      <g stroke="#151A24" strokeLinecap="round" strokeLinejoin="round">
        <path d="M610 112c42-50 124-50 166 0l-24 87H634l-24-87Z" strokeWidth="4" />
        <path d="M588 172c36-30 68-45 105-45s69 15 105 45l52 230-61 18-27-153v220H624V267l-27 153-61-18 52-230Z" strokeWidth="4" />
        <path d="M624 486h138" strokeWidth="15" />
        <path d="M539 402l58 18M789 420l58-18" strokeWidth="13" />
        <path d="M623 173c14 30 36 48 70 48s56-18 70-48" strokeWidth="2.8" />
        <path d="M590 174c25 58 34 116 34 176M796 174c-25 58-34 116-34 176" strokeWidth="1.8" />
        <path d="M628 222c42 23 88 23 130 0" strokeWidth="1.8" />
      </g>

      <text fill="#334155" fontFamily="Arial" fontSize="16" fontWeight="700" x="282" y="530">
        正面图
      </text>
      <text fill="#334155" fontFamily="Arial" fontSize="16" fontWeight="700" x="650" y="530">
        背面图
      </text>
    </svg>
  );
}

function BackendImageView({ imageUrl }: { imageUrl: string }) {
  return (
    <div className="flex h-full items-center justify-center bg-slate-50 p-6">
      <div className="relative h-full w-full overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <img
          alt="后端生成的服装技术图"
          className="h-full w-full object-contain"
          src={imageUrl}
        />
        <span className="absolute left-4 top-4 rounded-full border border-slate-200 bg-white/90 px-3 py-1 text-xs font-bold text-slate-600 shadow-sm backdrop-blur">
          后端生成结果
        </span>
      </div>
    </div>
  );
}

function DetailsView({
  imageUrls,
  notes,
}: {
  imageUrls: string[];
  notes: string[];
}) {
  if (imageUrls.length > 0) {
    return (
      <div className="grid h-full grid-cols-3 gap-4 p-8">
        {imageUrls.slice(0, 3).map((url, index) => (
          <div
            key={url}
            className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4"
          >
            <div className="min-h-0 flex-1 rounded-xl bg-slate-50 p-3">
              <img
                alt={`细节图 ${index + 1}`}
                className="h-full w-full object-contain"
                src={url}
              />
            </div>
            <p className="mt-3 text-sm font-bold text-slate-800">局部细节 {index + 1}</p>
          </div>
        ))}
      </div>
    );
  }

  const items = [
    { icon: Scissors, title: "帽口结构", body: notes[0] ?? "双层帽片，抽绳通道宽 2.8cm。" },
    { icon: FileText, title: "袋鼠口袋", body: notes[1] ?? "口袋两侧加固，开口压 0.6cm 明线。" },
    { icon: Palette, title: "罗纹部位", body: notes[2] ?? "袖口与下摆使用 2x2 罗纹，回弹率高。" },
  ];

  return (
    <div className="grid h-full grid-cols-3 gap-4 p-8">
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <div
            key={item.title}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 text-base font-bold text-slate-950">{item.title}</h3>
              <p className="mt-2 text-sm font-medium leading-6 text-slate-500">{item.body}</p>
            </div>
            <div className="mt-6 h-28 rounded-xl border border-dashed border-slate-300 subtle-grid" />
          </div>
        );
      })}
    </div>
  );
}

function ProcessView({ result }: { result: GenerationResult | null }) {
  const rows = result?.process_description
    ? result.process_description.split(/\n+/).filter(Boolean).slice(0, 6)
    : [
        "肩缝：四线包缝后压 0.6cm 明线",
        "袖笼：双针车缝，线迹平顺无扭曲",
        "下摆：罗纹拼接，缝份倒向大身",
        "帽绳：金属包头，绳孔加固处理",
      ];

  return (
    <div className="h-full p-8">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {rows.map((row, index) => {
          const [part, process] = row.includes("：") ? row.split(/：(.+)/) : [`工艺 ${index + 1}`, row];

          return (
            <div
              key={`${part}-${index}`}
              className="grid grid-cols-[120px_1fr] border-b border-slate-200 last:border-b-0"
            >
              <div className="bg-slate-50 px-5 py-4 text-sm font-bold text-slate-700">
                {String(index + 1).padStart(2, "0")} {part}
              </div>
              <div className="px-5 py-4 text-sm font-semibold text-slate-600">
                {process}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function FabricView({ result }: { result: GenerationResult | null }) {
  const fabrics = [
    { name: result?.fabric ?? "棉质卫衣布", color: "#F2EDE5" },
    { name: "抓绒内里", color: "#E5EEF9" },
    { name: "2x2 罗纹", color: "#D6DCE8" },
  ];

  return (
    <div className="grid h-full grid-cols-3 gap-4 p-8">
      {fabrics.map((fabric) => (
        <div key={fabric.name} className="rounded-2xl border border-slate-200 bg-white p-5">
          <div
            className="h-36 rounded-xl border border-slate-200"
            style={{ backgroundColor: fabric.color }}
          />
          <h3 className="mt-4 text-sm font-bold text-slate-950">{fabric.name}</h3>
          <p className="mt-2 text-xs font-medium leading-5 text-slate-500">
            推荐用于秋冬休闲 Hoodie，具备稳定挺括度与柔软触感。
          </p>
        </div>
      ))}
    </div>
  );
}

export function ResultCanvas({
  activeTab,
  result,
  resultReady,
  isGenerating,
  onTabChange,
  onDownload,
  onCopyCanvas,
  onZoom,
}: ResultCanvasProps) {
  const combinedImageUrl = resolveApiAssetUrl(result?.combined_image_url);
  const detailImageUrls = result?.detail_image_urls?.map(resolveApiAssetUrl).filter(Boolean) ?? [];
  const notes = result?.technical_notes ?? [];

  const renderContent = () => {
    if (isGenerating || !resultReady) {
      return (
        <div className="flex h-full flex-col items-center justify-center text-center">
          <div className="h-16 w-16 rounded-2xl border border-brand-100 bg-brand-50 p-3">
            <div className="h-full w-full animate-pulse rounded-xl bg-brand-500/70" />
          </div>
          <p className="mt-4 text-sm font-bold text-slate-800">正在生成专业技术图</p>
          <p className="mt-2 text-xs font-medium text-slate-500">
            后端任务轮询中，完成后会自动刷新结果
          </p>
        </div>
      );
    }

    if (activeTab === "details") return <DetailsView imageUrls={detailImageUrls} notes={notes} />;
    if (activeTab === "process") return <ProcessView result={result} />;
    if (activeTab === "fabric") return <FabricView result={result} />;
    if (combinedImageUrl) return <BackendImageView imageUrl={combinedImageUrl} />;

    return <HoodieTechnicalDrawing />;
  };

  return (
    <section className="card-shell overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="text-sm font-bold text-slate-950">4. 生成结果</h2>
          <p className="mt-1 text-xs font-medium text-slate-500">
            优先展示后端返回的 combined_image_url
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600"
            title="下载"
            type="button"
            onClick={onDownload}
          >
            <Download className="h-4 w-4" />
          </button>
          <button
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600"
            title="放大"
            type="button"
            onClick={onZoom}
          >
            <Maximize2 className="h-4 w-4" />
          </button>
          <button
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600"
            title="复制"
            type="button"
            onClick={onCopyCanvas}
          >
            <Copy className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="border-b border-slate-200 px-5">
        <div className="flex gap-1">
          {resultTabs.map((tab) => (
            <button
              key={tab.id}
              className={`relative h-11 px-4 text-sm font-bold transition ${
                activeTab === tab.id ? "text-brand-700" : "text-slate-500 hover:text-slate-900"
              }`}
              type="button"
              onClick={() => onTabChange(tab.id)}
            >
              {tab.label}
              {activeTab === tab.id ? (
                <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-brand-500" />
              ) : null}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[448px] bg-white">{renderContent()}</div>
    </section>
  );
}
