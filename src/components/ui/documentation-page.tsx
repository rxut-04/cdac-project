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
    <div className="border border-[#262626] bg-[#141414] overflow-hidden">
      {label && (
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#262626] bg-[#1a1a1a] text-[11px] font-mono uppercase tracking-wider text-[#a3a3a3]">
          <span>{label}</span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 text-[#d4d4d4] hover:text-white transition-colors cursor-pointer"
          >
            {copied ? <Check className="size-3.5 text-[#c084fc]" /> : <Copy className="size-3.5" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      )}
      <pre className="p-4 text-xs sm:text-sm font-mono text-[#f4f4f4] overflow-x-auto leading-relaxed">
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
    <div className="min-h-screen w-full bg-[#ffffff] text-[#161616] selection:bg-[#8500ff] selection:text-white">
      {/* Top Announcement Strip matching Landing Page */}
      <div className="w-full bg-[#f5e8ff] border-b border-[#e9d5ff] px-4 py-2 text-center text-xs text-[#3b0764]">
        <span>mygit v2 Docs: Byte-compatible Git, Polyglot Cloud Sync &amp; Interactive CLI Reference.</span>
      </div>

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#e0e0e0] bg-white/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 px-3 py-1.5 border border-[#e0e0e0] bg-white hover:bg-[#fafafa] hover:border-[#8500ff]/50 text-xs sm:text-sm font-medium text-[#161616] transition-colors cursor-pointer"
            >
              <ArrowLeft className="size-4" />
              <span>Back</span>
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-[#666666]">
              <BookOpen className="size-3.5 text-[#8500ff]" />
              <span>mygit / docs</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onDashboard}
              className="px-4 py-2 bg-[#161616] text-white hover:bg-[#8500ff] text-xs sm:text-sm font-medium transition-colors cursor-pointer"
            >
              Open Dashboard
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        {/* Hero Card */}
        <section className="border border-[#e0e0e0] bg-[#fafafa] p-6 sm:p-10 mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 border border-[#e9d5ff] bg-[#f5e8ff] text-[11px] font-mono uppercase tracking-widest text-[#6b21a8] mb-5">
            <span>mygit Platform</span>
            <span className="text-[#a855f7]">•</span>
            <span>v2 Reference</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-normal tracking-tight text-[#161616] leading-[1.05]">
            mygit Documentation
          </h1>

          <p className="mt-4 max-w-2xl text-sm sm:text-base text-[#525252] leading-relaxed">
            Complete guide to the{" "}
            <code className="px-1.5 py-0.5 bg-[#f0f0f0] border border-[#e0e0e0] text-[#161616] font-mono text-xs sm:text-sm">
              mygit
            </code>{" "}
            distributed version control CLI, SHA-1 content-addressed object database, Spring Boot + .NET 10 sync API, and integrated web platform.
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
                  className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#8500ff] text-white border-[#8500ff]"
                      : "bg-white text-[#333333] border-[#e0e0e0] hover:border-[#8500ff]/50 hover:text-[#161616]"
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
            className="scroll-mt-24 border border-[#e0e0e0] bg-white p-6 sm:p-8"
          >
            <div className="flex items-center gap-2.5 mb-3">
              <Terminal className="size-5 text-[#8500ff]" />
              <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[#161616]">
                1. Quickstart &amp; Installation
              </h2>
            </div>
            <p className="text-sm text-[#525252] leading-relaxed mb-5">
              Install the{" "}
              <code className="px-1.5 py-0.5 bg-[#fafafa] border border-[#e0e0e0] text-[#161616] font-mono text-xs">
                mygit
              </code>{" "}
              CLI globally on Linux, macOS, or Windows, authenticate with your account credentials, and push your first repository in under a minute.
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
            className="scroll-mt-24 border border-[#e0e0e0] bg-white p-6 sm:p-8"
          >
            <div className="flex items-center gap-2.5 mb-3">
              <GitBranch className="size-5 text-[#8500ff]" />
              <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[#161616]">
                2. CLI Command Reference
              </h2>
            </div>
            <p className="text-sm text-[#525252] leading-relaxed mb-5">
              Every command mirrors standard Git semantics while keeping the Python engine transparent and inspectable.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {CLI_COMMANDS.map((item) => (
                <div
                  key={item.cmd}
                  className="border border-[#e0e0e0] bg-[#fafafa] p-4 hover:border-[#8500ff]/50 transition-colors"
                >
                  <code className="text-xs sm:text-sm font-mono font-semibold text-[#161616] block mb-1.5">
                    <span className="text-[#8500ff]">$</span> {item.cmd}
                  </code>
                  <p className="text-xs text-[#525252] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Object Database */}
          <section
            id="doc-internals"
            className="scroll-mt-24 border border-[#e0e0e0] bg-white p-6 sm:p-8"
          >
            <div className="flex items-center gap-2.5 mb-3">
              <Database className="size-5 text-[#8500ff]" />
              <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[#161616]">
                3. Object Database &amp; Storage Format
              </h2>
            </div>
            <p className="text-sm text-[#525252] leading-relaxed mb-5">
              All repository history lives inside{" "}
              <code className="px-1.5 py-0.5 bg-[#fafafa] border border-[#e0e0e0] text-[#161616] font-mono text-xs">
                .mygit/objects/
              </code>{" "}
              as zlib-compressed objects keyed by their 40-character SHA-1 digest.
            </p>
            <div className="grid gap-4 md:grid-cols-3 mb-4">
              <div className="border border-[#e0e0e0] bg-[#fafafa] p-4">
                <h3 className="text-sm font-semibold text-[#161616] mb-1">Blob</h3>
                <p className="text-xs text-[#525252] leading-relaxed">
                  Stores raw file contents prefixed with{" "}
                  <code className="text-[#161616] font-mono">blob &lt;size&gt;\0</code>.
                </p>
              </div>
              <div className="border border-[#e0e0e0] bg-[#fafafa] p-4">
                <h3 className="text-sm font-semibold text-[#161616] mb-1">Tree</h3>
                <p className="text-xs text-[#525252] leading-relaxed">
                  Maps file modes, names, and 20-byte binary SHA-1 pointers to blobs and subtrees.
                </p>
              </div>
              <div className="border border-[#e0e0e0] bg-[#fafafa] p-4">
                <h3 className="text-sm font-semibold text-[#161616] mb-1">Commit</h3>
                <p className="text-xs text-[#525252] leading-relaxed">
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
            className="scroll-mt-24 border border-[#e0e0e0] bg-white p-6 sm:p-8"
          >
            <div className="flex items-center gap-2.5 mb-3">
              <Globe className="size-5 text-[#8500ff]" />
              <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[#161616]">
                4. mygit Pages &amp; Environment Variables
              </h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="border border-[#e0e0e0] bg-[#fafafa] p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#161616] mb-2">
                  <Globe className="size-4 text-[#8500ff]" />
                  <span>Static Site Hosting</span>
                </div>
                <p className="text-xs sm:text-sm text-[#525252] leading-relaxed">
                  Publish any repository branch directly from the repository{" "}
                  <strong className="text-[#161616]">Pages</strong> tab. Your{" "}
                  <code className="text-[#161616] font-mono">index.html</code>, CSS, and JS assets are served over an
                  isolated URL with instant redeploys on every push.
                </p>
              </div>
              <div className="border border-[#e0e0e0] bg-[#fafafa] p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#161616] mb-2">
                  <KeyRound className="size-4 text-[#8500ff]" />
                  <span>Encrypted Secrets &amp; .env</span>
                </div>
                <p className="text-xs sm:text-sm text-[#525252] leading-relaxed">
                  Manage key-value secrets in the repository <strong className="text-[#161616]">Env</strong> tab or
                  bulk-import from a <code className="text-[#161616] font-mono">.env</code> file. Secrets are stored
                  encrypted on the backend and revealed only to repository owners.
                </p>
              </div>
            </div>
          </section>

          {/* 5. Collaboration & API */}
          <section
            id="doc-collab"
            className="scroll-mt-24 border border-[#e0e0e0] bg-white p-6 sm:p-8"
          >
            <div className="flex items-center gap-2.5 mb-3">
              <Layers className="size-5 text-[#8500ff]" />
              <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[#161616]">
                5. Collaboration, Share Links &amp; Safety Guards
              </h2>
            </div>
            <ul className="space-y-3 text-sm text-[#525252] leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 size-1.5 rounded-full bg-[#8500ff] shrink-0" />
                <span>
                  <strong className="text-[#161616]">Shareable Repo URLs:</strong> Open any public repository directly via{" "}
                  <code className="px-1.5 py-0.5 bg-[#fafafa] border border-[#e0e0e0] text-[#161616] font-mono text-xs">
                    /#repo/&lt;owner&gt;/&lt;repoName&gt;
                  </code>{" "}
                  to inspect the file tree, commit history, and README.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 size-1.5 rounded-full bg-[#8500ff] shrink-0" />
                <span>
                  <strong className="text-[#161616]">Issues &amp; Pull Requests:</strong> Track bugs, review diffs, and
                  merge branches directly from the repository workspace.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 size-1.5 rounded-full bg-[#8500ff] shrink-0" />
                <span>
                  <strong className="text-[#161616]">Built-in Push Guards:</strong> Automatic protection against{" "}
                  <code className="px-1.5 py-0.5 bg-[#fafafa] border border-[#e0e0e0] text-[#161616] font-mono text-xs">
                    node_modules/
                  </code>{" "}
                  bloat, path traversal, and payloads exceeding 25 MB.
                </span>
              </li>
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
