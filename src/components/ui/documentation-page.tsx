import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Database,
  GitBranch,
  Globe,
  KeyRound,
  Layers,
  Terminal,
} from "lucide-react";
import LiquidMetal from "@/components/ui/liquid-metal";
import { SilkAurora } from "@/components/ui/silk-aurora";

interface DocumentationPageProps {
  onBackHome: () => void;
  onDashboard: () => void;
}

interface DocSection {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SECTIONS: DocSection[] = [
  { id: "quickstart", label: "Quickstart", icon: Terminal },
  { id: "cli", label: "CLI Reference", icon: GitBranch },
  { id: "internals", label: "Object Database", icon: Database },
  { id: "pages", label: "mygit Pages & Env", icon: Globe },
  { id: "collab", label: "Collaboration & API", icon: Layers },
];

const CLI_COMMANDS = [
  { cmd: "mygit init", desc: "Initialize a new .mygit repository with byte-compatible object storage." },
  { cmd: "mygit add <path>", desc: "Stage working tree files into the binary index (.mygit/index)." },
  { cmd: 'mygit commit -m "msg"', desc: "Write a tree snapshot and create a SHA-1 commit object." },
  { cmd: "mygit status", desc: "Inspect staged, modified, and untracked files against HEAD." },
  { cmd: "mygit log", desc: "Walk the commit DAG from the active branch ref." },
  { cmd: "mygit branch [name]", desc: "List or create lightweight branch references under refs/heads/." },
  { cmd: "mygit checkout <ref>", desc: "Switch HEAD and update the working directory to match a branch or commit." },
  { cmd: "mygit push origin main", desc: "Pack and upload objects and update remote refs over HTTPS." },
  { cmd: "mygit pull origin main", desc: "Fetch remote objects and fast-forward or merge into the local branch." },
  { cmd: "mygit clone <url>", desc: "Clone a remote mygit repository into a new local directory." },
];

function CodeSnippet({ code, label }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="rounded-xl border border-white/15 bg-black/75 overflow-hidden">
      {label && (
        <div className="flex items-center justify-between px-4 py-2 border-b border-white/10 text-[11px] font-mono uppercase tracking-wider text-neutral-400">
          <span>{label}</span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 text-neutral-300 hover:text-white transition-colors cursor-pointer"
          >
            {copied ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      )}
      <pre className="p-4 text-xs sm:text-sm font-mono text-neutral-100 overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function DocumentationPage({ onBackHome, onDashboard }: DocumentationPageProps) {
  const [activeSection, setActiveSection] = useState("quickstart");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const el = document.getElementById(`doc-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="relative min-h-screen w-full text-white">
      {/* Full-viewport SilkAurora background */}
      <div className="fixed inset-0 z-0">
        <SilkAurora className="h-full w-full" />
      </div>

      <div className="relative z-10 min-h-screen w-full">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 border-b border-white/15 bg-black/55 backdrop-blur-xl">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 text-xs sm:text-sm font-medium text-neutral-200 transition-colors cursor-pointer"
              >
                <ArrowLeft className="size-4" />
                <span>Back</span>
              </button>
              <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-neutral-400">
                <BookOpen className="size-3.5 text-neutral-300" />
                <span>mygit / docs</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onDashboard}
                className="px-3.5 py-1.5 rounded-lg bg-white text-black hover:bg-neutral-200 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                Open Dashboard
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
          {/* Hero with Mercury MaskText Title */}
          <section className="rounded-3xl border border-white/20 bg-black/65 backdrop-blur-2xl p-6 sm:p-10 shadow-2xl mb-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/20 bg-white/5 text-[11px] font-mono uppercase tracking-widest text-neutral-300 mb-5">
              <span>Mercury Edition</span>
              <span className="text-neutral-500">•</span>
              <span>v0.1.0 Reference</span>
            </div>

            <h1 className="leading-[0.95] tracking-tighter">
              <LiquidMetal
                variant="mercury"
                maskText
                speed={1.2}
                className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tighter"
              >
                mygit Documentation
              </LiquidMetal>
            </h1>

            <p className="mt-5 max-w-2xl text-sm sm:text-base text-neutral-300 leading-relaxed">
              Complete guide to the <code className="text-white font-mono">mygit</code> distributed version control CLI,
              SHA-1 content-addressed object database, Spring Boot sync API, and integrated web platform.
            </p>

            {/* Quick Section Pills */}
            <div className="mt-7 flex flex-wrap gap-2">
              {SECTIONS.map((sec) => {
                const Icon = sec.icon;
                const isActive = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      isActive
                        ? "bg-white text-black border-white shadow-sm"
                        : "bg-white/5 text-neutral-300 border-white/15 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="size-3.5" />
                    <span>{sec.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Documentation Content Grid */}
          <div className="grid gap-6">
            {/* 1. Quickstart */}
            <section
              id="doc-quickstart"
              className="scroll-mt-24 rounded-2xl border border-white/15 bg-black/65 backdrop-blur-xl p-6 sm:p-8"
            >
              <div className="flex items-center gap-2.5 mb-4">
                <Terminal className="size-5 text-neutral-200" />
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                  <LiquidMetal variant="mercury" maskText speed={0.8}>
                    1. Quickstart &amp; Installation
                  </LiquidMetal>
                </h2>
              </div>
              <p className="text-sm text-neutral-300 leading-relaxed mb-5">
                Install the <code className="text-white font-mono">mygit</code> CLI globally on Linux, macOS, or Windows,
                authenticate with your account credentials, and push your first repository in under a minute.
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                <CodeSnippet
                  label="Linux / macOS (curl)"
                  code={`curl -fsSL https://the-only-git-platform-you-need.netlify.app/install.sh | bash\nmygit --version`}
                />
                <CodeSnippet
                  label="Windows (PowerShell)"
                  code={`irm https://the-only-git-platform-you-need.netlify.app/install.ps1 | iex\nmygit --version`}
                />
              </div>
              <div className="mt-4">
                <CodeSnippet
                  label="First Repository Workflow"
                  code={`mkdir hello-mygit && cd hello-mygit\nmygit init\necho "# Hello mygit" > README.md\nmygit add README.md\nmygit commit -m "Initial commit"\nmygit push origin main`}
                />
              </div>
            </section>

            {/* 2. CLI Reference */}
            <section
              id="doc-cli"
              className="scroll-mt-24 rounded-2xl border border-white/15 bg-black/65 backdrop-blur-xl p-6 sm:p-8"
            >
              <div className="flex items-center gap-2.5 mb-4">
                <GitBranch className="size-5 text-neutral-200" />
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                  <LiquidMetal variant="mercury" maskText speed={0.8}>
                    2. CLI Command Reference
                  </LiquidMetal>
                </h2>
              </div>
              <p className="text-sm text-neutral-300 leading-relaxed mb-5">
                Every command mirrors standard Git semantics while keeping the Python engine transparent and inspectable.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {CLI_COMMANDS.map((item) => (
                  <div
                    key={item.cmd}
                    className="rounded-xl border border-white/10 bg-white/[0.04] p-4 hover:border-white/25 transition-colors"
                  >
                    <code className="text-xs sm:text-sm font-mono font-semibold text-white block mb-1.5">
                      $ {item.cmd}
                    </code>
                    <p className="text-xs text-neutral-400 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* 3. Object Database */}
            <section
              id="doc-internals"
              className="scroll-mt-24 rounded-2xl border border-white/15 bg-black/65 backdrop-blur-xl p-6 sm:p-8"
            >
              <div className="flex items-center gap-2.5 mb-4">
                <Database className="size-5 text-neutral-200" />
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                  <LiquidMetal variant="mercury" maskText speed={0.8}>
                    3. Object Database &amp; Storage Format
                  </LiquidMetal>
                </h2>
              </div>
              <p className="text-sm text-neutral-300 leading-relaxed mb-5">
                All repository history lives inside <code className="text-white font-mono">.mygit/objects/</code> as
                zlib-compressed objects keyed by their 40-character SHA-1 digest.
              </p>
              <div className="grid gap-4 md:grid-cols-3 mb-4">
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                  <h3 className="text-sm font-semibold text-white mb-1">Blob</h3>
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    Stores raw file contents prefixed with{" "}
                    <code className="text-neutral-200 font-mono">blob &lt;size&gt;\0</code>.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                  <h3 className="text-sm font-semibold text-white mb-1">Tree</h3>
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    Maps file modes, names, and 20-byte binary SHA-1 pointers to blobs and subtrees.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                  <h3 className="text-sm font-semibold text-white mb-1">Commit</h3>
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    References a root tree hash, parent commit hashes, author metadata, and commit message.
                  </p>
                </div>
              </div>
              <CodeSnippet
                label=".mygit Directory Layout"
                code={`.mygit/\n├── HEAD                # ref: refs/heads/main\n├── index               # staged file entries & SHA-1 hashes\n├── objects/\n│   └── ab/cdef1234...  # zlib-compressed blob / tree / commit\n└── refs/\n    ├── heads/main      # tip commit SHA-1\n    └── remotes/origin/ # remote tracking refs`}
              />
            </section>

            {/* 4. mygit Pages & Environment Variables */}
            <section
              id="doc-pages"
              className="scroll-mt-24 rounded-2xl border border-white/15 bg-black/65 backdrop-blur-xl p-6 sm:p-8"
            >
              <div className="flex items-center gap-2.5 mb-4">
                <Globe className="size-5 text-neutral-200" />
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                  <LiquidMetal variant="mercury" maskText speed={0.8}>
                    4. mygit Pages &amp; Environment Variables
                  </LiquidMetal>
                </h2>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white mb-2">
                    <Globe className="size-4 text-neutral-300" />
                    <span>Static Site Hosting</span>
                  </div>
                  <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                    Publish any repository branch directly from the repository{" "}
                    <strong className="text-white">Pages</strong> tab. Your{" "}
                    <code className="text-white font-mono">index.html</code>, CSS, and JS assets are served over an
                    isolated URL with instant redeploys on every push.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white mb-2">
                    <KeyRound className="size-4 text-neutral-300" />
                    <span>Encrypted Secrets &amp; .env</span>
                  </div>
                  <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                    Manage key-value secrets in the repository <strong className="text-white">Env</strong> tab or
                    bulk-import from a <code className="text-white font-mono">.env</code> file. Secrets are stored
                    encrypted on the backend and revealed only to repository owners.
                  </p>
                </div>
              </div>
            </section>

            {/* 5. Collaboration & API */}
            <section
              id="doc-collab"
              className="scroll-mt-24 rounded-2xl border border-white/15 bg-black/65 backdrop-blur-xl p-6 sm:p-8"
            >
              <div className="flex items-center gap-2.5 mb-4">
                <Layers className="size-5 text-neutral-200" />
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                  <LiquidMetal variant="mercury" maskText speed={0.8}>
                    5. Collaboration, Share Links &amp; Safety Guards
                  </LiquidMetal>
                </h2>
              </div>
              <ul className="space-y-2.5 text-sm text-neutral-300 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 size-1.5 rounded-full bg-neutral-300 shrink-0" />
                  <span>
                    <strong className="text-white">Shareable Repo URLs:</strong> Open any public repository directly via{" "}
                    <code className="text-white font-mono">/#repo/&lt;owner&gt;/&lt;repoName&gt;</code> to inspect the
                    file tree, commit history, and README.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 size-1.5 rounded-full bg-neutral-300 shrink-0" />
                  <span>
                    <strong className="text-white">Issues &amp; Pull Requests:</strong> Track bugs, review diffs, and
                    merge branches directly from the repository workspace.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 size-1.5 rounded-full bg-neutral-300 shrink-0" />
                  <span>
                    <strong className="text-white">Built-in Push Guards:</strong> Automatic protection against{" "}
                    <code className="text-white font-mono">node_modules/</code> bloat, path traversal, and payloads
                    exceeding 25 MB.
                  </span>
                </li>
              </ul>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
