"use client";

/* Signal-led developer hero: a crowd of engineers walks past, a Git/AI/Collab
   signal pops over one developer, an action is composed, a packet flies along
   an arc, and the result comes back. Adapted for mygit with dark & light themes. */
import { useEffect, useRef, useState } from "react";
import { animate, stagger } from "motion";
import { Check, Command, Copy, LogIn, Terminal } from "lucide-react";
import { AntiMetalButton } from "@/components/ui/anti-metal-button";
import { LiquidButton } from "@/components/ui/liquid-glass-button";

/* Open Peeps (CC0) crowd served from public bucket */
const ASSET = (id: string) =>
  `https://wbarljqnwyapytycfglm.supabase.co/storage/v1/object/public/canvas_assets/c5b084d7-d978-4942-8775-19c92226e9c1/${id}.svg`;
const PEEPS = [
  "381d6479-f5b5-49ca-82f3-474c87c62996",
  "9df39fca-20db-4273-bf7e-488d04a13321",
  "3c8ee64a-67b3-4a2c-84d5-c665c725e7c5",
  "3ccafa92-f479-4885-a6fb-0af92993b7f6",
  "735686b6-9bd5-4ab1-9fe6-59c50b5e2eb0",
  "3f775475-8920-4f55-b7c1-16bf192a0b1f",
  "b56ceaf5-7fb3-40a2-bb1a-d41c547c71ca",
  "4bd0452d-b321-4488-b57a-0c52dc73ceb1",
  "5d3553c5-a46f-4238-bcb5-02ff60b0f907",
  "6669baf9-e6d8-476b-abd4-e3d52517aee8",
  "2a2fffcb-9e4e-4610-a2ec-c2c334e29001",
  "742a5c0b-c77f-4ab3-96eb-dbca387f5ff8",
  "da0b3073-d6fd-46d2-a1f6-747fbfedf2b1",
  "d9738cd5-9685-47c4-9eab-e004c4d83776",
  "706557e0-8408-4b07-bcab-2968cf4c493e",
  "45a054f3-181d-4746-983d-12be5078e2f0",
  "38ab3806-883c-4868-9198-a1db96941d06",
  "6a165ed6-e6e5-4695-9aff-bd2cd51c4b1e",
  "c5d7e55b-3899-4297-8632-a5f6a186ac05",
  "25b3470e-e046-42f5-9b36-591d37e72d28",
].map(ASSET);

export type Reach = {
  tag: string;
  tc: "caution" | "route" | "plain";
  signal: string;
  lab: string;
  line: string;
  rtag: string;
  rc: "caution" | "route" | "plain";
  reply: string;
};

const DEFAULT_DATA: Reach[] = [
  {
    tag: "PR #42",
    tc: "caution",
    signal: "AI found 2 security checks in auth.ts",
    lab: "AI · Fix",
    line: "Apply suggested guard on commit 9f3a1c2 —",
    rtag: "Merged",
    rc: "route",
    reply: "All checks green — merged to main",
  },
  {
    tag: "Push",
    tc: "route",
    signal: "omraut123 pushed 3 commits to portfolio",
    lab: "mygit · Pages",
    line: "Deploying static bundle to edge —",
    rtag: "Live",
    rc: "route",
    reply: "Site live in 1.2s at /pages/portfolio",
  },
  {
    tag: "Meeting",
    tc: "plain",
    signal: "Sprint call started (mgt-4k9x2p)",
    lab: "WebRTC · Sync",
    line: "Sharing diff & architecture board —",
    rtag: "Connected",
    rc: "route",
    reply: "3 teammates joined with HD screen share",
  },
  {
    tag: "Board",
    tc: "caution",
    signal: "System diagram updated on PR #18",
    lab: "Canvas · Sync",
    line: "Saving snapshot v4 to repository —",
    rtag: "Saved",
    rc: "plain",
    reply: "Restorable version linked to PR #18",
  },
];

