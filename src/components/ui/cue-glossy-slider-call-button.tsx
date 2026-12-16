"use client";

import React from "react";
import { UserPlus } from "lucide-react";

type Props = {
  label?: string;
  onClick?: () => void;
  className?: string;
};

export default function BookCallButton({
  label = "Sign Up",
  onClick,
  className = "",
}: Props) {
  return (
    <>
      <style>{`
        .cue-signup-btn {
          position: relative;
          width: 100%;
          max-width: 148px;
          min-width: 0;
          height: 38px;
          background: #101010;
          border: 1.5px solid #333333;
          border-radius: 999px;
          cursor: pointer;
          display: flex;
          align-items: center;
          box-shadow:
            inset 0 2px 5px rgba(0, 0, 0, 0.8),
            inset 0 1px 1px rgba(255, 255, 255, 0.14),
            0 8px 18px rgba(0, 0, 0, 0.25);
          overflow: hidden;
          -webkit-tap-highlight-color: transparent;
          font-family: Geist, Inter, sans-serif;
          padding: 0;
        }

        .cue-signup-btn .slider {
          position: absolute;
          left: 3px;
          top: 3px;
          bottom: 3px;
          width: 40px;
          background: linear-gradient(180deg, #c8ff29, #84cc16);
          border-radius: 999px;
          transition: width 0.55s cubic-bezier(0.22, 1, 0.36, 1);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 2;
          box-shadow:
            inset 0 2px 4px rgba(255, 255, 255, 0.6),
            inset 0 -2px 4px rgba(0, 0, 0, 0.25),
            0 3px 10px rgba(0, 0, 0, 0.3);
        }
        .cue-signup-btn:hover .slider {
          width: calc(100% - 6px);
        }

        .cue-signup-btn .icon-arrow {
          position: absolute;
          width: 16px;
          height: 16px;
          color: #111;
          opacity: 1;
          transform: translateX(0);
          transition: opacity 0.35s ease, transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .cue-signup-btn:hover .icon-arrow {
          opacity: 0;
          transform: translateX(24px);
        }

        .cue-signup-btn .icon-action {
          position: absolute;
          width: 15px;
          height: 15px;
          color: #111;
          opacity: 0;
          transform: translateX(-24px) scale(0.75);
          transition: opacity 0.4s ease 0.08s, transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .cue-signup-btn:hover .icon-action {
          opacity: 1;
          transform: translateX(0) scale(1);
        }

        .cue-signup-btn .text {
          position: absolute;
          left: 54px;
          color: #ffffff;
          font-size: 12.5px;
          font-weight: 600;
          letter-spacing: -0.01em;
          transition: opacity 0.3s ease, transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
          z-index: 1;
          white-space: nowrap;
        }
        .cue-signup-btn:hover .text {
          opacity: 0;
          transform: translateX(-10px);
        }

        @media (max-width: 640px) {
          .cue-signup-btn .slider { width: 34px; }
          .cue-signup-btn .text { left: 46px; font-size: 12px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .cue-signup-btn *, .cue-signup-btn .slider { transition: none !important; }
        }
      `}</style>

      <button
        type="button"
        onClick={onClick}
        className={`cue-signup-btn ${className}`}
      >
        <span className="slider" aria-hidden="true">
          <svg className="icon-arrow" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="6" cy="12" r="1.5" />
            <circle cx="10" cy="12" r="1.5" />
            <circle cx="14" cy="12" r="1.5" />
            <circle cx="18" cy="12" r="1.5" />
            <circle cx="14" cy="8" r="1.5" />
            <circle cx="10" cy="4" r="1.5" />
            <circle cx="14" cy="16" r="1.5" />
            <circle cx="10" cy="20" r="1.5" />
          </svg>
          <UserPlus className="icon-action" />
        </span>
        <span className="text">{label}</span>
      </button>
    </>
  );
}
