import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import type { Profile } from "@prisma/client";

import { effectiveGoals } from "@/lib/goals";
import { DIET_LABELS, GENDER_LABELS, GOAL_LABELS } from "@/lib/labels";

export const AI_MODEL = "claude-opus-5-6";
// Re-runs a refused request on a suitable model, inside the same call.
export const FALLBACK = () => ({
  betas: ["server-side-fallback-2026-07-01"],
  fallbacks: "default" as const,
});

let client: Anthropic | null = null;
/** Reads ANTHROPIC_API_KEY (or an `ant auth login` profile). Throws if neither exists. */
export const ai = () => (client ??= new Anthropic());

/** A user-facing message for any AI failure. Never leaks internals. */
export function aiErrorMessage(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError)
    return "AI Coach isn't set up: the API key is invalid.";
  if (e instanceof Anthropic.RateLimitError)
    return "AI Coach is busy. Try again in a minute.";
  if (e instanceof Anthropic.APIError)
    return "AI Coach couldn't answer right now. Try again.";
  if (e instanceof Anthropic.AnthropicError)
    return "AI Coach isn't set up yet: add ANTHROPIC_API_KEY to .env.";
  console.error("AI Coach:", e);
  return "AI Coach couldn't answer right now. Try again.";
}

const ageOf = (dob: Date | null) =>
  dob
    ? Math.floor((Date.now() - dob.getTime()) / (365.25 * 24 * 3600 * 1000))
    : null;

/** The member facts every AI prompt starts from. Facts only, no instructions. */
export function memberFacts(
  p: Pick<
    Profile,
    | "fullName"
    | "gender"
    | "dateOfBirth"
    | "heightCm"
    | "weightKg"
    | "goal"
    | "dietPreference"
    | "healthNotes"
    | "calorieGoal"
    | "proteinGoalG"
    | "waterGoalMl"
    | "stepGoal"
  >,
): string {
  const g = effectiveGoals(p);
  const age = ageOf(p.dateOfBirth);
  return [
    `Name: ${p.fullName.split(" ")[0]}`,
    p.gender && `Gender: ${GENDER_LABELS[p.gender]}`,
    age && `Age: ${age}`,
    p.heightCm && `Height: ${p.heightCm} cm`,
    p.weightKg && `Weight: ${p.weightKg} kg`,
    `Goal: ${p.goal ? GOAL_LABELS[p.goal] : "general fitness"}`,
    `Diet: ${p.dietPreference ? DIET_LABELS[p.dietPreference] : "not specified"}`,
    `Injuries / health notes: ${p.healthNotes?.trim() || "none reported"}`,
    `Daily targets: ${g.calories} kcal, ${g.proteinG} g protein, ${g.waterMl} ml water, ${g.steps} steps`,
  ]
    .filter(Boolean)
    .join("\n");
}