const CSS = `
.rch{--base:#fafaf7;--c1:#e5ff80;--c2:#f4ff99;--c3:#d9ff66;--c4:#f7fce0;--ac:132,175,0;--route2:#6b8e00;--tint:rgba(200,255,41,.28);--rline:rgba(200,255,41,.5);--route:rgb(var(--ac));--panel:#ffffff;--ink:#111827;--ink2:#374151;--muted:#6b7280;--dome-c:#ffffff;--dome-mid:rgba(255,255,255,.86);--peep-inv:0}
.rch.rch-dark{--base:#09090b;--c1:#b8ff3c;--c2:#c8ff29;--c3:#a3e635;--c4:#4d7c0f;--ac:184,255,60;--route2:#c8ff29;--tint:rgba(184,255,60,.16);--rline:rgba(200,255,41,.28);--route:rgb(var(--ac));--panel:#141418;--ink:#f4f4f5;--ink2:#d4d4d8;--muted:#a1a1aa;--dome-c:#09090b;--dome-mid:rgba(9,9,11,.88);--peep-inv:0.88}
.rch,.rch *{box-sizing:border-box}
.rch{position:relative;width:100%;height:100%;min-height:920px;overflow:hidden;background:var(--base);color:var(--ink);font-family:Inter,ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.rch a,.rch button{color:inherit;text-decoration:none}
.rch .bg{position:absolute;inset:0;overflow:hidden;background:var(--base)}
.rch .bg i{position:absolute;border-radius:50%;filter:blur(90px);opacity:.16;will-change:transform}
.rch .b1{left:-14%;top:48%;width:58%;height:84%;background:var(--c1);animation:rch-d1 24s ease-in-out infinite alternate}
.rch .b2{left:24%;top:58%;width:54%;height:76%;background:var(--c2);animation:rch-d2 28s ease-in-out infinite alternate}
.rch .b3{right:-16%;top:42%;width:56%;height:88%;background:var(--c3);animation:rch-d3 26s ease-in-out infinite alternate}
.rch .b4{left:52%;top:52%;width:26%;height:36%;background:var(--c4);animation:rch-d2 20s ease-in-out infinite alternate-reverse}
.rch .dome{position:absolute;left:-28%;right:-28%;top:-52%;height:112%;border-radius:50%;background:radial-gradient(closest-side,var(--dome-c) 64%,var(--dome-mid) 78%,rgba(0,0,0,0) 100%)}
.rch .grain{position:absolute;inset:0;width:100%;height:100%;opacity:.05}
@keyframes rch-d1{to{transform:translate(9%,-7%) scale(1.08)}}
@keyframes rch-d2{to{transform:translate(-8%,-5%) scale(1.1)}}
@keyframes rch-d3{to{transform:translate(-7%,6%) scale(1.06)}}
.rch .fx{position:absolute;z-index:3;left:0;top:0;width:100%;height:100%;pointer-events:none}
.rch .hero{position:absolute;z-index:6;left:0;right:0;top:24px;text-align:center;padding:0 20px}
.rch .kick{display:inline-flex;align-items:center;gap:10px;font-size:11.5px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--ink2)}
.rch .kick i{width:6px;height:6px;border-radius:50%;background:var(--route);box-shadow:0 0 0 4px rgba(var(--ac),.18)}
.rch h1{margin:10px auto 0;max-width:980px;font-family:"Source Serif 4",ui-serif,Georgia,serif;font-size:clamp(28px,4.0vw,52px);line-height:1.06;letter-spacing:-0.025em;font-weight:600}
.rch h1 .w{display:inline-block}
.rch h1 em{font-style:italic;color:var(--route)}
.rch .ph{position:relative;white-space:nowrap}
.rch .ph::after{content:"";position:absolute;z-index:-1;left:-.04em;right:-.04em;bottom:.09em;height:.28em;border-radius:.08em;background:var(--rline);transform:scaleX(0);transform-origin:0 50%;opacity:0}
.rch .ph.hit::after{animation:rch-mark 1.8s cubic-bezier(.5,0,.2,1)}
.rch .ph.lit::after{transform:none;opacity:1}
@keyframes rch-mark{0%{transform:scaleX(0);opacity:1}28%{transform:scaleX(1);opacity:1}76%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:0}}
.rch .lead{max-width:760px;margin:10px auto 0;font-size:clamp(13.5px,1.3vw,16px);line-height:1.5;color:var(--muted)}
.rch .ctas{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:16px}
.rch .beacon{position:absolute;z-index:5;left:50%;top:485px;width:58px;height:58px;margin-left:-29px}
.rch .btile{width:100%;height:100%;border-radius:16px;background:var(--route);display:grid;place-items:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 0 0 6px rgba(var(--ac),.18),0 18px 34px -12px rgba(var(--ac),.75)}
.rch .btile img{width:28px;height:28px;display:block;filter:brightness(0)}
.rch .compose{position:absolute;z-index:5;left:50%;top:556px;pointer-events:none}
.rch .cen{position:absolute;left:0;top:0;transform:translateX(-50%);width:max-content}
.rch .cbox{display:flex;align-items:center;gap:8px;height:30px;padding:0 13px 0 5px;border-radius:999px;background:var(--panel);border:1px solid rgba(128,128,128,.22);box-shadow:0 14px 30px -14px rgba(0,0,0,.45);font-size:12.5px;color:var(--ink);white-space:nowrap;transform:scale(0);transform-origin:50% 0}
.rch .cbox .lab{height:20px;padding:0 8px;border-radius:999px;background:var(--tint);color:var(--route);font:500 11px/20px "JetBrains Mono",ui-monospace,monospace}
.rch .caret{width:1.5px;height:14px;margin-left:-4px;background:var(--route);animation:rch-blink 1s steps(1) infinite}
@keyframes rch-blink{50%{opacity:0}}
.rch .crowd{position:absolute;z-index:2;left:0;right:0;top:600px;bottom:0;pointer-events:none}
.rch .pw{position:absolute;left:0}
.rch .pe{width:100%;height:100%;will-change:transform;transform-origin:50% 88%}
.rch .hp{position:relative;width:100%;height:100%}
.rch .pw img{display:block;width:100%;height:100%;transition:filter .45s,transform .5s cubic-bezier(.3,1.6,.5,1)}
.rch .ok{position:absolute;left:64%;top:8%;width:24px;height:24px;border-radius:50%;background:var(--route);box-shadow:0 0 0 2.5px var(--panel),0 6px 12px -4px rgba(var(--ac),.6);display:grid;place-items:center;transform:scale(0);transition:transform .45s cubic-bezier(.3,1.7,.5,1)}
.rch .ok svg{width:13px;height:13px}
.rch .pw.done .ok{transform:scale(1)}
.rch .tip{position:absolute;z-index:4;left:0;top:0;pointer-events:none;will-change:transform}
.rch .tip .cen{top:auto;bottom:0}
.rch .tbox{position:relative;display:flex;align-items:center;gap:8px;height:36px;padding:0 13px 0 7px;border-radius:12px;background:var(--panel);border:1px solid rgba(128,128,128,.22);box-shadow:0 18px 40px -16px rgba(0,0,0,.5);font-size:12.5px;font-weight:600;color:var(--ink);white-space:nowrap;transform:scale(0);transform-origin:50% 100%}
.rch .tbox::after{content:"";position:absolute;left:50%;bottom:-5px;width:9px;height:9px;margin-left:-5px;background:var(--panel);border-right:1px solid rgba(128,128,128,.22);border-bottom:1px solid rgba(128,128,128,.22);transform:rotate(45deg)}
.rch .tbox.reply{font-weight:500}
.rch .tg{display:inline-flex;align-items:center;height:22px;padding:0 7px;border-radius:6px;font-size:11.5px;font-weight:600}
.rch .tg.caution{color:#f59e0b;background:rgba(245,158,11,.15)}
.rch .tg.route{color:#5e8000;background:rgba(200,255,41,.28)}
.rch.rch-dark .tg.route{color:#c8ff29;background:rgba(184,255,60,.16)}
.rch .tg.plain{color:var(--ink2);background:rgba(128,128,128,.16)}
@media (max-width:640px){.rch .beacon{top:510px}.rch .compose{top:582px}.rch .crowd{top:625px}}
@media (prefers-reduced-motion:reduce){.rch *{animation:none!important;transition:none!important}}
`;

