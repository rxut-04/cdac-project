"use client";
import React, { useEffect, useState } from "react";
import AnnouncementAndNavigation from "@/sections/announcement-and-navigation/App.jsx";
import "@/sections/announcement-and-navigation/style.css";
import Hero from "@/sections/hero/App.jsx";
import "@/sections/hero/style.css";
import StartBuildingCallTo from "@/sections/start-building-call-to/App.jsx";
import "@/sections/start-building-call-to/style.css";
import { FolderGit2, GitBranch, LogIn, UserPlus, X } from "lucide-react";
import { LiquidButton } from "@/components/ui/liquid-glass-button";
import CompareUILib, { type ComparisonData } from "@/components/ui/shadcn-studio-compare-07";
import WordmarkFooter from "@/components/ui/wordmark-footer";
import { InstallSection } from "@/components/ui/install-section";
import { FluidTyping } from "@/components/fluid-typing";
import { LogoMarquee, type MarqueeLogo } from "@/components/dithercn/logo-marquee";

const svgLogo = (label: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="40" viewBox="0 0 160 40"><rect width="160" height="40" fill="none"/><circle cx="18" cy="20" r="8" fill="#0d0d0d"/><text x="34" y="26" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="18" font-weight="700" fill="#0d0d0d">${label}</text></svg>`
  )}`;

const MYGIT_ECOSYSTEM_LOGOS: readonly MarqueeLogo[] = [
  { src: svgLogo("Python 3.11"), alt: "Python 3.11", ratio: 4 },
  { src: svgLogo("Git Core"), alt: "Git Core", ratio: 4 },
  { src: svgLogo("TypeScript"), alt: "TypeScript", ratio: 4 },
  { src: svgLogo("React 19"), alt: "React 19", ratio: 4 },
  { src: svgLogo("Spring Boot"), alt: "Spring Boot", ratio: 4 },
  { src: svgLogo(".NET 10"), alt: ".NET 10", ratio: 4 },
  { src: svgLogo("PostgreSQL"), alt: "PostgreSQL", ratio: 4 },
  { src: svgLogo("Redis"), alt: "Redis", ratio: 4 },
  { src: svgLogo("Docker"), alt: "Docker", ratio: 4 },
];

const mygitComparisonData: ComparisonData = {
  column1Header: {
    icon: (
      <div className="w-7 h-7 rounded-md bg-[#8500ff] flex items-center justify-center shadow-xs">
        <FolderGit2 className="w-4 h-4 text-white" />
      </div>
    ),
    title: "mygit",
  },
  column2Header: {
    icon: (
      <div className="w-7 h-7 rounded-md bg-neutral-100 flex items-center justify-center border border-neutral-300">
        <GitBranch className="w-4 h-4 text-neutral-800" />
      </div>
    ),
    title: "Git + GitHub / Cloud",
  },
  column3Header: "The Advantage for You",
  features: [
    {
      name: "Byte-Level Compatibility",
      column1: "100% byte-compatible SHA-1 loose objects (blob, tree, commit). Validated by git cat-file & git fsck.",
      column2: "Standard Git object store format.",
      column3: "Zero vendor lock-in. Real Git tools can inspect and read your mygit repos directly.",
    },
    {
      name: "Polyglot Cloud Backend",
      column1: "Java Spring Boot + .NET 10 microservices connected over gRPC, Apache Kafka, and Redis.",
      column2: "Heavyweight setup (GitHub Enterprise, GitLab, or Gitea with complex dependencies).",
      column3: "High-throughput Git core paired with low-latency SignalR rooms and AI diagnostics.",
    },
    {
      name: "Interactive REPL Shell",
      column1: "Built-in MyGitShell with colored branch prompt, autocompletion, and direct CLI execution.",
      column2: "Requires external shell scripts (starship, oh-my-zsh) and repetitive process spawns.",
      column3: "Persistent context-aware session that boosts developer speed and command visibility.",
    },
    {
      name: "Merge Engine & LCA",
      column1: "Automated 3-way BFS merge base (Lowest Common Ancestor) with conflict marker generation.",
      column2: "Complex recursive/ort merge heuristics.",
      column3: "Deterministic, auditable merges with zero hidden automagic behavior.",
    },
    {
      name: "Staging Index Format",
      column1: "Human-readable text-based index v1 with explicit octal mode tracking (100644, 100755, 120000).",
      column2: "Binary DIRCACHE format requiring specialized binary parsers.",
      column3: "Trivial to inspect, debug, and script without reverse-engineering binary structs.",
    },
    {
      name: "Implementation Footprint",
      column1: "Pure Python 3.11+ stdlib core engine. Clean, modular, and dependency-free.",
      column2: "Large legacy C codebase compiled with platform-specific native binaries.",
      column3: "Easy to learn, extend, audit, and integrate into modern Python / DevOps pipelines.",
    },
    {
      name: "Data Sovereignty & Privacy",
      column1: "100% local-first and self-hosted. Zero telemetry, tracking, or cloud surveillance.",
      column2: "Subject to commercial terms, rate limits, paywalled features, and cloud outages.",
      column3: "Absolute code ownership and full air-gap offline readiness for sensitive codebases.",
    },
    {
      name: "Sync Protocol",
      column1: "Direct HTTP JSON ref query + zlib object stream with bearer token security.",
      column2: "Smart Git transfer protocol (packfiles, sideband channels).",
      column3: "Simple, robust synchronization that works behind proxies without SSH key struggles.",
    },
  ],
};

export default function DemoOne({
  onSignIn,
  onSignUp,
  onDashboard,
}: {
  onSignIn?: () => void;
  onSignUp?: () => void;
  onDashboard?: () => void;
}) {
  const [authModal, setAuthModal] = useState<"login" | "signup" | null>(null);

  useEffect(() => {
    document.documentElement.classList.remove("dark");
    document.documentElement.style.colorScheme = "light";
  }, []);

  const handleSignIn = () => {
    if (onSignIn) onSignIn();
    else setAuthModal("login");
  };

  const handleSignUp = () => {
    if (onSignUp) onSignUp();
    else setAuthModal("signup");
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col bg-white text-[#0d0d0d] overflow-x-clip">
      {/* Render-themed Navbar with mygit links & live ThinkingOrb */}
      <div className="announcement-and-navigation-root sticky top-0 z-40">
        <AnnouncementAndNavigation
          onSignIn={handleSignIn}
          onSignUp={handleSignUp}
          onDashboard={onDashboard}
        />
      </div>

      {/* Main Content in Render Editorial Aesthetic using 100% mygit Data */}
      <main className="flex-1 flex flex-col w-full">
        {/* Render-themed Hero */}
        <div className="w-full hero-root border-b border-[#e0e0e0]">
          <Hero onSignUp={handleSignUp} onSignIn={handleSignIn} />
        </div>

        {/* Ecosystem & Stack Marquee */}
        <section className="w-full border-b border-[#e0e0e0] bg-[#fafafa] py-12 px-4 sm:px-8">
          <div className="max-w-6xl mx-auto flex flex-col items-center gap-5 [--dither-paper:#fafafa]">
            <p className="text-xs sm:text-sm font-mono uppercase tracking-[0.16em] text-[#555] text-center">
              Built for modern engineering stacks &amp; byte-compatible Git workflows
            </p>
            <LogoMarquee
              logos={MYGIT_ECOSYSTEM_LOGOS}
              label="Supported ecosystems"
              speed={32}
              fade="dither"
              direction="left"
              effect="shimmer"
              color="ink"
            />
          </div>
        </section>

        {/* CLI Download & Auto-Environment Installer */}
        <section id="install" className="w-full border-b border-[#e0e0e0] bg-white py-16 sm:py-24 px-4 sm:px-8 scroll-mt-24">
          <div className="w-full flex justify-center">
            <InstallSection />
          </div>
        </section>

        {/* Architecture Comparison (mygit vs Git & Cloud) */}
        <section id="compare" className="w-full border-b border-[#e0e0e0] bg-[#fafafa] py-16 sm:py-24 px-4 sm:px-8 scroll-mt-24">
          <div className="w-full flex justify-center">
            <CompareUILib data={mygitComparisonData} />
          </div>
        </section>

        {/* Fluid Quote Banner */}
        <section className="w-full border-b border-[#e0e0e0] bg-white py-16 sm:py-20 px-4 sm:px-8">
          <div className="w-full max-w-6xl mx-auto h-[280px] sm:h-[340px] overflow-hidden border border-[#e0e0e0]">
            <FluidTyping
              text={["Every commit is a promise to your future self. Keep it on your own machine."]}
              palette="graphite"
              theme="light"
              typingMode="auto"
              autoType={true}
            >
              <span className="justify-self-end text-right text-xs sm:text-sm font-mono tracking-wider text-neutral-600 opacity-0 translate-y-1 transition-all duration-500 [[data-fluid-typing-state='holding']_&]:opacity-80 [[data-fluid-typing-state='holding']_&]:translate-y-0 [[data-fluid-typing-state='done']_&]:opacity-80 [[data-fluid-typing-state='done']_&]:translate-y-0">
                -My Git
              </span>
            </FluidTyping>
          </div>
        </section>

        {/* Render-themed Orbiting CTA adapted to mygit */}
        <div className="w-full start-building-call-to-root border-b border-[#e0e0e0]">
          <StartBuildingCallTo onSignUp={handleSignUp} />
        </div>
      </main>

      {/* mygit Wordmark Footer */}
      <WordmarkFooter
        name="mygit"
        legalName="mygit Open Source VCS Engine"
        year={2026}
        description="A Git-compatible version control engine & self-hosted code collaboration platform built with byte-level precision in Python."
        status="All nodes & object store operational"
        email="hello@mygit.dev"
        columns={[
          {
            title: "Product",
            links: [
              { label: "CLI Engine", href: "#install" },
              { label: "Architecture Compare", href: "#compare" },
              { label: "Object Database", href: "#docs" },
              { label: "Documentation", href: "#docs" },
            ],
          },
          {
            title: "Platform",
            links: [
              { label: "Repositories", href: "#dashboard" },
              { label: "Pull Requests", href: "#dashboard" },
              { label: "Developer Dashboard", href: "#dashboard" },
              { label: "REST Sync Protocol", href: "#docs" },
            ],
          },
          {
            title: "Ecosystem",
            links: [
              { label: "GitHub Repository", href: "https://github.com/rxut-04/cdac-project.git" },
              { label: "VCS Specification", href: "#docs" },
              { label: "Security Policy", href: "#docs" },
              { label: "License & Terms", href: "#docs" },
            ],
          },
        ]}
        credit={{
          label: "Built for byte-compatible Git",
          href: "https://github.com/rxut-04/cdac-project",
        }}
      />

      {authModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
          <div className="relative w-full max-w-md p-8 rounded-2xl bg-white border border-[#e0e0e0] shadow-2xl">
            <button
              onClick={() => setAuthModal(null)}
              className="absolute top-5 right-5 text-neutral-400 hover:text-neutral-950 p-1.5 rounded-xl hover:bg-neutral-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-[#8500ff] flex items-center justify-center">
                <FolderGit2 className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#0d0d0d]">
                  {authModal === "login" ? "Sign in to mygit" : "Create your account"}
                </h3>
                <p className="text-xs text-neutral-500">
                  {authModal === "login"
                    ? "Access your Git repositories"
                    : "Get started with mygit in seconds"}
                </p>
              </div>
            </div>

            <form
              method="POST"
              action={authModal === "login" ? "http://localhost:8000/login" : "http://localhost:8000/register"}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  name="username"
                  required
                  placeholder="e.g. linus_torvalds"
                  className="w-full px-4 py-3 rounded-xl bg-neutral-100 border border-neutral-300 text-neutral-950 placeholder-neutral-400 text-sm focus:outline-none focus:border-[#8500ff] transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  name="password"
                  required
                  placeholder="••••••••••••"
                  className="w-full px-4 py-3 rounded-xl bg-neutral-100 border border-neutral-300 text-neutral-950 placeholder-neutral-400 text-sm focus:outline-none focus:border-[#8500ff] transition-colors"
                />
              </div>

              {authModal === "signup" && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    name="password_confirm"
                    required
                    placeholder="••••••••••••"
                    className="w-full px-4 py-3 rounded-xl bg-neutral-100 border border-neutral-300 text-neutral-950 placeholder-neutral-400 text-sm focus:outline-none focus:border-[#8500ff] transition-colors"
                  />
                </div>
              )}

              <LiquidButton
                type="submit"
                size="lg"
                className="w-full !rounded-xl bg-[#0d0d0d] hover:bg-[#8500ff] text-white font-bold text-sm shadow-md transition-all mt-2 cursor-pointer flex items-center justify-center gap-2"
              >
                {authModal === "login" ? (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>Sign In</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Create Account</span>
                  </>
                )}
              </LiquidButton>

              <div className="text-center pt-2 text-xs text-neutral-500">
                {authModal === "login" ? (
                  <span>
                    New to mygit?{" "}
                    <button
                      type="button"
                      onClick={() => setAuthModal("signup")}
                      className="text-[#8500ff] font-bold hover:underline cursor-pointer"
                    >
                      Create an account
                    </button>
                  </span>
                ) : (
                  <span>
                    Already have an account?{" "}
                    <button
                      type="button"
                      onClick={() => setAuthModal("login")}
                      className="text-[#8500ff] font-bold hover:underline cursor-pointer"
                    >
                      Sign in
                    </button>
                  </span>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
