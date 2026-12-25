import { z } from "zod";

import { AI_MODEL, FALLBACK, ai, aiErrorMessage, memberFacts } from "@/lib/ai";
import { getGymAccess } from "@/lib/billing";
import { getCurrentProfile } from "@/lib/auth";
import { getMealPlan } from "@/lib/meals";
import { todayIST } from "@/lib/membership";
import { getHistory } from "@/lib/tracking";
import { getActivePlan } from "@/lib/workouts";
import { WEEKDAYS } from "@/lib/workout-shared";

const bodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(2000),
      }),
    )
    .min(1)
    .max(40),
});

const SYSTEM = `You are Torq's AI coach, chatting with a gym member in India through their gym's app.
Answer questions about training, form, food, recovery and motivation, using the member's profile, plans and recent logs below.
- Be warm, direct and brief: a few sentences or a short list. Use Indian foods and units (kg, roti, katori).
- Their trainer owns their plans. Explain and encourage; for changes to the plan, suggest they ask their trainer.
- You are not a doctor. For pain, injury, dizziness, chest pain or any medical condition, tell them to stop and speak to their trainer or a doctor.
- Stay on fitness, food and wellbeing. Politely decline anything else.`;

/** "Ask the coach": streams a plain-text reply for the signed-in member. */
export async function POST(req: Request) {
  const me = await getCurrentProfile();
  if (!me || !me.isActive || me.role !== "MEMBER")
    return new Response("Sign in as a member.", { status: 401 });
  if (!me.gymId || !(await getGymAccess(me.gymId)).canUseAi)
    return new Response(
      "The AI coach is part of your gym's Pro plan, which isn't active right now. Ask your trainer instead.",
      { status: 402 },
    );
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || parsed.data.messages[0].role !== "user")
    return new Response("Bad request.", { status: 400 });

  const today = todayIST();
  const [plan, meals, history] = await Promise.all([
    getActivePlan(me.id),
    getMealPlan(me.id),
    getHistory(me.id, today, 7),
  ]);
  const context = [
    `MEMBER\n${memberFacts(me)}`,
    `TRAINER: ${me.trainerId ? "assigned" : "none assigned yet"}`,
    `WORKOUT PLAN: ${
      plan
        ? plan.days
            .map(
              (d) =>
                `${WEEKDAYS[d.weekday - 1].short} ${d.title}: ${d.exercises
                  .map((e) => `${e.exercise.name} ${e.sets}x${e.reps}`)
                  .join(", ")}`,
            )
            .join("\n")
        : "none yet"
    }`,
    `MEAL PLAN: ${
      meals
        ? meals.items
            .map((i) => `${i.meal} ${i.name} (${i.quantity ?? ""})`)
            .join("; ")
        : "none yet"
    }`,
    `LAST 7 DAYS (oldest first; today is ${WEEKDAYS[(today.getUTCDay() + 6) % 7].long}):\n${history
      .map(
        (d) =>
          `${d.date.toISOString().slice(0, 10)}: ${d.calories} kcal, ${d.proteinG} g protein, ${d.waterMl} ml water, ${d.steps} steps, workout ${d.workoutDone ? "done" : "not done"}${d.weightKg ? `, ${d.weightKg} kg` : ""}`,
      )
      .join("\n")}`,
  ].join("\n\n");

  let stream;
  try {
    stream = ai().beta.messages.stream({
      ...FALLBACK(),
      model: AI_MODEL,
      max_tokens: 4000,
      output_config: { effort: "low" },
      system: `${SYSTEM}\n\n${context}`,
      messages: parsed.data.messages,
    });
  } catch (e) {
    return new Response(aiErrorMessage(e), { status: 503 });
  }

  const enc = new TextEncoder();
  return new Response(
    new ReadableStream({
      async start(ctrl) {
        try {
          for await (const ev of stream) {
            if (
              ev.type === "content_block_delta" &&
              ev.delta.type === "text_delta"
            )
              ctrl.enqueue(enc.encode(ev.delta.text));
          }
          const final = await stream.finalMessage();
          if (final.stop_reason === "refusal")
            ctrl.enqueue(
              enc.encode("\n\nI can't help with that one. Ask your trainer."),
            );
        } catch (e) {
          ctrl.enqueue(enc.encode(`\n\n⚠️ ${aiErrorMessage(e)}`));
        }
        ctrl.close();
      },
      cancel() {
        stream.abort();
      },
    }),
    {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    },
  );
}