export interface ColdEmailCrowdHeroProps {
  brand?: string;
  theme?: "dark" | "light";
  data?: Reach[];
  onSignUp?: () => void;
  onSignIn?: () => void;
  className?: string;
}

export function ColdEmailCrowdHero({
  brand = "mygit",
  theme = "dark",
  data = DEFAULT_DATA,
  onSignUp,
  onSignIn,
  className = "",
}: ColdEmailCrowdHeroProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [os, setOs] = useState<"win" | "linux">("win");
  const [copied, setCopied] = useState(false);

  const winCmd = "irm https://the-only-git-platform-you-need.netlify.app/install.ps1 | iex";
  const linuxCmd = "curl -fsSL https://the-only-git-platform-you-need.netlify.app/install.sh | bash";
  const activeCmd = os === "win" ? winCmd : linuxCmd;

  const copyCommand = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(activeCmd);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    const root = ref.current!;
    const $ = (s: string) => root.querySelector(s) as HTMLElement;
    const frozen =
      !!navigator.webdriver || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const A: typeof animate | null = frozen ? null : animate;
    let seed = frozen ? 11 : (Math.random() * 1e9) | 0;
    const rnd = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const ease = (k: number) =>
      k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

    const fx = $(".fx") as HTMLCanvasElement;
    const g = fx.getContext("2d")!;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const crowd = $(".crowd");
    const beaconEl = $(".beacon");
    let W = root.clientWidth;
    let H = root.clientHeight;
    let BY = 384;
    let TOP = 490;
    let BH = 340;
    const size = () => {
      W = root.clientWidth;
      H = root.clientHeight;
      fx.width = W * dpr;
      fx.height = H * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      BY = beaconEl.offsetTop + beaconEl.offsetHeight / 2;
      TOP = crowd.offsetTop;
      BH = Math.max(260, crowd.clientHeight);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(root);

    const AC = getComputedStyle(root).getPropertyValue("--ac").trim() || "184,255,60";
    const COL = `rgb(${AC})`;
    const al = (o: number) => `rgba(${AC},${o})`;
    const isDark = theme === "dark";

    const P: any[] = [];
    crowd.innerHTML = "";
    const fade = (p: any) =>
      `${isDark ? "invert(0.88) " : ""}blur(${Math.max(0, (74 - p.t) * 0.045).toFixed(2)}px) contrast(${(0.36 + 0.3 * p.depth).toFixed(2)}) brightness(${(1 / (0.68 + 0.15 * p.depth)).toFixed(2)})`;
    const activeFilter = () => (isDark ? "invert(0.95)" : "none");

    function place(p: any, anywhere: boolean) {
      p.t = 28 + rnd() * 68;
      p.depth = (p.t - 28) / 68;
      p.w = 140 + (p.t - 31.8) * 2.4;
      p.h = p.w * 1.35;
      p.dir = rnd() < 0.5 ? 1 : -1;
      p.speed = 108 / (12 + rnd() * 26);
      p.x = anywhere ? -4 + rnd() * 108 : p.dir > 0 ? -10 : 110;
      p.v = 1;
      p.state = "walk";
      p.reached = false;
      p.ph = rnd() * 6.283;
      p.f = 1.5 + p.speed * 0.22;
      p.bob = 0;
      p.px = (p.x / 100) * W;
      p.el.className = "pw";
      p.el.style.cssText = `top:${p.t.toFixed(2)}%;width:${p.w.toFixed(1)}px;height:${p.h.toFixed(1)}px;z-index:${p.t | 0}`;
      p.img.src = PEEPS[(rnd() * PEEPS.length) | 0];
      p.img.style.filter = fade(p);
      p.img.style.transform = `scaleX(${p.dir})`;
    }

    for (let i = 0; i < 38; i++) {
      const el = document.createElement("div");
      el.innerHTML =
        '<div class="pe"><div class="hp"><img alt="" draggable="false" decoding="async"><i class="ok"><svg viewBox="0 0 24 24"><path fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg></i></div></div>';
      crowd.appendChild(el);
      const p = {
        el,
        pe: el.firstChild as HTMLElement,
        hp: el.firstChild!.firstChild as HTMLElement,
        img: el.querySelector("img")!,
      };
      place(p, true);
      P.push(p);
    }
    const head = (p: any) => [
      p.px,
      TOP + (BH * p.t) / 100 - p.h / 2 + p.h * 0.3 + p.bob,
    ];

    const S: any[] = [0, 1, 2].map(() => {
      const tip = document.createElement("div");
      tip.className = "tip";
      tip.innerHTML = '<div class="cen"><div class="tbox"></div></div>';
      root.appendChild(tip);
      return { tip, box: tip.querySelector(".tbox"), p: null };
    });
    const btile = $(".btile");
    const cbox = $(".cbox");
    const clab = $(".cbox .lab");
    const ctxt = $(".cbox .txt");
    let comp: any = null;

    const pop = (el: HTMLElement, on: boolean) => {
      if (A)
        A(
          el,
          { scale: on ? [0, 1] : [1, 0], opacity: on ? [0, 1] : [1, 0] },
          on
            ? { type: "spring", stiffness: 420, damping: 22 }
            : { duration: 0.2 },
        );
      else {
        el.style.transform = `scale(${on ? 1 : 0})`;
        el.style.opacity = on ? "1" : "0";
      }
    };
    const flip = (s: any) => {
      const d = s.d;
      const set = () => {
        s.box.className = "tbox reply";
        s.box.innerHTML = `<span class="tg ${d.rc}">${d.rtag}</span>“${d.reply}”`;
      };
      if (A)
        A(s.box, { rotateX: [0, 90] }, { duration: 0.14, ease: "easeIn" }).then(
          () => {
            set();
            A(
              s.box,
              { rotateX: [-90, 0] },
              { type: "spring", stiffness: 480, damping: 20 },
            );
          },
        );
      else set();
    };
    const hop = (p: any) => {
      if (A)
        A(
          p.hp,
          { y: [0, -24, 0], scale: [1, 1.06, 1] },
          { duration: 0.6, ease: [0.3, 0, 0.3, 1] },
        );
    };
    const bump = (k: number) => {
      if (A)
        A(btile, { scale: [1, k, 1] }, { duration: 0.45, ease: [0.3, 0, 0.2, 1] });
    };
    const hit = (c: string) => {
      if (frozen) return;
      const e = $("." + c);
      if (!e) return;
      e.classList.remove("hit");
      void e.offsetWidth;
      e.classList.add("hit");
    };

    let side = 1;
    let di = 0;
    let nextAt = 0.6;
    function pick() {
      const act = S.filter((s) => s.p).map((s) => s.p.px);
      const cx = W / 2;
      const ok = (p: any) => {
        if (p.state !== "walk" || p.reached || p.t < 47) return false;
        const f = p.px + ((p.dir * p.speed) / 100) * W * 2.4;
        return (
          p.px > W * 0.13 &&
          p.px < W * 0.87 &&
          f > W * 0.1 &&
          f < W * 0.9 &&
          Math.abs(p.px - cx) > 120 &&
          act.every((a) => Math.abs(a - p.px) > 360)
        );
      };
      let c = P.filter(ok);
      const pref = c.filter((p) => (p.px - cx) * side > 0);
      if (pref.length) c = pref;
      if (!c.length) return null;
      side = -side;
      return c[(rnd() * c.length) | 0];
    }
    function start(now: number) {
      const s = S.find((s) => !s.p);
      if (!s) {
        nextAt = now + 0.2;
        return;
      }
      const p = pick();
      if (!p) {
        nextAt = now + 0.3;
        return;
      }
      s.p = p;
      s.d = data[di++ % data.length];
      s.t0 = now;
      s.st = 0;
      s.ly = 0;
      nextAt = now + 2.4;
      p.state = "locked";
      p.el.style.zIndex = 200;
      p.img.style.filter = activeFilter();
      p.img.style.transform = `scaleX(${p.dir}) scale(1.07)`;
    }
    const envelope = (x: number, y: number, rot: number, sc: number) => {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.scale(sc, sc);
      g.globalAlpha = 1;
      g.setLineDash([]);
      g.shadowColor = al(0.55);
      g.shadowBlur = 16;
      g.fillStyle = isDark ? "#18181b" : "#fff";
      g.strokeStyle = COL;
      g.lineWidth = 2;
      g.lineJoin = "round";
      g.beginPath();
      g.roundRect(-15, -10.5, 30, 21, 4);
      g.fill();
      g.shadowBlur = 0;
      g.stroke();
      g.beginPath();
      g.moveTo(-12.5, -7.5);
      g.lineTo(0, 2.5);
      g.lineTo(12.5, -7.5);
      g.stroke();
      g.restore();
    };

    function drawReach(s: any, a: number, now: number, hx: number, hy: number) {
      const p = s.p;
      const P0 = [W / 2, BY];
      const P1 = [
        (P0[0] + hx) / 2,
        Math.min(BY, hy) - (26 + Math.abs(hx - P0[0]) * 0.07),
      ];
      const B = (u: number) => {
        const v = 1 - u;
        return [
          v * v * P0[0] + 2 * v * u * P1[0] + u * u * hx,
          v * v * P0[1] + 2 * v * u * P1[1] + u * u * hy,
        ];
      };
      const seg = (u0: number, u1: number, n: number) => {
        g.beginPath();
        for (let i = 0; i <= n; i++) {
          const q = B(u0 + ((u1 - u0) * i) / n);
          if (i) g.lineTo(q[0], q[1]);
          else g.moveTo(q[0], q[1]);
        }
        g.stroke();
      };
      g.strokeStyle = COL;
      g.lineCap = "round";
      if (a < 3.75) {
        const R = p.w * 0.27;
        const k = Math.min(1, a / 0.5);
        const e = 1 - Math.pow(1 - k, 3);
        g.save();
        g.translate(hx, hy);
        g.rotate(now * 1.2);
        g.globalAlpha = 0.9 * k;
        g.lineWidth = 2;
        g.setLineDash([R * 0.5, R * 0.285]);
        g.beginPath();
        g.arc(0, 0, R * (2.2 - 1.2 * e), 0, 6.2832);
        g.stroke();
        g.restore();
      }
      if (a < 6.2) {
        g.save();
        g.lineWidth = 1.2;
        if (a < 3.75) {
          g.globalAlpha = 0.55;
          g.setLineDash([3, 6]);
          g.lineDashOffset = -now * 24;
          seg(0, Math.min(1, a / 0.6), 28);
        } else {
          g.globalAlpha = 0.35 * Math.min(1, (6.2 - a) / 0.4);
          seg(0, 1, 28);
        }
        g.restore();
      }
      if (a >= 2.9 && a < 3.75) {
        const u = ease((a - 2.9) / 0.85);
        g.save();
        g.shadowColor = al(0.8);
        g.shadowBlur = 14;
        for (let i = 0; i < 14; i++) {
          const u1 = u - (0.46 * i) / 14;
          const u0 = u - (0.46 * (i + 1)) / 14;
          if (u1 <= 0) break;
          const f = 1 - i / 14;
          g.globalAlpha = f * 0.22;
          g.lineWidth = 16 * f;
          seg(Math.max(0, u0), u1, 3);
          g.globalAlpha = f * 0.95;
          g.lineWidth = 6 * f + 1;
          seg(Math.max(0, u0), u1, 3);
        }
        g.restore();
        const q = B(u);
        const q2 = B(Math.min(1, u + 0.02));
        const dx = q2[0] - q[0];
        envelope(
          q[0],
          q[1],
          Math.atan2(q2[1] - q[1], Math.abs(dx) || 1e-6) *
            (dx >= 0 ? 1 : -1) *
            0.6,
          Math.min(1, (a - 2.9) / 0.15),
        );
      }
      if (a >= 3.75 && a < 4.4) {
        const k = (a - 3.75) / 0.65;
        const e = 1 - Math.pow(1 - k, 3);
        g.save();
        g.globalAlpha = 1 - k;
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(hx, hy, p.w * 0.2 + e * p.w * 0.32, 0, 6.2832);
        g.stroke();
        g.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
          const an = (i / 10) * 6.2832 + s.t0;
          const r0 = p.w * 0.3 + e * p.w * 0.22;
          const r1 = r0 + 12 * (1 - k);
          g.beginPath();
          g.moveTo(hx + Math.cos(an) * r0, hy + Math.sin(an) * r0);
          g.lineTo(hx + Math.cos(an) * r1, hy + Math.sin(an) * r1);
          g.stroke();
        }
        g.restore();
      }
      if (a >= 5.3 && a < 6) {
        const u = 1 - ease((a - 5.3) / 0.7);
        g.save();
        for (let i = 0; i < 8; i++) {
          const u0 = u + (0.22 * i) / 8;
          const u1 = u + (0.22 * (i + 1)) / 8;
          if (u0 >= 1) break;
          g.globalAlpha = (1 - i / 8) * 0.7;
          g.lineWidth = 3 * (1 - i / 10);
          seg(u0, Math.min(1, u1), 3);
        }
        const q = B(u);
        g.globalAlpha = 1;
        g.shadowColor = al(0.8);
        g.shadowBlur = 12;
        g.fillStyle = COL;
        g.beginPath();
        g.arc(q[0], q[1], 6, 0, 6.2832);
        g.fill();
        g.shadowBlur = 0;
        g.fillStyle = "#fff";
        g.beginPath();
        g.arc(q[0], q[1], 2.4, 0, 6.2832);
        g.fill();
        g.restore();
      }
    }

    let mx = 0;
    let tmx = 0;
    const onMove = (e: PointerEvent) => {
      tmx = (e.clientX - root.getBoundingClientRect().left) / W - 0.5;
    };
    addEventListener("pointermove", onMove);
    function tick(now: number, dt: number, draw: boolean) {
      mx += (tmx - mx) * Math.min(1, dt * 4);
      for (const p of P) {
        const tv = p.state === "walk" ? 1 : p.state === "locked" ? 0.45 : 0;
        p.v += (tv - p.v) * Math.min(1, dt * 5);
        p.x += p.dir * p.speed * p.v * dt;
        if ((p.x > 111 || p.x < -11) && p.state === "walk") place(p, false);
        const s = Math.sin(now * Math.PI * p.f + p.ph);
        p.bob = -Math.abs(s) * (1.5 + 2.5 * p.depth) * p.v;
        p.px = (p.x / 100) * W - mx * p.depth * W * 0.02;
        if (draw)
          p.pe.style.transform = `translate3d(${(p.px - p.w / 2).toFixed(1)}px,${(-p.h / 2 + p.bob).toFixed(1)}px,0) rotate(${(s * 0.7 * p.v).toFixed(2)}deg)`;
      }
      if (now >= nextAt) start(now);
      if (draw) g.clearRect(0, 0, W, H);
      for (const s of S) {
        if (!s.p) continue;
        const a = now - s.t0;
        const p = s.p;
        const d = s.d;
        if (s.st < 1 && a >= 0.9) {
          s.st = 1;
          s.box.className = "tbox";
          s.box.innerHTML = `<span class="tg ${d.tc}">${d.tag}</span>${d.signal}`;
          pop(s.box, true);
        }
        if (s.st < 2 && a >= 1.8) {
          s.st = 2;
          comp = { d, t0: now, n: -1 };
          clab.textContent = d.lab;
          ctxt.textContent = "";
          pop(cbox, true);
        }
        if (s.st < 3 && a >= 2.9) {
          s.st = 3;
          if (comp && comp.d === d) {
            pop(cbox, false);
            comp = null;
          }
          bump(1.16);
          hit("p1");
        }
        if (s.st < 4 && a >= 3.75) {
          s.st = 4;
          p.state = "read";
          p.reached = true;
          p.img.style.filter = `${activeFilter()} drop-shadow(0 0 14px ${al(0.6)})`;
          hop(p);
        }
        if (s.st < 5 && a >= 4.45) {
          s.st = 5;
          flip(s);
          hit("p2");
        }
        if (s.st < 6 && a >= 6) {
          s.st = 6;
          bump(1.1);
          p.el.classList.add("done");
        }
        if (s.st < 7 && a >= 6.7) {
          s.st = 7;
          pop(s.box, false);
          p.state = "walk";
          p.el.style.zIndex = p.t | 0;
          p.img.style.transform = `scaleX(${p.dir})`;
          p.img.style.filter = `${activeFilter()} drop-shadow(0 0 8px ${al(0.45)})`;
        }
        if (a >= 7.1) {
          s.p = null;
          continue;
        }
        if (draw) {
          const [hx, hy] = head(p);
          s.hx = hx;
          s.ty = hy - p.h * 0.21 - 14;
          let lift = 0;
          for (const o of S)
            if (
              o !== s &&
              o.p &&
              o.t0 < s.t0 &&
              Math.abs(o.hx - hx) < 350 &&
              Math.abs(o.ty - s.ty) < 46
            )
              lift = -46;
          s.ly += (lift - s.ly) * Math.min(1, dt * 8);
          s.tip.style.transform = `translate(${hx.toFixed(1)}px,${(s.ty + s.ly).toFixed(1)}px)`;
          drawReach(s, a, now, hx, hy);
        }
      }
      if (comp) {
        const L = comp.d.line;
        const n = Math.ceil(Math.min(1, (now - comp.t0) / 0.8) * L.length);
        if (n !== comp.n) {
          comp.n = n;
          ctxt.textContent = L.slice(0, n);
        }
      }
    }

    let raf = 0;
    if (frozen) {
      let i = 0;
      for (; i < 1500; i++) {
        tick(i / 60, 1 / 60, false);
        if (
          i > 420 &&
          S.filter((s) => s.p).length > 1 &&
          S.some((s) => s.p && i / 60 - s.t0 > 3.32 && i / 60 - s.t0 < 3.4)
        )
          break;
      }
      tick(i / 60, 0, true);
      $(".p1")?.classList.add("lit");
    } else {
      animate(
        root.querySelectorAll("h1 .w"),
        { opacity: [0, 1], y: [28, 0], filter: ["blur(10px)", "blur(0px)"] },
        { duration: 0.9, ease: [0.2, 0.7, 0.2, 1], delay: stagger(0.08) },
      );
      animate(
        root.querySelectorAll(".kick,.lead,.ctas"),
        { opacity: [0, 1], y: [16, 0] },
        { duration: 0.8, ease: [0.2, 0.7, 0.2, 1], delay: stagger(0.1, { startDelay: 0.25 }) },
      );
      animate(
        btile,
        { scale: [0, 1] },
        { type: "spring", stiffness: 300, damping: 16, delay: 0.6 },
      );
      animate(crowd, { opacity: [0, 1] }, { duration: 0.9 });
      let last = performance.now();
      let now = 0;
      const loop = (ms: number) => {
        const dt = Math.min(0.25, Math.max(0, (ms - last) / 1000));
        last = ms;
        now += dt;
        tick(now, dt, true);
        raf = requestAnimationFrame(loop);
      };
      loop(last);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener("pointermove", onMove);
      S.forEach((s) => s.tip.remove());
      crowd.innerHTML = "";
    };
  }, [data, theme]);

  return (
    <div
      ref={ref}
      className={`rch ${theme === "dark" ? "rch-dark" : ""} ${className}`}
    >
      <style>{CSS}</style>
      <div className="bg" aria-hidden="true">
        <i className="b1" />
        <i className="b2" />
        <i className="b3" />
        <i className="b4" />
        <div className="dome" />
        <svg className="grain">
          <filter id="rch-n">
            <feTurbulence
              type="fractalNoise"
              baseFrequency=".8"
              numOctaves={2}
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#rch-n)" />
        </svg>
      </div>

      <main className="hero">
        <span className="kick">
          <i />
          Byte-Compatible Distributed Git · AI · Live Collaboration
        </span>
        <h1>
          <span className="ph p1">
            <span className="w">YOUR</span> <span className="w">CODE</span>{" "}
            <span className="w">DESERVES</span> <span className="w">A</span>
          </span>{" "}
          <span className="ph p2">
            <em>
              <span className="w">WORLD-CLASS</span>
            </em>
          </span>{" "}
          <span className="w">DISTRIBUTED</span>{" "}
          <span className="w">GIT</span>{" "}
          <span className="w">PLATFORM.</span>
        </h1>
        <p className="lead">
          {brand} unifies byte-compatible Git repositories, AI code reviews,
          collaborative whiteboards, and WebRTC engineering calls in one
          high-speed workspace.
        </p>

        {/* Minimalist Terminal Pill with Windows & Linux tabs */}
        <div className="mt-4 flex flex-col items-center gap-2 select-none max-w-[94vw] sm:max-w-none mx-auto">
          <div className="flex items-center p-0.5 rounded-lg bg-neutral-200/70 dark:bg-neutral-800/70 border border-neutral-300/60 dark:border-neutral-700/60 text-[11px] font-medium backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setOs("win")}
              className={`px-3 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                os === "win"
                  ? "bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white font-semibold shadow-2xs"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white"
              }`}
            >
              <Terminal className="w-3 h-3 text-neutral-500" />
              <span>Windows (PowerShell)</span>
            </button>
            <button
              type="button"
              onClick={() => setOs("linux")}
              className={`px-3 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                os === "linux"
                  ? "bg-white dark:bg-neutral-900 text-neutral-950 dark:text-white font-semibold shadow-2xs"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white"
              }`}
            >
              <Command className="w-3 h-3 text-neutral-500" />
              <span>Linux &amp; macOS (curl)</span>
            </button>
          </div>

          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/90 dark:bg-neutral-900/90 border border-neutral-200 dark:border-neutral-800 text-xs font-mono text-neutral-800 dark:text-neutral-200 shadow-xs max-w-[92vw] sm:max-w-none overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <span className="text-neutral-400 font-bold shrink-0">&gt;_</span>
            <span className="whitespace-nowrap font-medium">{activeCmd}</span>
            <button
              type="button"
              onClick={copyCommand}
              className="ml-1 p-1 hover:text-neutral-950 dark:hover:text-white text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-md transition-all cursor-pointer shrink-0"
              title="Copy command"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-500 dark:text-[#b8ff3c]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Previous Sign Up & Sign In Action Buttons */}
        <div className="ctas mx-auto w-full max-w-[340px] sm:max-w-md flex flex-row items-center justify-center gap-3 sm:gap-4">
          <AntiMetalButton
            onClick={onSignUp}
            className="w-1/2 sm:w-44 !h-11 !rounded-xl text-xs sm:text-sm font-bold shadow-lg cursor-pointer"
            accentFrom="#c8ff29"
            accentTo="#b8ff3c"
            label="Sign Up"
          />

          <LiquidButton
            size="lg"
            onClick={onSignIn}
            className="w-1/2 sm:w-44 !h-11 !rounded-xl font-bold text-xs sm:text-sm text-neutral-900 dark:text-white bg-white/85 dark:bg-neutral-900/85 hover:bg-white dark:hover:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 shadow-md backdrop-blur-md transition-all hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
          >
            <LogIn className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-neutral-700 dark:text-neutral-300" />
            <span>Sign In</span>
          </LiquidButton>
        </div>
      </main>

      <div className="crowd" aria-hidden="true" />
      <canvas className="fx" aria-hidden="true" />
      <div className="beacon" aria-hidden="true">
        <div className="btile">
          <img src="/logo.svg" alt="mygit" />
        </div>
      </div>
      <div className="compose" aria-hidden="true">
        <div className="cen">
          <div className="cbox">
            <span className="lab" />
            <span className="txt" />
            <i className="caret" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default ColdEmailCrowdHero;
