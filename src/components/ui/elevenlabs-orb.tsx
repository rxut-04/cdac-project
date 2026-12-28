"use client";
import React from "react";
import { ThinkingOrb, type ThinkingOrbVariant } from "@/components/ui/orb-thinking";
import { useVoiceAgent } from "@/context/VoiceAgentContext";

export interface ElevenLabsOrbProps {
  className?: string;
}

export function ElevenLabsOrb({ className = "" }: ElevenLabsOrbProps) {
  const {
    isActivated,
    startSession,
    stopSession,
    currentState,
    stateLabel,
    errorMessage,
    isSpeaking,
    audioLevel,
  } = useVoiceAgent();

  const label = errorMessage || stateLabel;

  const variant: ThinkingOrbVariant = !isActivated
    ? "breathing"
    : isSpeaking || currentState === "speaking"
      ? "composing"
      : currentState === "searching"
        ? "searching"
        : currentState === "thinking"
          ? "working"
          : "listening";

  const speed = !isActivated
    ? 0.9
    : isSpeaking
      ? 1.2 + Math.min(1.2, audioLevel * 1.2)
      : 1.05 + Math.min(0.8, audioLevel * 0.8);

  const handleClick = () => {
    if (isActivated) {
      void stopSession();
    } else {
      void startSession();
    }
  };

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {label && (
        <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400 whitespace-nowrap">
          {label}
        </span>
      )}

      <div
        role="button"
        tabIndex={0}
        onClick={handleClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleClick();
          }
        }}
        title={
          isActivated
            ? isSpeaking
              ? "Assistant is speaking (Click to end)"
              : "Listening to your voice (Click to end)"
            : "Click to talk with mygit AI"
        }
        aria-label={label ? `Voice assistant: ${label}` : "Start voice conversation"}
        className="relative flex items-center justify-center rounded-full shrink-0 cursor-pointer transition-transform hover:scale-105 active:scale-95 ring-1 ring-neutral-300/60 dark:ring-neutral-700/70 bg-neutral-900/5 dark:bg-white/5"
      >
        <ThinkingOrb
          variant={variant}
          surface="auto"
          size={36}
          scale={0.84}
          speed={speed}
          playback="play"
        />
      </div>
    </div>
  );
}
