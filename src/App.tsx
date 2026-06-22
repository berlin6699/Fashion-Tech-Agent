import {
  createContext,
  FormEvent,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  ChevronRight,
  Crown,
  Download,
  FileText,
  Grid2X2,
  Layers,
  Library,
  LogOut,
  PanelRight,
  Search,
  Settings,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import {
  analyzeProject,
  checkBackendHealth,
  createExport,
  createProject,
  generateLayout,
  getExport,
  getTemplate,
  getUsageSummary,
  listExports,
  listProjects,
  listTemplates,
  login,
  register,
  resolveApiAssetUrl,
} from "./services/api";
import type {
  AiAnalysisResult,
  ExportFormat,
  ExportRecord,
  FontSuggestion,
  LayoutModeId,
  LayoutResult,
  Project,
  ProjectDraft,
  Template,
  UsageSummary,
  User,
} from "./types";

type ToastTone = "success" | "info" | "error";

interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

interface AppStateValue {
  user: User | null;
  setUser: (user: User | null) => void;
  draft: ProjectDraft;
  setDraft: (draft: ProjectDraft | ((current: ProjectDraft) => ProjectDraft)) => void;
  resetDraft: () => void;
  notify: (message: string, tone?: ToastTone) => void;
  healthLabel: string;
}

const AppStateContext = createContext<AppStateValue | null>(null);

const userStorageKey = "ai-layout-user";

const sampleConcept =
  "本系列灵感源于上世纪70年代解构主义建筑，通过错位网格与不对称剪裁，探索身体与空间之间的张力关系。色调偏冷灰与哑黑，拒绝装饰，只保留结构。";

const fallbackAnalysis: AiAnalysisResult = {
  analysis_id: "analysis_local",
  keywords: ["解构", "建筑", "不对称", "空间张力"],
  style_direction: "实验性不对称网格",
  mood: "冷静、克制、结构化",
  narrative:
    "以建筑体块的错位关系重组服装轮廓，让页面节奏呈现出从左到右、从疏到密的视觉推进。",
  layout_suggestions: [
    {
      id: "style_experimental_grid",
      name: "实验性不对称网格",
      description: "适合表达解构主义、留白、错位叙事和空间张力。",
      tags: ["非对称", "轴线偏移", "中等留白"],
    },
    {
      id: "style_minimal_white",
      name: "极简高留白",
      description: "适合强调单件作品与材料细节，页面节奏更安静。",
      tags: ["留白", "克制", "作品集"],
    },
  ],
  font_suggestions: [
    {
      id: "didone_editorial",
      name: "Didone 编辑风格",
      title_font: "Libre Bodoni",
      body_font: "Archivo",
      title_size: "48pt",
      subtitle_size: "26pt",
      body_size: "10pt",
      tone: "推荐",
    },
    {
      id: "swiss_grotesque",
      name: "Swiss Grotesque",
      title_font: "Inter Tight",
      body_font: "Inter",
      title_size: "42pt",
      subtitle_size: "22pt",
      body_size: "10pt",
      tone: "实验性",
    },
  ],
};

const fallbackLayout: LayoutResult = {
  layout_id: "layout_local",
  project_id: "project_local",
  title: "Form Follows Concept",
  spreads: [
    {
      index: 1,
      stage_id: "cover",
      title: "封面 / Cover",
      preview_url: "",
      notes: "用单一英雄视觉与克制标题建立系列身份。",
    },
    {
      index: 2,
      stage_id: "inspiration",
      title: "灵感研究 / Inspiration",
      preview_url: "",
      notes: "展示可追溯的研究来源、图像序列与设计关联。",
    },
    {
      index: 3,
      stage_id: "concept-moodboard",
      title: "概念情绪板 / Concept Moodboard",
      preview_url: "",
      notes: "将研究压缩为色彩、情绪、材质隐喻与视觉命题。",
    },
    {
      index: 4,
      stage_id: "silhouette-sketch",
      title: "廓形与草图实验 / Silhouette & Sketch",
      preview_url: "",
      notes: "展示廓形矩阵、比例实验、草图家族与筛选逻辑。",
    },
    {
      index: 5,
      stage_id: "fabric-experiment",
      title: "面料实验 / Fabric Experiment",
      preview_url: "",
      notes: "呈现样布、微距肌理、改造实验和材料结论。",
    },
    {
      index: 6,
      stage_id: "fitting-render",
      title: "试衣与效果图 / Fitting & Render",
      preview_url: "",
      notes: "并置试衣证据、结构修正、款式图和最终效果图。",
    },
    {
      index: 7,
      stage_id: "lineup",
      title: "系列款式图 / Collection Lineup",
      preview_url: "",
      notes: "以一致比例展示系列节奏、色彩推进和造型差异。",
    },
    {
      index: 8,
      stage_id: "editorial",
      title: "时装大片 / Editorial",
      preview_url: "",
      notes: "用摄影、场景、光线与姿态完成系列叙事。",
    },
  ],
  project_info: {
    mode: "Moodboard",
    style: "实验性不对称网格",
    fonts: "Libre Bodoni + Archivo",
    size: "A4 landscape",
  },
};

const onboardingSteps = [
  {
    slug: "concept",
    index: "01",
    title: "输入设计理念",
    subtitle: "用文字描述你的系列主题、灵感来源、风格取向与情绪表达。",
    detail: "AI 将分析文本并推荐最适合的排版风格。",
    next: "/onboarding/style",
  },
  {
    slug: "style",
    index: "02",
    title: "AI 风格匹配",
    subtitle: "根据系列叙事生成布局逻辑、字体方向和页面节奏。",
    detail: "系统会提炼关键词、情绪和适配的版式结构。",
    next: "/onboarding/export",
  },
  {
    slug: "export",
    index: "03",
    title: "预览与导出",
    subtitle: "生成多页作品集预览，并导出 IDML、PSD、PPTX 或 PDF。",
    detail: "第一版会模拟导出文件，后续可替换为真实可编辑文件。",
    next: "/app/projects",
  },
];

const modeOptions: Array<{
  id: LayoutModeId;
  title: string;
  label: string;
  description: string;
  paid?: boolean;
}> = [
  {
    id: "basic",
    title: "基础排版",
    label: "BASIC LAYOUT",
    description: "标准化网格对齐排版，适合整理大量图片和项目资料。",
  },
  {
    id: "moodboard",
    title: "艺术作品集",
    label: "ART PORTFOLIO",
    description: "高级艺术排版引擎，支持 Moodboard、Lookbook 和毕业设计展示。",
    paid: true,
  },
  {
    id: "experimental",
    title: "Experimental",
    label: "ASYMMETRIC LOGIC",
    description: "从左到右推进叙事，使用错位网格和强留白。",
    paid: true,
  },
];

const exportFormats: Array<{
  id: ExportFormat;
  title: string;
  description: string;
}> = [
  { id: "idml", title: "IDML", description: "Adobe InDesign 可编辑文件" },
  { id: "psd", title: "PSD", description: "Photoshop 图层合成文件" },
  { id: "pptx", title: "PPTX", description: "演示文稿，兼容 WPS" },
  { id: "pdf", title: "PDF", description: "作品集展示文件" },
];

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function useAppState() {
  const value = useContext(AppStateContext);

  if (!value) {
    throw new Error("useAppState must be used inside AppStateContext");
  }

  return value;
}

function App() {
  const [user, setUserState] = useState<User | null>(() => {
    const raw = window.localStorage.getItem(userStorageKey);
    if (!raw) return null;

    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  });
  const [draft, setDraft] = useState<ProjectDraft>({ exportFormat: "idml", currentSpread: 1 });
  const [toast, setToast] = useState<ToastState | null>(null);
  const [healthLabel, setHealthLabel] = useState("checking");

  const setUser = useCallback((nextUser: User | null) => {
    setUserState(nextUser);
    if (nextUser) {
      window.localStorage.setItem(userStorageKey, JSON.stringify(nextUser));
    } else {
      window.localStorage.removeItem(userStorageKey);
    }
  }, []);

  const notify = useCallback((message: string, tone: ToastTone = "info") => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 2600);
  }, []);

  useEffect(() => {
    let mounted = true;
    checkBackendHealth()
      .then((health) => {
        if (!mounted) return;
        setHealthLabel(health.deerflow.connected ? "DeerFlow online" : "Mock fallback");
      })
      .catch(() => {
        if (mounted) setHealthLabel("Backend offline");
      });

    return () => {
      mounted = false;
    };
  }, []);

  const value = useMemo<AppStateValue>(
    () => ({
      user,
      setUser,
      draft,
      setDraft,
      resetDraft: () => setDraft({ exportFormat: "idml", currentSpread: 1 }),
      notify,
      healthLabel,
    }),
    [draft, healthLabel, notify, setUser, user],
  );

  return (
    <AppStateContext.Provider value={value}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/onboarding/:step" element={<OnboardingPage />} />
          <Route path="/app/*" element={<ProtectedApp />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastViewport toast={toast} />
      </BrowserRouter>
    </AppStateContext.Provider>
  );
}

