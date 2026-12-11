"use client";

import { useId } from "react";
import type { ExperiencePreset } from "./contracts";
import { ChoiceGroup } from "@/ui/primitives";

/** Controlled preview for onboarding and Settings. Never enables AI or collection. */
export function ExperiencePreview({
  value,
  onChange,
}: {
  value: ExperiencePreset;
  onChange: (preset: ExperiencePreset) => void;
}) {
  const id = useId();
  return (
    <div className="fz-stack">
      <ChoiceGroup
        legend="How should your river feel?"
        name={`experience-${id}`}
        value={value}
        onChange={onChange}
        options={[
          { value: "quiet", label: "Quiet" },
          { value: "balanced", label: "Balanced" },
          { value: "expressive", label: "Expressive" },
        ]}
      />
      <div className="fz-experience-preview" data-preset={value} aria-hidden="true">
        <svg viewBox="0 0 480 140" fill="none">
          <path d="M0 0h480v140H0z" fill="var(--eddy)" />
          <path d="M138 0c-65 54 117 57 32 140h192c70-81-105-81-43-140" fill="var(--river-wash)" />
          <path d="M215 0c-65 50 119 66 38 140" stroke="var(--river)" strokeWidth="2" />
          <path d="M245 54c20-6 30-2 35 1-11 13-26 18-35-1Z" fill="var(--moss)" />
          <ellipse cx="276" cy="108" rx="10" ry="6" fill="var(--pebble)" />
          <path
            d="m97 104-5-25m5 25 6-34m272-21-4-23m4 23 9-30"
            stroke="var(--moss)"
            strokeWidth="3"
          />
        </svg>
      </div>
      <p className="fz-muted">
        {value === "quiet"
          ? "A still river and a clear next step."
          : value === "balanced"
            ? "Gentle river movement and subtle feedback."
            : "A richer river scene with more movement and detail."}{" "}
        Sound and AI are separate choices. Your device’s reduced-motion setting always applies.
      </p>
    </div>
  );
}
