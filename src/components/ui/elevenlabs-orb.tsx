"use client";
import React from "react";
import { Shdr26 } from "@/components/ui/shdr-26";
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

  const orbState: "idle" | "thinking" | "speaking" = !isActivated
    ? "idle"
    : currentState === "speaking"
      ? "speaking"
      : currentState === "searching" || currentState === "thinking"
        ? "thinking"
        : "thinking";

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
        className="relative flex items-center justify-center rounded-full shrink-0 cursor-pointer transition-transform hover:scale-105 active:scale-95 text-neutral-400 dark:text-neutral-500"
      >
        <Shdr26
          size={36}
          state={orbState}
          params={{ speed: orbState === "speaking" ? 0.8 : orbState === "thinking" ? 0.6 : 0.4 }}
          colors={{ deep: "#111a2e" }}
          stateColors={{
            idle: { deep: "#111a2e" },
            thinking: { deep: "#111a2e" },
            speaking: { deep: "#111a2e" },
          }}
          statePresets={{
            idle: { speed: 0.4 },
            thinking: { speed: 0.6 },
            speaking: { speed: 0.8 },
          }}
          stateVolumes={{
            idle: { input: 0, output: 0.2 },
            thinking: { input: 0.1, output: 0.45 },
            speaking: { input: 0.2, output: 0.8 },
          }}
          volumes={{
            input: isActivated && !isSpeaking ? audioLevel : 0,
            output: isActivated && isSpeaking ? audioLevel : 0.2,
          }}
          wrapper="ring"
          wrapperColor="currentColor"
          paused={false}
          pauseOffscreen
          maxDpr={1.5}
          ariaLabel="Assistant status"
        />
      </div>
    </div>
  );
}