function ToastViewport({ toast }: { toast: ToastState | null }) {
  if (!toast) return null;

  const toneClass =
    toast.tone === "success"
      ? "border-emerald-200 text-emerald-700"
      : toast.tone === "error"
        ? "border-red-200 text-red-700"
        : "border-neutral-200 text-neutral-800";

  return (
    <div className="pointer-events-none fixed right-6 top-6 z-50">
      <div className={cx("border bg-white px-4 py-3 text-sm shadow-page", toneClass)}>
        {toast.message}
      </div>
    </div>
  );
}

function HomePage() {
  const { user, healthLabel } = useAppState();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const authMode = searchParams.get("auth");

  const openAuth = (mode: "login" | "register") => {
    const next = new URLSearchParams(searchParams);
    next.set("auth", mode);
    setSearchParams(next);
  };

  const closeAuth = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("auth");
    setSearchParams(next);
  };

  const startCreating = () => {
    if (user) {
      navigate("/app/projects");
      return;
    }
    openAuth("login");
  };

  return (
    <main className="min-h-screen bg-page text-neutral-950">
      <header className="flex h-20 items-center justify-between border-b border-neutral-200 px-10">
        <Link className="font-serif text-2xl italic" to="/">
          AiLayout
        </Link>
        <div className="flex items-center gap-5 text-sm text-neutral-500">
          <span>专业排版引擎</span>
          <span className="border border-neutral-200 px-3 py-1">{healthLabel}</span>
          {user ? (
            <Link className="black-button" to="/app/projects">
              进入工作台
            </Link>
          ) : (
            <button className="black-button" onClick={() => openAuth("login")} type="button">
              登录 / LOGIN
            </button>
          )}
        </div>
      </header>

      <section className="grid min-h-[calc(100vh-128px)] grid-cols-[1fr_1fr] border-b border-neutral-200">
        <div className="flex flex-col justify-center border-r border-neutral-200 px-16">
          <p className="eyebrow text-red-700">AI-POWERED EDITORIAL ENGINE — V1.0</p>
          <h1 className="mt-8 max-w-xl font-serif text-[116px] leading-[0.92]">
            AI
            <br />
            Layout
          </h1>
          <div className="my-8 h-px w-full bg-neutral-200" />
          <p className="max-w-md text-xl leading-9 text-neutral-600">
            专为服装设计与艺术作品集打造的高端 AI 排版引擎。输入概念，输出可二次编辑的专业工程文件。
          </p>
          <p className="mt-6 max-w-md text-sm leading-7 text-neutral-400">
            High-fidelity layout generation for fashion design portfolios. Export to IDML, PSD, PPTX, or PDF.
          </p>
          <div className="mt-16 flex items-center gap-8">
            <button className="black-button h-14 px-12" onClick={startCreating} type="button">
              开始创作 / START CREATING
            </button>
            <Link className="text-sm text-neutral-500 hover:text-neutral-900" to="/pricing">
              免费试用 — BASIC PLAN
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-center px-14">
          <p className="eyebrow text-red-700">ART PORTFOLIO PREVIEW — MOODBOARD TYPE</p>
          <div className="mt-10 grid gap-10">
            <PortfolioPreview index="01" title="平衡" subtitle="EQUILIBRIUM, 2026" />
            <PortfolioPreview index="02" title="寂静回声" subtitle="ECHO OF SILENCE, 2026" inverse />
          </div>
          <div className="mt-10 flex justify-end gap-3 border-t border-neutral-200 pt-4 text-xs text-neutral-400">
            {exportFormats.map((format) => (
              <span className="border border-neutral-200 px-3 py-1" key={format.id}>
                {format.title}
              </span>
            ))}
          </div>
        </div>
      </section>

      <footer className="flex h-12 items-center justify-between px-10 text-xs text-neutral-400">
        <div className="flex gap-8">
          <Link to="/pricing">基础排版 BASIC</Link>
          <button onClick={startCreating} type="button">
            艺术作品集 PORTFOLIO
          </button>
          <span>关于我们 ABOUT</span>
        </div>
        <span>© 2026 AiLayout Studio</span>
      </footer>

      {(authMode === "login" || authMode === "register") && (
        <AuthModal mode={authMode} onClose={closeAuth} onSwitch={openAuth} />
      )}
    </main>
  );
}

function PortfolioPreview({
  index,
  title,
  subtitle,
  inverse = false,
}: {
  index: string;
  title: string;
  subtitle: string;
  inverse?: boolean;
}) {
  return (
    <div className="relative grid grid-cols-[1.15fr_0.85fr] gap-5">
      <span className="absolute -left-2 top-24 font-serif text-8xl italic text-white">{index}</span>
      <div className={cx("portfolio-tile h-48", inverse && "bg-neutral-900")} />
      <div className="grid gap-3">
        <div className="portfolio-sheet">
          <div className="h-16 bg-neutral-900" />
          <div className="grid grid-cols-4 gap-2">
            <span className="h-8 bg-stone-200" />
            <span className="h-8 bg-neutral-300" />
            <span className="h-8 bg-neutral-700" />
            <span className="h-8 bg-black" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <span className="h-10 border border-neutral-200" />
            <span className="h-10 border border-neutral-200" />
            <span className="h-10 border border-neutral-200" />
          </div>
        </div>
        <div className="text-sm text-neutral-500">
          <div>{title}</div>
          <div className="text-xs uppercase">{subtitle}</div>
        </div>
      </div>
    </div>
  );
}

function AuthModal({
  mode,
  onClose,
  onSwitch,
}: {
  mode: "login" | "register";
  onClose: () => void;
  onSwitch: (mode: "login" | "register") => void;
}) {
  const { setUser, notify } = useAppState();
  const navigate = useNavigate();
  const [name, setName] = useState("AiLayout User");
  const [email, setEmail] = useState("designer@ailayout.studio");
  const [password, setPassword] = useState("password");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);

    try {
      const response =
        mode === "login" ? await login(email, password) : await register(name, email, password);
      setUser(response.user);
      notify(mode === "login" ? "登录成功" : "账户已创建", "success");
      onClose();
      navigate(mode === "register" ? "/onboarding/concept" : "/app/projects");
    } catch (error) {
      notify(error instanceof Error ? error.message : "账户操作失败", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55">
      <form className="w-[420px] max-w-[calc(100vw-2rem)] border border-neutral-200 bg-white p-8 shadow-page" onSubmit={submit}>
        <div className="flex items-start justify-between">
          <div>
            <p className="font-serif text-xl italic">AiLayout</p>
            <h2 className="mt-4 text-2xl font-bold">{mode === "login" ? "欢迎回来" : "创建账户"}</h2>
          </div>
          <button className="icon-button" onClick={onClose} type="button">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-8 grid gap-4">
          {mode === "register" && (
            <label className="field-label">
              姓名 / NAME
              <input className="field-input" value={name} onChange={(event) => setName(event.target.value)} />
            </label>
          )}
          <label className="field-label">
            邮箱 / EMAIL
            <input
              className="field-input"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="field-label">
            密码 / PASSWORD
            <input
              className="field-input"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
        </div>

        <button className="black-button mt-6 h-12 w-full" disabled={busy} type="submit">
          {busy ? "处理中..." : mode === "login" ? "登录 / SIGN IN" : "创建账户 / CREATE ACCOUNT"}
        </button>

        <button
          className="mt-5 w-full text-sm text-red-700"
          onClick={() => onSwitch(mode === "login" ? "register" : "login")}
          type="button"
        >
          {mode === "login" ? "创建新账户" : "已有账户？去登录"}
        </button>
      </form>
    </div>
  );
}

