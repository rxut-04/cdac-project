import { Suspense, lazy, useEffect, useState } from "react";
import { AuthenticateWithRedirectCallback, useUser, useClerk, useSession } from "@clerk/react";
import DemoOne from "@/components/ui/demo";
import { CommandPalette } from "@/components/ui/command-palette";
import { VoiceAgentProvider } from "@/context/VoiceAgentContext";
import { BarsSpinner } from "@/components/bars-spinner";
import { api, authApi } from "@/lib/api";

const SmokeLogin = lazy(() =>
  import("@/components/ui/smoke-login").then((m) => ({ default: m.SmokeLogin }))
);
const DashboardPage = lazy(() =>
  import("@/components/ui/dashboard-page").then((m) => ({ default: m.DashboardPage }))
);
const PublicRepoView = lazy(() =>
  import("@/components/ui/public-repo-view").then((m) => ({ default: m.PublicRepoView }))
);
const DocumentationPage = lazy(() =>
  import("@/components/ui/documentation-page").then((m) => ({ default: m.DocumentationPage }))
);
const SharedWhiteboardView = lazy(() =>
  import("@/components/ui/shared-whiteboard-view").then((m) => ({ default: m.SharedWhiteboardView }))
);
const SharedMeetingView = lazy(() =>
  import("@/components/ui/shared-meeting-view").then((m) => ({ default: m.SharedMeetingView }))
);

type Page = "home" | "login" | "signup" | "dashboard" | "repo" | "docs" | "whiteboard" | "meeting";

function parseWhiteboardToken(): string | null {
  if (typeof window === "undefined") return null;
  const hash = window.location.hash.replace(/^#/, "");
  if (hash.toLowerCase().startsWith("whiteboard/")) {
    const token = hash.slice(11).trim();
    return token ? decodeURIComponent(token) : null;
  }
  return null;
}

function parseMeetingCode(): string | null {
  if (typeof window === "undefined") return null;
  const hash = window.location.hash.replace(/^#/, "");
  if (hash.toLowerCase().startsWith("meeting/")) {
    const code = hash.slice(8).trim();
    return code ? decodeURIComponent(code) : null;
  }
  return null;
}

function parseRepoRoute(): { owner: string; repoName: string } | null {
  if (typeof window === "undefined") return null;
  const hash = window.location.hash.replace(/^#/, "");
  if (hash.toLowerCase().startsWith("repo/")) {
    const parts = hash.slice(5).split("/").filter(Boolean);
    if (parts.length >= 2) {
      return { owner: decodeURIComponent(parts[0]), repoName: decodeURIComponent(parts[1]) };
    }
  }
  const pathParts = window.location.pathname.split("/").filter(Boolean);
  if (
    pathParts.length === 2 &&
    !["sso-callback", "assets", "api"].includes(pathParts[0].toLowerCase())
  ) {
    return { owner: decodeURIComponent(pathParts[0]), repoName: decodeURIComponent(pathParts[1]) };
  }
  return null;
}

function AppContent() {
  const { isSignedIn, user, isLoaded } = useUser();
  const { session } = useSession();
  const { signOut } = useClerk();
  const [userEmail, setUserEmail] = useState(() => {
    const stored = authApi.getStoredUser();
    return stored?.email || "alex.chen@mygit.dev";
  });
  const [authRetryNonce, setAuthRetryNonce] = useState(0);
  const [isSyncingAuth, setIsSyncingAuth] = useState(false);

  const [repoTarget, setRepoTarget] = useState<{ owner: string; repoName: string } | null>(() =>
    parseRepoRoute()
  );
  const [whiteboardToken, setWhiteboardToken] = useState<string | null>(() =>
    parseWhiteboardToken()
  );
  const [meetingCode, setMeetingCode] = useState<string | null>(() =>
    parseMeetingCode()
  );

  const [page, setPage] = useState<Page>(() => {
    if (typeof window !== "undefined") {
      if (parseMeetingCode()) return "meeting";
      if (parseWhiteboardToken()) return "whiteboard";
      if (parseRepoRoute()) return "repo";
      const hash = window.location.hash.replace("#", "").toLowerCase();
      if (hash === "login") return "login";
      if (hash === "signup" || hash === "sign-up") return "signup";
      if (hash === "dashboard" || hash.startsWith("dashboard/")) return "dashboard";
      if (hash === "docs") return "docs";
    }
    return "home";
  });

  // Check for SSO Callback from OAuth providers
  const isSSOCallback =
    typeof window !== "undefined" &&
    (window.location.pathname === "/sso-callback" ||
      window.location.hash.includes("sso-callback") ||
      window.location.search.includes("__clerk"));

  useEffect(() => {
    const handleHashChange = () => {
      const mCode = parseMeetingCode();
      if (mCode) {
        setMeetingCode(mCode);
        setWhiteboardToken(null);
        setRepoTarget(null);
        setPage("meeting");
        return;
      }
      setMeetingCode(null);
      const wbToken = parseWhiteboardToken();
      if (wbToken) {
        setWhiteboardToken(wbToken);
        setRepoTarget(null);
        setPage("whiteboard");
        return;
      }
      setWhiteboardToken(null);
      const parsed = parseRepoRoute();
      if (parsed) {
        setRepoTarget(parsed);
        setPage("repo");
        return;
      }
      setRepoTarget(null);
      const hash = window.location.hash.replace("#", "").toLowerCase();
      if (hash === "login") setPage("login");
      else if (hash === "signup" || hash === "sign-up") setPage("signup");
      else if (hash === "dashboard" || hash.startsWith("dashboard/")) setPage("dashboard");
      else if (hash === "docs") setPage("docs");
      else setPage("home");
    };

    window.addEventListener("hashchange", handleHashChange);
    window.addEventListener("popstate", handleHashChange);
    return () => {
      window.removeEventListener("hashchange", handleHashChange);
      window.removeEventListener("popstate", handleHashChange);
    };
  }, []);

  // Pre-warm AWS Cloud backend connection on app load so login/signup is instant
  useEffect(() => {
    fetch("https://16-179-67-52.sslip.io/api/health").catch(() => {});
  }, []);

  // Handle invalid/expired backend JWT events from api interceptor
  useEffect(() => {
    const handleAuthInvalid = () => {
      if (isLoaded && !isSignedIn) {
        if (page === "dashboard") {
          setPage("login");
          window.location.hash = "login";
        }
      } else {
        setAuthRetryNonce((n) => n + 1);
      }
    };
    window.addEventListener("mygit:auth-invalid", handleAuthInvalid);
    return () => window.removeEventListener("mygit:auth-invalid", handleAuthInvalid);
  }, [isLoaded, isSignedIn, page]);

  // Sync user email and exchange Clerk Google/OAuth session for a mygit backend JWT
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user) return;
    const primaryEmail = user.primaryEmailAddress?.emailAddress;
    if (primaryEmail) {
      setUserEmail(primaryEmail);
    }

    const existingToken = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!existingToken && primaryEmail && session) {
      let cancelled = false;
      setIsSyncingAuth(true);
      (async () => {
        try {
          const clerkToken = await session.getToken();
          if (!clerkToken || cancelled) return;
          const { data } = await api.post("/auth/clerk-exchange", {
            clerkToken,
            email: primaryEmail,
            username: user.username || user.firstName || primaryEmail.split("@")[0],
          });
          if (!cancelled && data?.token) {
            const syncedUser = { id: data.id, username: data.username, email: data.email };
            localStorage.setItem("token", data.token);
            localStorage.setItem("mygit_user", JSON.stringify(syncedUser));
            localStorage.setItem("user", JSON.stringify(syncedUser));
            window.dispatchEvent(new Event("mygit:auth-synced"));
          }
        } catch (err) {
          console.debug("Clerk backend token exchange pending:", err);
        } finally {
          if (!cancelled) setIsSyncingAuth(false);
        }
      })();
      return () => {
        cancelled = true;
      };
    }
  }, [isLoaded, isSignedIn, user, session, authRetryNonce]);

  const navigate = (nextPage: Page) => {
    setPage(nextPage);
    if (nextPage === "home") {
      setRepoTarget(null);
      window.history.pushState(null, "", "/");
    } else if (nextPage !== "repo") {
      setRepoTarget(null);
      window.location.hash = nextPage;
    }
  };

  // Render SSO redirect callback handler if active
  if (isSSOCallback) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#0c0d0c] text-white">
        <div className="flex flex-col items-center gap-4 text-center p-6">
          <BarsSpinner size={28} color="#9dff3a" />
          <p className="text-sm font-medium tracking-wide text-neutral-400">
            Completing authentication with Clerk...
          </p>
          <AuthenticateWithRedirectCallback
            signInForceRedirectUrl="/#dashboard"
            signUpForceRedirectUrl="/#dashboard"
          />
        </div>
      </div>
    );
  }

  if (page === "docs") {
    return (
      <DocumentationPage
        onBackHome={() => navigate("home")}
        onDashboard={() => navigate("dashboard")}
      />
    );
  }

  if (page === "repo" && repoTarget) {
    return (
      <PublicRepoView
        owner={repoTarget.owner}
        repoName={repoTarget.repoName}
        onBackHome={() => navigate("home")}
        onLogin={() => navigate("login")}
      />
    );
  }

  if (page === "dashboard") {
    const hasBackendToken = typeof window !== "undefined" && Boolean(localStorage.getItem("token"));
    if (isLoaded && isSignedIn && !hasBackendToken && isSyncingAuth) {
      return (
        <div className="min-h-screen w-full flex items-center justify-center bg-[#0c0d0c] text-white">
          <div className="flex flex-col items-center gap-4 text-center p-6">
            <BarsSpinner size={28} color="#9dff3a" />
            <p className="text-sm font-medium tracking-wide text-neutral-400">
              Syncing your mygit session...
            </p>
          </div>
        </div>
      );
    }
    const currentEmail = (isSignedIn && user?.primaryEmailAddress?.emailAddress) || userEmail;
    return (
      <DashboardPage
        userEmail={currentEmail}
        userAvatarUrl={isSignedIn ? user?.imageUrl : undefined}
        onSignOut={async () => {
          authApi.logout();
          if (isSignedIn) {
            try {
              await signOut();
            } catch (err) {
              console.error("Sign out error:", err);
            }
          }
          navigate("home");
        }}
      />
    );
  }

  if (page === "meeting" && meetingCode) {
    return (
      <SharedMeetingView
        roomCode={meetingCode}
        onBackHome={() => navigate("home")}
      />
    );
  }

  if (page === "whiteboard" && whiteboardToken) {
    return (
      <SharedWhiteboardView
        shareToken={whiteboardToken}
        onBackHome={() => navigate("home")}
      />
    );
  }

  if (page === "login") {
    return (
      <SmokeLogin
        mode="login"
        brand="mygit"
        title="Welcome back"
        subtitle="Sign in to your mygit developer account."
        onSwitchMode={(mode) => navigate(mode)}
        onBackHome={() => navigate("home")}
        onSubmit={async (values) => {
          if (values.email) setUserEmail(values.email);
          navigate("dashboard");
        }}
        footer={
          <p className="text-[12px] text-neutral-500">
            By signing in, you agree to mygit&apos;s Terms of Service and Privacy Policy.
          </p>
        }
      />
    );
  }

  if (page === "signup") {
    return (
      <SmokeLogin
        mode="signup"
        brand="mygit"
        title="Create an account"
        subtitle="Start building with byte-compatible Git in seconds."
        onSwitchMode={(mode) => navigate(mode)}
        onBackHome={() => navigate("home")}
        onSubmit={async (values) => {
          if (values.email) setUserEmail(values.email);
          navigate("dashboard");
        }}
        footer={
          <p className="text-[12px] text-neutral-500">
            Free forever for public repositories. No credit card required.
          </p>
        }
      />
    );
  }

  return (
    <DemoOne
      onSignIn={() => navigate("login")}
      onSignUp={() => navigate("signup")}
      onDashboard={() => navigate("dashboard")}
    />
  );
}

export default function App() {
  return (
    <VoiceAgentProvider>
      <CommandPalette
        onNavigateHome={() => {
          window.history.pushState(null, "", window.location.pathname);
          window.dispatchEvent(new HashChangeEvent("hashchange"));
        }}
        onNavigateDashboard={() => {
          window.location.hash = "dashboard";
        }}
      />
      <Suspense
        fallback={
          <div className="min-h-screen w-full flex items-center justify-center bg-background text-foreground">
            <BarsSpinner size={24} />
          </div>
        }
      >
        <AppContent />
      </Suspense>
    </VoiceAgentProvider>
  );
}