function OnboardingPage() {
  const { step } = useParams();
  const navigate = useNavigate();
  const current = onboardingSteps.find((item) => item.slug === step) ?? onboardingSteps[0];

  return (
    <main className="min-h-screen bg-page">
      <SimpleTopbar right={`STEP ${current.index} — AI LAYOUT`} />
      <section className="grid min-h-[calc(100vh-80px)] grid-cols-[1fr_1fr]">
        <div className="flex flex-col justify-center border-r border-neutral-200 px-20">
          <span className="font-serif text-8xl italic text-neutral-100">{current.index}</span>
          <p className="eyebrow text-red-700">{current.title}</p>
          <h1 className="mt-5 text-4xl font-bold">{current.title}</h1>
          <p className="mt-6 max-w-xl text-lg leading-9 text-neutral-600">{current.subtitle}</p>
          <p className="mt-4 max-w-lg text-sm leading-7 text-neutral-400">{current.detail}</p>
          <div className="mt-14 flex items-center gap-4">
            <button className="black-button h-12 px-10" onClick={() => navigate(current.next)} type="button">
              {current.slug === "export" ? "进入工作台" : "下一步"}
              <ArrowRight className="h-4 w-4" />
            </button>
            <button className="text-sm text-neutral-500" onClick={() => navigate("/app/projects")} type="button">
              跳过引导
            </button>
          </div>
        </div>
        <div className="flex items-center justify-center px-20">
          <div className="w-full border border-neutral-200 bg-white p-8 shadow-page">
            {current.slug === "concept" && <ConceptMockup />}
            {current.slug === "style" && <StyleMockup />}
            {current.slug === "export" && <ExportMockup />}
          </div>
        </div>
      </section>
    </main>
  );
}

function SimpleTopbar({ right }: { right: string }) {
  return (
    <header className="flex h-20 items-center justify-between border-b border-neutral-200 bg-white px-10">
      <Link className="font-serif text-2xl italic" to="/">
        AiLayout
      </Link>
      <span className="text-sm text-neutral-400">{right}</span>
    </header>
  );
}

function ProtectedApp() {
  const { user } = useAppState();

  if (!user) {
    return <Navigate to="/?auth=login" replace />;
  }

  return <AppShell />;
}

function AppShell() {
  const { setUser, user, healthLabel } = useAppState();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { to: "/app/projects", label: "我的项目", icon: FileText },
    { to: "/app/templates", label: "模板库", icon: Star },
    { to: "/app/exports", label: "导出记录", icon: Download },
    { to: "/app/usage", label: "用量统计", icon: BarChart3 },
  ];

  return (
    <div className="app-shell min-h-screen bg-page text-neutral-950">
      <header className="app-mobile-header">
        <div className="flex items-center justify-between gap-4">
          <Link className="font-serif text-2xl italic" to="/app/projects">
            AiLayout
          </Link>
          <button
            className="icon-button"
            onClick={() => {
              setUser(null);
              navigate("/");
            }}
            type="button"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 text-xs text-neutral-500">
          <span>{user?.plan === "free" ? "BASIC" : "PRO"}</span>
          <span className="border border-neutral-200 px-2 py-1">{healthLabel}</span>
        </div>
        <nav className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname.startsWith(item.to);
            return (
              <Link className={cx("mobile-nav-link", active && "mobile-nav-link-active")} key={item.to} to={item.to}>
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </header>

      <aside className="desktop-sidebar fixed inset-y-0 left-0 z-20 w-72 border-r border-neutral-200 bg-white">
        <div className="border-b border-neutral-200 p-8">
          <Link className="font-serif text-2xl italic" to="/app/projects">
            AiLayout
          </Link>
          <div className="mt-5 flex items-center gap-2 text-sm text-neutral-500">
            <span className="border border-red-200 px-2 py-1 text-red-700">VIP</span>
            <span>{user?.plan === "free" ? "基础版" : "专业版"}</span>
          </div>
        </div>

        <nav className="grid gap-1 p-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname.startsWith(item.to);
            return (
              <Link className={cx("sidebar-link", active && "sidebar-link-active")} key={item.to} to={item.to}>
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 border-t border-neutral-200 p-5">
          <div className="mb-4 border border-neutral-200 px-3 py-2 text-xs text-neutral-500">{healthLabel}</div>
          <button className="sidebar-link w-full" type="button">
            <Settings className="h-4 w-4" />
            账户设置
          </button>
          <button
            className="sidebar-link w-full"
            onClick={() => {
              setUser(null);
              navigate("/");
            }}
            type="button"
          >
            <LogOut className="h-4 w-4" />
            退出登录
          </button>
        </div>
      </aside>

      <div className="app-content ml-72 min-h-screen">
        <Routes>
          <Route index element={<Navigate to="projects" replace />} />
          <Route path="projects" element={<DashboardPage />} />
          <Route path="create/mode" element={<CreateModePage />} />
          <Route path="create/concept" element={<CreateConceptPage />} />
          <Route path="create/analysis" element={<CreateAnalysisPage />} />
          <Route path="create/style" element={<CreateStylePage />} />
          <Route path="create/fonts" element={<CreateFontsPage />} />
          <Route path="create/preview" element={<LayoutPreviewPage />} />
          <Route path="templates" element={<TemplateLibraryPage />} />
          <Route path="templates/:templateId" element={<TemplateLibraryPage />} />
          <Route path="exports" element={<ExportRecordsPage />} />
          <Route path="exports/:exportId/success" element={<ExportSuccessPage />} />
          <Route path="usage" element={<UsageStatisticsPage />} />
          <Route path="*" element={<Navigate to="projects" replace />} />
        </Routes>
      </div>
    </div>
  );
}

function PageHeader({
  eyebrow,
  title,
  action,
}: {
  eyebrow: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-header flex h-36 items-center justify-between border-b border-neutral-200 bg-white px-10">
      <div>
        <p className="eyebrow text-red-700">{eyebrow}</p>
        <h1 className="mt-2 text-4xl font-bold">{title}</h1>
      </div>
      {action}
    </header>
  );
}

function DashboardPage() {
  const { notify, resetDraft } = useAppState();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    listProjects()
      .then(setProjects)
      .catch((error) => notify(error instanceof Error ? error.message : "项目加载失败", "error"));
  }, [notify]);

  const startProject = () => {
    resetDraft();
    navigate("/app/create/mode");
  };

  const stats = [
    { label: "已完成项目", value: "12", icon: FileText },
    { label: "已导出文件", value: "28", icon: Download },
    { label: "本月创作", value: "4", icon: BarChart3 },
    { label: "收藏模板", value: "7", icon: Star },
  ];

  return (
    <>
      <PageHeader
        action={
          <button className="black-button h-14 px-9" onClick={startProject} type="button">
            <Sparkles className="h-4 w-4" />
            新建项目
          </button>
        }
        eyebrow="欢迎回来 / WELCOME BACK"
        title="我的项目"
      />

      <main className="p-10">
        <section className="grid grid-cols-4 border border-neutral-200 bg-white">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div className="border-r border-neutral-200 p-8 last:border-r-0" key={stat.label}>
                <Icon className="h-4 w-4 text-neutral-300" />
                <div className="mt-6 font-serif text-5xl">{stat.value}</div>
                <div className="mt-2 text-sm text-neutral-400">{stat.label}</div>
              </div>
            );
          })}
        </section>

        <section className="mt-10">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="eyebrow text-red-700">RECENT PROJECTS</p>
              <h2 className="mt-2 text-2xl font-bold">最近项目</h2>
            </div>
            <button className="text-sm text-neutral-500" type="button">
              查看全部 →
            </button>
          </div>
          <div className="overflow-x-auto border border-neutral-200 bg-white">
            <table className="min-w-[760px] w-full border-collapse text-left text-sm">
              <thead className="bg-neutral-50 text-neutral-400">
                <tr>
                  <th className="table-cell">项目名称</th>
                  <th className="table-cell">排版模式</th>
                  <th className="table-cell">推荐风格</th>
                  <th className="table-cell">导出格式</th>
                  <th className="table-cell">创建日期</th>
                  <th className="table-cell" />
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr className="border-t border-neutral-200" key={project.id}>
                    <td className="table-cell">
                      <button
                        className="text-left"
                        onClick={() => navigate("/app/create/preview")}
                        type="button"
                      >
                        <strong className="block text-lg text-neutral-900">{project.name}</strong>
                        <span className="text-neutral-400">{project.subtitle}</span>
                      </button>
                    </td>
                    <td className="table-cell">{project.mode}</td>
                    <td className="table-cell text-neutral-500">{project.style}</td>
                    <td className="table-cell">
                      <span className="border border-red-100 bg-red-50 px-2 py-1 text-red-700">
                        {(project.export_format ?? "idml").toUpperCase()}
                      </span>
                    </td>
                    <td className="table-cell text-neutral-400">{project.created_at.slice(0, 10)}</td>
                    <td className="table-cell text-right">
                      <ChevronRight className="inline h-4 w-4 text-neutral-300" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-10 grid grid-cols-2 border border-neutral-200 bg-white">
          <Link className="dashboard-link" to="/app/templates">
            <p className="eyebrow text-red-700">TEMPLATE LIBRARY</p>
            <h3 className="mt-3 text-2xl font-bold">浏览模板库</h3>
            <p className="mt-3 text-neutral-500">从专业模板开始创作，覆盖 Lookbook、作品集、时装周展示等场景。</p>
          </Link>
          <Link className="dashboard-link border-l border-neutral-200" to="/pricing">
            <p className="eyebrow text-red-700">UPGRADE PLAN</p>
            <h3 className="mt-3 text-2xl font-bold">升级专业版</h3>
            <p className="mt-3 text-neutral-500">解锁全部排版模式、无限导出次数与优先 AI 处理权限。</p>
          </Link>
        </section>
      </main>
    </>
  );
}

function WizardShell({
  step,
  label,
  children,
}: {
  step: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <main className="wizard-shell min-h-screen bg-white">
      <header className="wizard-header flex h-20 items-center justify-between border-b border-neutral-200 px-10">
        <Link className="font-serif text-2xl italic" to="/app/projects">
          AiLayout
        </Link>
        <div className="flex items-center gap-4 text-sm text-neutral-400">
          <span className="border border-neutral-200 px-3 py-1">{label}</span>
          <span>{step}</span>
        </div>
      </header>
      {children}
    </main>
  );
}

function CreateModePage() {
  const { setDraft } = useAppState();
  const navigate = useNavigate();

  const selectMode = (mode: LayoutModeId) => {
    setDraft((current) => ({ ...current, mode }));
    navigate("/app/create/concept");
  };

  return (
    <WizardShell label="选择排版模式" step="STEP 01 — MODE SELECTION">
      <section className="mx-auto max-w-6xl px-10 py-20">
        <p className="eyebrow text-red-700">STEP 01 — MODE SELECTION</p>
        <h1 className="mt-4 text-5xl font-bold">选择你的创作路径</h1>
        <p className="mt-4 text-neutral-500">Choose your creation path — three distinct layout philosophies.</p>
        <div className="mt-16 grid grid-cols-3 border border-neutral-200 bg-white">
          {modeOptions.map((mode) => (
            <button
              className="group min-h-[520px] border-r border-neutral-200 p-10 text-left last:border-r-0 hover:bg-neutral-50"
              key={mode.id}
              onClick={() => selectMode(mode.id)}
              type="button"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center border border-neutral-200">
                  {mode.id === "basic" ? <Grid2X2 className="h-5 w-5" /> : <Layers className="h-5 w-5" />}
                </span>
                {mode.paid && <span className="bg-black px-3 py-1 text-xs text-white">VIP · 付费</span>}
              </div>
              <h2 className="mt-12 text-3xl font-bold">{mode.title}</h2>
              <p className="eyebrow mt-4 text-red-700">{mode.label}</p>
              <div className="my-8 h-px w-16 bg-neutral-200" />
              <p className="min-h-[96px] leading-8 text-neutral-500">{mode.description}</p>
              <div className="mt-12 grid grid-cols-3 gap-3">
                <span className="h-12 bg-neutral-100" />
                <span className="h-12 bg-neutral-200" />
                <span className="h-12 bg-stone-100" />
              </div>
              <div className="mt-12 flex items-center gap-2 text-sm text-neutral-500 group-hover:text-neutral-900">
                选择此模式 / SELECT
                <ArrowRight className="h-4 w-4" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </WizardShell>
  );
}

function CreateConceptPage() {
  const { draft, setDraft, notify } = useAppState();
  const navigate = useNavigate();
  const [conceptText, setConceptText] = useState(draft.conceptText ?? sampleConcept);
  const [busy, setBusy] = useState(false);

  const analyze = async () => {
    if (!conceptText.trim()) {
      notify("请先输入设计理念", "error");
      return;
    }

    setBusy(true);
    try {
      const mode = draft.mode ?? "moodboard";
      const project =
        draft.projectId === undefined
          ? await createProject({
              name: "解构主义系列 III",
              subtitle: "Deconstruction Series III",
              mode,
              template_id: draft.templateId,
            })
          : null;
      const projectId = draft.projectId ?? project?.id ?? "project_local";
      const analysis = await analyzeProject(projectId, {
        concept_text: conceptText,
        mode,
        template_id: draft.templateId,
      });
      setDraft((current) => ({
        ...current,
        projectId,
        mode,
        conceptText,
        analysis,
      }));
      navigate("/app/create/analysis");
    } catch (error) {
      setDraft((current) => ({ ...current, conceptText, analysis: fallbackAnalysis }));
      notify(error instanceof Error ? `${error.message}，已使用本地分析结果` : "已使用本地分析结果", "info");
      navigate("/app/create/analysis");
    } finally {
      setBusy(false);
    }
  };

  return (
    <WizardShell label="基础排版" step="STEP 02 — CONCEPT">
      <section className="grid min-h-[calc(100vh-80px)] grid-cols-[1fr_1fr]">
        <div className="border-r border-neutral-200 px-16 py-16">
          <p className="eyebrow text-red-700">输入你的设计理念</p>
          <h1 className="mt-5 font-serif text-5xl leading-tight">
            Concept
            <br />& Inspiration
          </h1>
          <p className="mt-10 leading-8 text-neutral-500">
            用文字描述你的系列主题、灵感来源、风格取向与情感表达。AI 将分析文本并推荐适合的排版风格。
          </p>
          <textarea
            className="mt-10 h-72 w-full resize-none border border-neutral-200 bg-white p-6 leading-8 outline-none focus:border-neutral-900"
            value={conceptText}
            onChange={(event) => setConceptText(event.target.value)}
          />
          <div className="mt-5 flex items-center justify-between">
            <span className="text-sm text-neutral-400">{conceptText.length} 字符</span>
            <button className="black-button h-12 px-10" disabled={busy} onClick={analyze} type="button">
              <Sparkles className="h-4 w-4" />
              {busy ? "分析中..." : "AI 分析 / ANALYZE"}
            </button>
          </div>
        </div>
        <div className="flex items-center justify-center px-16 py-16">
          <div className="text-center text-neutral-300">
            <Sparkles className="mx-auto h-10 w-10" />
            <p className="mt-5">输入设计理念后点击分析</p>
            <p className="text-sm">Enter your concept and click Analyze</p>
          </div>
        </div>
      </section>
    </WizardShell>
  );
}

function CreateAnalysisPage() {
  const { draft } = useAppState();
  const navigate = useNavigate();
  const analysis = draft.analysis ?? fallbackAnalysis;

  return (
    <WizardShell label={draft.mode ?? "moodboard"} step="STEP 02 — AI ANALYSIS">
      <section className="grid min-h-[calc(100vh-80px)] grid-cols-[1fr_1fr]">
        <div className="border-r border-neutral-200 px-16 py-16">
          <p className="eyebrow text-red-700">AI ANALYSIS RESULT</p>
          <h1 className="mt-4 text-4xl font-bold">设计语义分析</h1>
          <p className="mt-8 leading-8 text-neutral-500">{analysis.narrative}</p>
          <div className="mt-8 flex flex-wrap gap-2">
            {analysis.keywords.map((keyword) => (
              <span className="border border-red-100 bg-red-50 px-3 py-1 text-sm text-red-700" key={keyword}>
                {keyword}
              </span>
            ))}
          </div>
        </div>
        <div className="px-16 py-16">
          <p className="eyebrow text-red-700">RECOMMENDED DIRECTION</p>
          <h2 className="mt-4 text-3xl font-bold">{analysis.style_direction}</h2>
          <p className="mt-3 text-neutral-500">{analysis.mood}</p>
          <div className="mt-10 grid gap-5">
            {analysis.layout_suggestions.map((suggestion) => (
              <div className="border border-neutral-200 p-6" key={suggestion.id}>
                <h3 className="text-xl font-bold">{suggestion.name}</h3>
                <p className="mt-3 leading-7 text-neutral-500">{suggestion.description}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {suggestion.tags.map((tag) => (
                    <span className="bg-neutral-100 px-2 py-1 text-xs text-neutral-500" key={tag}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <button className="black-button mt-10 h-12 px-10" onClick={() => navigate("/app/create/style")} type="button">
            进入风格确认
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </WizardShell>
  );
}

function CreateStylePage() {
  const { draft, setDraft } = useAppState();
  const navigate = useNavigate();
  const analysis = draft.analysis ?? fallbackAnalysis;
  const [selected, setSelected] = useState(
    draft.layoutStyleId ?? analysis.layout_suggestions[0]?.id ?? "style_experimental_grid",
  );

  return (
    <WizardShell label="实验性不对称网格" step="STEP 03 — STYLE">
      <section className="grid min-h-[calc(100vh-80px)] grid-cols-[0.72fr_1fr]">
        <div className="border-r border-neutral-200 p-10">
          <p className="eyebrow text-red-700">布局智能匹配</p>
          <h1 className="mt-4 text-3xl font-bold">确认排版风格</h1>
          <div className="mt-8 grid gap-4">
            {analysis.layout_suggestions.map((suggestion, index) => (
              <button
                className={cx(
                  "border p-6 text-left",
                  selected === suggestion.id ? "border-neutral-900 bg-neutral-50" : "border-neutral-200",
                )}
                key={suggestion.id}
                onClick={() => setSelected(suggestion.id)}
                type="button"
              >
                <div className="flex items-start justify-between">
                  <span className="font-serif text-xl">0{index + 1}</span>
                  {selected === suggestion.id && <Check className="h-4 w-4 text-red-700" />}
                </div>
                <h2 className="mt-5 text-xl font-bold">{suggestion.name}</h2>
                <p className="mt-3 text-sm leading-6 text-neutral-500">{suggestion.description}</p>
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col justify-center p-16">
          <LayoutStylePreview />
          <button
            className="black-button mt-10 h-12 self-end px-10"
            onClick={() => {
              setDraft((current) => ({ ...current, layoutStyleId: selected }));
              navigate("/app/create/fonts");
            }}
            type="button"
          >
            确认风格 / CONTINUE TO FONTS
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </WizardShell>
  );
}

function CreateFontsPage() {
  const { draft, setDraft, notify } = useAppState();
  const navigate = useNavigate();
  const [selected, setSelected] = useState(
    draft.fontSchemeId ?? draft.analysis?.font_suggestions[0]?.id ?? "didone_editorial",
  );
  const [busy, setBusy] = useState(false);
  const fonts = draft.analysis?.font_suggestions ?? fallbackAnalysis.font_suggestions;
  const selectedFont = fonts.find((font) => font.id === selected) ?? fonts[0];

  const handleGenerate = async () => {
    setBusy(true);
    try {
      const projectId = draft.projectId ?? "project_local";
      const layout = await generateLayout(projectId, {
        analysis_id: draft.analysis?.analysis_id ?? "analysis_local",
        layout_style_id: draft.layoutStyleId ?? "style_experimental_grid",
        font_scheme_id: selected,
      });
      setDraft((current) => ({
        ...current,
        fontSchemeId: selected,
        layout,
        currentSpread: 1,
      }));
      navigate("/app/create/preview");
    } catch (error) {
      setDraft((current) => ({
        ...current,
        fontSchemeId: selected,
        layout: fallbackLayout,
        currentSpread: 1,
      }));
      notify(error instanceof Error ? `${error.message}，已使用本地版式预览` : "已使用本地版式预览", "info");
      navigate("/app/create/preview");
    } finally {
      setBusy(false);
    }
  };

  return (
    <WizardShell label="实验性不对称网格" step="STEP 03 — FONTS">
      <section className="grid min-h-[calc(100vh-80px)] grid-cols-[0.55fr_1fr]">
        <div className="border-r border-neutral-200">
          <div className="border-b border-neutral-200 p-10">
            <p className="eyebrow text-red-700">字体智能匹配</p>
            <h1 className="mt-4 text-3xl font-bold">Font Pairing</h1>
            <p className="mt-3 text-neutral-500">根据风格推荐 3 套字体组合。</p>
          </div>
          <div>
            {fonts.map((font, index) => (
              <button
                className={cx(
                  "block w-full border-b border-neutral-200 p-8 text-left",
                  selected === font.id && "bg-neutral-50",
                )}
                key={font.id}
                onClick={() => setSelected(font.id)}
                type="button"
              >
                <div className="flex items-start justify-between">
                  <span className="font-serif">0{index + 1}</span>
                  {selected === font.id && <Check className="h-4 w-4 text-red-700" />}
                </div>
                <h2 className="mt-4 text-xl font-bold">{font.name}</h2>
                <p className="mt-1 text-sm text-neutral-400">
                  {font.title_font} + {font.body_font}
                </p>
                <p className="eyebrow mt-3 text-red-700">{font.tone}</p>
              </button>
            ))}
          </div>
        </div>
        <div className="p-16">
          <FontSpecTable font={selectedFont} />
          <div className="mt-10 border border-neutral-200 p-12">
            <p className="eyebrow text-red-700">LAYOUT PREVIEW — LIVE TYPOGRAPHY RENDER</p>
            <h2 className="mt-8 font-serif text-5xl italic">Form Follows Concept</h2>
            <div className="my-8 h-px w-24 bg-red-700" />
            <h3 className="text-2xl font-serif">Collection No. III — 2025</h3>
            <div className="mt-8 h-px bg-neutral-200" />
            <p className="mt-8 max-w-xl leading-8 text-neutral-500">
              Inspired by the spatial tension of Brutalist architecture, this collection deconstructs conventional
              garment construction through asymmetric pattern-making.
            </p>
          </div>
          <button className="black-button mt-10 h-12 float-right px-10" disabled={busy} onClick={handleGenerate} type="button">
            {busy ? "生成中..." : "确认字体，生成排版"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </WizardShell>
  );
}

function FontSpecTable({ font }: { font: FontSuggestion }) {
  const rows = [
    ["标题", font.title_font, font.title_size, "Bold Italic"],
    ["副标题", font.title_font, font.subtitle_size, "Regular"],
    ["正文", font.body_font, font.body_size, "Light"],
  ];

  return (
    <table className="w-full border-collapse border border-neutral-200 text-sm">
      <thead className="bg-neutral-50 text-left text-neutral-400">
        <tr>
          <th className="table-cell">角色 / ROLE</th>
          <th className="table-cell">字体 / FAMILY</th>
          <th className="table-cell">字号 / SIZE</th>
          <th className="table-cell">字重 / WEIGHT</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr className="border-t border-neutral-200" key={row[0]}>
            {row.map((cell) => (
              <td className="table-cell" key={cell}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function LayoutPreviewPage() {
  const { draft, setDraft, notify } = useAppState();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const layout = draft.layout ?? fallbackLayout;
  const activeSpread = draft.currentSpread ?? 1;
  const currentSpread = layout.spreads.find((spread) => spread.index === activeSpread) ?? layout.spreads[0];
  const exportFormat = draft.exportFormat ?? "idml";

  const handleExport = async () => {
    setBusy(true);
    try {
      const record = await createExport(draft.projectId ?? layout.project_id, {
        layout_id: layout.layout_id,
        format: exportFormat,
      });
      setDraft((current) => ({ ...current, exportRecord: record }));
      navigate(`/app/exports/${record.id}/success`);
    } catch (error) {
      const record: ExportRecord = {
        id: `export_local_${Date.now()}`,
        project_id: draft.projectId ?? layout.project_id,
        project_name: "解构主义系列 III",
        format: exportFormat,
        status: "ready",
        file_url: "#",
        file_size: "4.2 MB",
        spread_count: layout.spreads.length,
        created_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
      };
      setDraft((current) => ({ ...current, exportRecord: record }));
      notify(error instanceof Error ? `${error.message}，已生成本地模拟导出` : "已生成本地模拟导出", "info");
      navigate(`/app/exports/${record.id}/success`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <WizardShell label="实验性不对称网格" step="STEP 04 — PREVIEW & EXPORT">
      <section className="grid min-h-[calc(100vh-80px)] grid-cols-[1fr_360px]">
        <div className="bg-neutral-100 p-12">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {layout.spreads.map((spread) => (
                <button
                  className={cx(
                    "border px-5 py-3 text-sm",
                    activeSpread === spread.index
                      ? "border-neutral-900 bg-white text-neutral-900"
                      : "border-neutral-200 bg-white text-neutral-400",
                  )}
                  key={spread.index}
                  onClick={() => setDraft((current) => ({ ...current, currentSpread: spread.index }))}
                  type="button"
                >
                  SPREAD 0{spread.index}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="icon-button" type="button">
                <Search className="h-4 w-4" />
              </button>
              <button className="icon-button" type="button">
                100%
              </button>
            </div>
          </div>
          <MagazineSpread spread={currentSpread} />
        </div>
        <aside className="border-l border-neutral-200 bg-white p-8">
          <p className="eyebrow text-red-700">导出格式 / EXPORT FORMAT</p>
          <div className="mt-5 grid gap-3">
            {exportFormats.map((format) => (
              <button
                className={cx(
                  "border p-4 text-left",
                  exportFormat === format.id ? "border-neutral-900" : "border-neutral-200",
                )}
                key={format.id}
                onClick={() => setDraft((current) => ({ ...current, exportFormat: format.id }))}
                type="button"
              >
                <strong>{format.title}</strong>
                <span className="mt-1 block text-xs text-neutral-400">{format.description}</span>
              </button>
            ))}
          </div>

          <div className="my-8 h-px bg-neutral-200" />
          <p className="eyebrow text-red-700">项目信息 / PROJECT INFO</p>
          <dl className="mt-5 grid gap-3 text-sm">
            {Object.entries(layout.project_info).map(([key, value]) => (
              <div className="flex justify-between gap-5" key={key}>
                <dt className="text-neutral-400">{key}</dt>
                <dd className="text-right font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 text-sm leading-7 text-neutral-500">
            本系列灵感源于上世纪70年代解构主义建筑，通过错位网格与不对称剪裁，探索身体与空间的张力关系。
          </p>
          <button className="black-button mt-8 h-12 w-full" disabled={busy} onClick={handleExport} type="button">
            <Download className="h-4 w-4" />
            {busy ? "导出中..." : `导出 ${exportFormat.toUpperCase()} / EXPORT`}
          </button>
          <button className="mt-3 h-11 w-full border border-neutral-200 text-sm" onClick={() => navigate("/app/create/mode")} type="button">
            重新创作 / START OVER
          </button>
        </aside>
      </section>
    </WizardShell>
  );
}

function MagazineSpread({ spread }: { spread: { index: number; title: string; notes: string; preview_url?: string } }) {
  return (
    <div className="magazine-spread mx-auto max-w-4xl border border-neutral-200 bg-white p-10 shadow-page">
      <div className="mb-5 flex items-end justify-between gap-6 border-b border-neutral-200 pb-4">
        <div>
          <p className="eyebrow text-red-700">WORKFLOW STAGE {String(spread.index).padStart(2, "0")}</p>
          <h2 className="mt-2 font-serif text-2xl">{spread.title}</h2>
        </div>
        <p className="max-w-md text-right text-xs leading-6 text-neutral-500">{spread.notes}</p>
      </div>
      {spread.preview_url ? (
        <img alt={spread.title} className="h-[520px] w-full object-contain" src={resolveApiAssetUrl(spread.preview_url)} />
      ) : (
        <div className="magazine-spread-grid grid h-[520px] grid-cols-[1.25fr_0.75fr] gap-4">
          <div className="magazine-spread-hero bg-neutral-900" />
          <div className="magazine-spread-side grid gap-4">
            <div className="magazine-spread-title-grid grid grid-cols-2 gap-4">
              <div className="bg-neutral-800" />
              <div className="border border-neutral-200 p-5">
                <p className="font-serif text-2xl">{spread.title}</p>
                <div className="my-4 h-px w-10 bg-red-700" />
                <p className="text-xs leading-6 text-neutral-500">{spread.notes}</p>
              </div>
            </div>
            <div className="magazine-spread-swatches grid grid-cols-4 gap-2">
              <span className="bg-stone-200" />
              <span className="bg-neutral-300" />
              <span className="bg-neutral-700" />
              <span className="bg-black" />
            </div>
            <div className="magazine-spread-frames grid grid-cols-3 gap-3">
              <span className="border border-neutral-200" />
              <span className="border border-neutral-200" />
              <span className="border border-neutral-200" />
            </div>
          </div>
        </div>
      )}
      <div className="mt-4 text-right font-serif text-3xl italic text-neutral-300">0{spread.index}</div>
    </div>
  );
}

function ExportSuccessPage() {
  const { draft, notify, resetDraft } = useAppState();
  const navigate = useNavigate();
  const { exportId } = useParams();
  const [record, setRecord] = useState<ExportRecord | null>(draft.exportRecord ?? null);

  useEffect(() => {
    if (record || !exportId) return;
    getExport(exportId)
      .then(setRecord)
      .catch(() => setRecord(draft.exportRecord ?? null));
  }, [draft.exportRecord, exportId, record]);

  const finalRecord = record ?? draft.exportRecord;

  const download = () => {
    if (!finalRecord) return;
    if (finalRecord.file_url === "#") {
      notify("这是本地模拟导出文件", "info");
      return;
    }
    window.open(resolveApiAssetUrl(finalRecord.file_url), "_blank");
  };

  return (
    <WizardShell label="导出完成" step="EXPORT COMPLETE">
      <section className="flex min-h-[calc(100vh-80px)] items-center justify-center px-10">
        <div className="w-[640px] text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center border border-neutral-900">
            <Check className="h-8 w-8" />
          </div>
          <p className="eyebrow mt-10 text-red-700">EXPORT SUCCESSFUL</p>
          <h1 className="mt-3 text-5xl font-bold">导出成功</h1>
          <p className="mx-auto mt-6 max-w-md leading-8 text-neutral-500">
            你的排版文件已经生成完毕。你可以直接下载文件，或通过分享链接让他人预览你的设计作品。
          </p>
          <div className="mt-10 border border-neutral-200 p-6 text-left">
            <div className="border-l-4 border-red-700 pl-4">
              <strong>{(finalRecord?.format ?? "idml").toUpperCase()} 文件</strong>
              <p className="text-sm text-neutral-400">Adobe InDesign 格式 · 可二次编辑</p>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-5 text-sm">
              <InfoItem label="页面数量" value={`${finalRecord?.spread_count ?? 3} Spreads`} />
              <InfoItem label="文件大小" value={finalRecord?.file_size ?? "4.2 MB"} />
              <InfoItem label="主项目" value={finalRecord?.project_name ?? "解构主义系列 III"} />
              <InfoItem label="有效期" value="30 天" />
            </div>
          </div>
          <button className="black-button mt-8 h-14 w-full" onClick={download} type="button">
            <Download className="h-4 w-4" />
            下载 {(finalRecord?.format ?? "idml").toUpperCase()} 文件
          </button>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              className="h-12 border border-neutral-200 text-sm"
              onClick={() => {
                resetDraft();
                navigate("/app/create/mode");
              }}
              type="button"
            >
              重新创作
            </button>
            <button className="h-12 border border-neutral-200 text-sm" onClick={() => navigate("/app/projects")} type="button">
              我的项目
            </button>
          </div>
        </div>
      </section>
    </WizardShell>
  );
}

function TemplateLibraryPage() {
  const { setDraft, notify } = useAppState();
  const navigate = useNavigate();
  const { templateId } = useParams();
  const [category, setCategory] = useState("全部");
  const [templates, setTemplates] = useState<Template[]>([]);
  const [activeTemplate, setActiveTemplate] = useState<Template | null>(null);
  const categories = ["全部", "作品集", "LOOKBOOK", "时装周", "毕业设计", "品牌手册"];

  useEffect(() => {
    listTemplates(category)
      .then(setTemplates)
      .catch((error) => notify(error instanceof Error ? error.message : "模板加载失败", "error"));
  }, [category, notify]);

  useEffect(() => {
    if (!templateId) {
      setActiveTemplate(null);
      return;
    }

    getTemplate(templateId)
      .then(setActiveTemplate)
      .catch((error) => notify(error instanceof Error ? error.message : "模板详情加载失败", "error"));
  }, [notify, templateId]);

  const useTemplate = (template: Template) => {
    setDraft((current) => ({
      ...current,
      templateId: template.id,
      mode: template.mode,
    }));
    navigate("/app/create/concept");
  };

  return (
    <div className="relative min-h-screen">
      <PageHeader eyebrow="TEMPLATE LIBRARY — 专业排版模板" title="从模板开始创作" />
      <main className="p-10">
        <p className="mb-8 max-w-2xl text-neutral-500">
          精选专业排版模板，覆盖作品集、Lookbook、时装周展示等场景。选择模板后可自定义概念与字体。
        </p>
        <div className="mb-10 flex overflow-x-auto pb-1">
          {categories.map((item) => (
            <button
              className={cx(
                "border border-r-0 border-neutral-200 px-8 py-4 text-sm last:border-r",
                category === item ? "bg-neutral-900 text-white" : "bg-white text-neutral-500",
              )}
              key={item}
              onClick={() => setCategory(item)}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-8">
          {templates.map((template) => (
            <button
              className="template-card text-left"
              key={template.id}
              onClick={() => navigate(`/app/templates/${template.id}`)}
              type="button"
            >
              <div className={cx("h-56 border-b border-neutral-200", template.preview_tone)} />
              <div className="p-6">
                <div className="flex items-center justify-between text-xs text-neutral-400">
                  <span>精选</span>
                  <span>{template.page_count} 页版面</span>
                </div>
                <h2 className="mt-5 text-xl font-bold">{template.name}</h2>
                <p className="mt-1 text-sm text-neutral-400">{template.subtitle}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {template.tags.map((tag) => (
                    <span className="bg-red-50 px-2 py-1 text-xs text-red-700" key={tag}>
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-neutral-200 pt-4 text-sm text-neutral-400">
                  <span>{template.usage_count} 次使用</span>
                  <span>使用模板 →</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </main>
      {activeTemplate && (
        <TemplateDetailDrawer
          onClose={() => navigate("/app/templates")}
          onUse={() => useTemplate(activeTemplate)}
          template={activeTemplate}
        />
      )}
    </div>
  );
}

function TemplateDetailDrawer({
  template,
  onClose,
  onUse,
}: {
  template: Template;
  onClose: () => void;
  onUse: () => void;
}) {
  return (
    <div className="fixed inset-0 z-30 bg-black/60">
      <aside className="template-detail-panel absolute bottom-0 right-0 top-0 w-[420px] bg-white shadow-page">
        <div className="flex h-20 items-center justify-between border-b border-neutral-200 px-8">
          <p className="font-serif text-xl italic">AiLayout</p>
          <button className="icon-button" onClick={onClose} type="button">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-8">
          <p className="eyebrow text-red-700">模板正文信息</p>
          <h2 className="mt-4 text-2xl font-bold">{template.name}</h2>
          <p className="mt-2 text-sm text-neutral-400">{template.subtitle}</p>
          <div className={cx("mt-8 h-48 border border-neutral-200", template.preview_tone)} />
          <p className="mt-8 leading-8 text-neutral-500">{template.description}</p>
          <dl className="mt-8 grid gap-3 text-sm">
            <InfoRow label="分类" value={template.category} />
            <InfoRow label="页数" value={`${template.page_count} 页`} />
            <InfoRow label="使用次数" value={`${template.usage_count} 次`} />
            <InfoRow label="推荐模式" value={template.mode} />
          </dl>
          <button className="black-button mt-10 h-12 w-full" onClick={onUse} type="button">
            使用该模板开始创作
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </aside>
    </div>
  );
}

function ExportRecordsPage() {
  const { notify } = useAppState();
  const navigate = useNavigate();
  const [records, setRecords] = useState<ExportRecord[]>([]);

  useEffect(() => {
    listExports()
      .then(setRecords)
      .catch((error) => notify(error instanceof Error ? error.message : "导出记录加载失败", "error"));
  }, [notify]);

  return (
    <>
      <PageHeader
        action={<button className="h-12 border border-neutral-200 px-6 text-sm">批量下载成功记录</button>}
        eyebrow="EXPORT RECORDS"
        title="导出记录"
      />
      <main className="p-10">
        <div className="grid grid-cols-4 border border-neutral-200 bg-white">
          <Metric value="8" label="总导出" />
          <Metric value="7" label="有效文件" />
          <Metric value="1" label="过期文件" />
          <Metric value="105.1" label="总文件 MB" />
        </div>
        <div className="mt-10 overflow-x-auto border border-neutral-200 bg-white">
          <table className="min-w-[760px] w-full border-collapse text-left text-sm">
            <thead className="bg-neutral-50 text-neutral-400">
              <tr>
                <th className="table-cell">项目名称</th>
                <th className="table-cell">格式</th>
                <th className="table-cell">文件大小</th>
                <th className="table-cell">创建时间</th>
                <th className="table-cell">状态</th>
                <th className="table-cell">操作</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <tr className="border-t border-neutral-200" key={record.id}>
                  <td className="table-cell">
                    <button onClick={() => navigate("/app/create/preview")} type="button">
                      {record.project_name}
                    </button>
                  </td>
                  <td className="table-cell">{record.format.toUpperCase()}</td>
                  <td className="table-cell">{record.file_size}</td>
                  <td className="table-cell text-neutral-400">{record.created_at.slice(0, 10)}</td>
                  <td className="table-cell">
                    <span className={record.status === "ready" ? "text-emerald-700" : "text-neutral-400"}>
                      {record.status === "ready" ? "有效" : "已过期"}
                    </span>
                  </td>
                  <td className="table-cell">
                    <button
                      className="text-red-700"
                      onClick={() =>
                        record.status === "ready"
                          ? window.open(resolveApiAssetUrl(record.file_url), "_blank")
                          : notify("文件已过期，需要重新生成", "info")
                      }
                      type="button"
                    >
                      下载
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}

function UsageStatisticsPage() {
  const { notify } = useAppState();
  const navigate = useNavigate();
  const [summary, setSummary] = useState<UsageSummary | null>(null);

  useEffect(() => {
    getUsageSummary()
      .then(setSummary)
      .catch((error) => notify(error instanceof Error ? error.message : "用量统计加载失败", "error"));
  }, [notify]);

  const data = summary ?? {
    month_projects: 4,
    month_exports: 9,
    ai_calls: 11,
    avg_duration_seconds: 2.4,
    quota_used: 4,
    quota_limit: 10,
    monthly_trend: [],
    format_breakdown: [],
    style_preference: [
      { style: "实验性不对称", count: 5 },
      { style: "极简高留白", count: 3 },
      { style: "流动有机风格", count: 2 },
    ],
    mode_distribution: [
      { mode: "Moodboard", percent: 45 },
      { mode: "Experimental", percent: 33 },
      { mode: "Basic", percent: 22 },
    ],
  };

  return (
    <>
      <PageHeader eyebrow="USAGE STATISTICS" title="用量统计" />
      <main className="p-10">
        <div className="grid grid-cols-4 border border-neutral-200 bg-white">
          <Metric value={String(data.month_projects)} label="本月项目" />
          <Metric value={String(data.month_exports)} label="本月导出" />
          <Metric value={String(data.ai_calls)} label="AI 分析次数" />
          <Metric value={`${data.avg_duration_seconds}`} label="平均处理时长 / 秒" />
        </div>
        <div className="mt-10 border border-neutral-200 bg-white p-8">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow text-red-700">本月配额使用情况</p>
              <h2 className="mt-2 text-2xl font-bold">专业版 · 每月 {data.quota_limit} 个项目</h2>
            </div>
            <div className="font-serif text-4xl">
              {data.quota_used}
              <span className="text-lg text-neutral-400">/{data.quota_limit}</span>
            </div>
          </div>
          <div className="mt-8 h-3 bg-neutral-100">
            <div className="h-full bg-neutral-900" style={{ width: `${(data.quota_used / data.quota_limit) * 100}%` }} />
          </div>
          <button className="mt-5 text-sm text-red-700" onClick={() => navigate("/pricing")} type="button">
            升级获取更多配额
          </button>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-8">
          <StatsPanel title="最常使用的排版风格">
            {data.style_preference.map((item) => (
              <ProgressRow key={item.style} label={item.style} value={item.count} max={5} suffix="次" />
            ))}
          </StatsPanel>
          <StatsPanel title="排版模式使用占比">
            {data.mode_distribution.map((item) => (
              <ProgressRow key={item.mode} label={item.mode} value={item.percent} max={100} suffix="%" />
            ))}
          </StatsPanel>
        </div>
      </main>
    </>
  );
}

function PricingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const cycle = searchParams.get("cycle") === "yearly" ? "yearly" : "monthly";
  const proPrice = cycle === "yearly" ? 98 : 128;
  const studioPrice = cycle === "yearly" ? 298 : 398;

  const switchCycle = (nextCycle: "monthly" | "yearly") => {
    const next = new URLSearchParams(searchParams);
    next.set("cycle", nextCycle);
    setSearchParams(next);
  };

  return (
    <main className="min-h-screen bg-page">
      <SimpleTopbar right="定价方案 / PRICING" />
      <section className="mx-auto max-w-6xl px-10 py-20 text-center">
        <p className="eyebrow text-red-700">PRICING PLANS</p>
        <h1 className="mt-4 text-5xl font-bold">选择适合你的方案</h1>
        <p className="mt-4 text-neutral-500">从免费开始体验，随时升级解锁专业导出与全套排版功能。</p>
        <div className="mt-8 inline-flex border border-neutral-200 bg-white text-sm">
          <button className={cx("px-8 py-3", cycle === "monthly" && "bg-neutral-900 text-white")} onClick={() => switchCycle("monthly")} type="button">
            按月计费
          </button>
          <button className={cx("px-8 py-3", cycle === "yearly" && "bg-neutral-900 text-white")} onClick={() => switchCycle("yearly")} type="button">
            按年计费 · 省 24%
          </button>
        </div>
        <div className="mt-12 grid grid-cols-3 items-stretch">
          <PlanCard title="免费版" price={0} description="适合初次体验 AI 排版工具的用户" features={["基础排版模式", "每月 3 个项目", "标准字体组合", "导出 PNG 预览图"]} />
          <PlanCard
            dark
            title="专业版"
            price={proPrice}
            description="适合服装设计师与自由创作者"
            features={["全部排版模式", "无限项目数量", "全套字体组合", "导出 IDML / PSD / PPTX", "优先 AI 处理", "模板库完整访问"]}
          />
          <PlanCard
            title="工作室版"
            price={studioPrice}
            description="适合设计团队与教育机构"
            features={["全部排版模式", "团队协作", "品牌字体上传", "云端项目保存", "模板库与自建模板", "商业授权与目标导出"]}
          />
        </div>
        <div className="mt-24 text-left">
          <h2 className="text-center text-3xl font-bold">常见问题</h2>
          {["可以随时取消订阅吗？", "免费版有哪些限制？", "年付方案可以中途退款吗？", "工作室版是否支持学生教育优惠？"].map((question) => (
            <details className="mx-auto max-w-3xl border-b border-neutral-200 bg-white p-6" key={question}>
              <summary className="cursor-pointer font-medium">{question}</summary>
              <p className="mt-4 text-sm leading-7 text-neutral-500">当前 Demo 使用模拟计费逻辑，真实支付接入后可按业务规则配置。</p>
            </details>
          ))}
        </div>
        <div className="mt-20 flex items-center justify-between border-t border-neutral-200 pt-10 text-left">
          <div>
            <h3 className="text-2xl font-bold">还有疑问？</h3>
            <p className="mt-2 text-neutral-500">我们的团队随时为你解答关于定价与功能的问题。</p>
          </div>
          <button className="black-button h-12 px-10" onClick={() => navigate("/app/projects")} type="button">
            返回工作台
          </button>
        </div>
      </section>
    </main>
  );
}

function PlanCard({
  title,
  price,
  description,
  features,
  dark = false,
}: {
  title: string;
  price: number;
  description: string;
  features: string[];
  dark?: boolean;
}) {
  return (
    <div className={cx("border border-neutral-200 p-10 text-left", dark ? "bg-neutral-950 text-white" : "bg-white")}>
      {dark && <p className="mb-5 bg-red-700 px-3 py-2 text-center text-sm">最受欢迎</p>}
      <p className={cx("eyebrow", dark ? "text-red-400" : "text-neutral-400")}>{title === "专业版" ? "PRO" : title === "工作室版" ? "STUDIO" : "FREE"}</p>
      <h2 className="mt-3 text-3xl font-bold">{title}</h2>
      <p className={cx("mt-2 text-sm", dark ? "text-neutral-300" : "text-neutral-500")}>{description}</p>
      <div className="mt-8 font-serif text-6xl">
        ¥{price}
        <span className="text-lg">/月</span>
      </div>
      <div className={cx("my-8 h-px", dark ? "bg-neutral-700" : "bg-neutral-200")} />
      <ul className="grid gap-4 text-sm">
        {features.map((feature) => (
          <li className="flex items-center gap-3" key={feature}>
            <Check className={cx("h-4 w-4", dark ? "text-red-500" : "text-neutral-900")} />
            {feature}
          </li>
        ))}
      </ul>
      <button className={cx("mt-10 h-12 w-full", dark ? "bg-red-700 text-white" : "border border-neutral-200")} type="button">
        {dark ? "升级专业版" : title === "免费版" ? "当前方案" : "联系我们"}
      </button>
    </div>
  );
}

function ConceptMockup() {
  return (
    <div>
      <div className="mb-5 flex justify-between text-xs text-neutral-400">
        <span>CONCEPT INPUT</span>
        <span>AI READY</span>
      </div>
      <div className="h-64 border border-neutral-200 p-5 text-sm leading-8 text-neutral-500">{sampleConcept}</div>
      <button className="black-button mt-6 h-11 px-8" type="button">
        AI 分析 / ANALYZE
      </button>
    </div>
  );
}

function StyleMockup() {
  return (
    <div className="grid grid-cols-2 gap-5">
      <div className="h-72 border border-neutral-200 p-5">
        <p className="eyebrow text-red-700">KEYWORDS</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {fallbackAnalysis.keywords.map((item) => (
            <span className="bg-red-50 px-2 py-1 text-xs text-red-700" key={item}>
              {item}
            </span>
          ))}
        </div>
      </div>
      <div className="h-72 border border-neutral-200 p-5">
        <p className="eyebrow text-red-700">STYLE</p>
        <h3 className="mt-5 text-2xl font-bold">{fallbackAnalysis.style_direction}</h3>
      </div>
    </div>
  );
}

function ExportMockup() {
  return (
    <div>
      <MagazineSpread spread={fallbackLayout.spreads[0]} />
      <div className="mt-6 flex gap-3">
        {exportFormats.map((format) => (
          <span className="border border-neutral-200 px-4 py-2 text-sm" key={format.id}>
            {format.title}
          </span>
        ))}
      </div>
    </div>
  );
}

function LayoutStylePreview() {
  return (
    <div className="grid h-[560px] grid-cols-[0.7fr_1fr] gap-5 border border-neutral-200 p-10">
      <div className="bg-neutral-900" />
      <div className="grid gap-5">
        <div className="border border-neutral-200 p-6">
          <p className="eyebrow text-red-700">MOODBOARD</p>
          <h3 className="mt-8 font-serif text-4xl italic">Spatial Tension</h3>
          <p className="mt-6 text-sm leading-7 text-neutral-500">错位网格、强留白、结构化叙事。</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <span className="bg-stone-200" />
          <span className="bg-neutral-300" />
          <span className="bg-neutral-800" />
        </div>
      </div>
    </div>
  );
}

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <div className="border-r border-neutral-200 p-8 last:border-r-0">
      <div className="font-serif text-5xl">{value}</div>
      <div className="mt-2 text-sm text-neutral-400">{label}</div>
    </div>
  );
}

function StatsPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border border-neutral-200 bg-white p-8">
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="mt-8 grid gap-5">{children}</div>
    </section>
  );
}

function ProgressRow({ label, value, max, suffix }: { label: string; value: number; max: number; suffix: string }) {
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span>
          {value}
          {suffix}
        </span>
      </div>
      <div className="mt-2 h-2 bg-neutral-100">
        <div className="h-full bg-red-700" style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
      </div>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-neutral-400">{label}</div>
      <div className="mt-1 font-medium">{value}</div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-neutral-100 pb-3">
      <dt className="text-neutral-400">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export default App;
