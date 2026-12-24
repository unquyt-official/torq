import type { MealType } from "@prisma/client";

/**
 * Common Indian foods with APPROXIMATE values per typical serving, for quick
 * logging. A full food database arrives with the meal planner (Phase 4).
 */
export type FoodPreset = {
  name: string;
  serving: string;
  calories: number;
  proteinG: number;
  emoji: string;
};

export const FOOD_PRESETS: FoodPreset[] = [
  {
    name: "Roti / chapati",
    serving: "1 roti",
    calories: 120,
    proteinG: 3,
    emoji: "🫓",
  },
  {
    name: "Paratha",
    serving: "1 plain",
    calories: 220,
    proteinG: 5,
    emoji: "🫓",
  },
  {
    name: "Rice (cooked)",
    serving: "1 cup",
    calories: 200,
    proteinG: 4,
    emoji: "🍚",
  },
  { name: "Dal", serving: "1 katori", calories: 150, proteinG: 9, emoji: "🥣" },
  {
    name: "Rajma / chole",
    serving: "1 katori",
    calories: 200,
    proteinG: 10,
    emoji: "🥣",
  },
  {
    name: "Mixed sabzi",
    serving: "1 katori",
    calories: 120,
    proteinG: 3,
    emoji: "🥗",
  },
  {
    name: "Paneer",
    serving: "100 g",
    calories: 265,
    proteinG: 18,
    emoji: "🧀",
  },
  {
    name: "Curd / dahi",
    serving: "1 katori",
    calories: 100,
    proteinG: 6,
    emoji: "🥛",
  },
  { name: "Milk", serving: "1 glass", calories: 150, proteinG: 8, emoji: "🥛" },
  {
    name: "Boiled egg",
    serving: "1 egg",
    calories: 78,
    proteinG: 6,
    emoji: "🥚",
  },
  {
    name: "Omelette",
    serving: "2 eggs",
    calories: 190,
    proteinG: 13,
    emoji: "🍳",
  },
  {
    name: "Chicken breast",
    serving: "100 g",
    calories: 165,
    proteinG: 31,
    emoji: "🍗",
  },
  {
    name: "Chicken curry",
    serving: "1 katori",
    calories: 250,
    proteinG: 20,
    emoji: "🍛",
  },
  {
    name: "Fish curry",
    serving: "1 katori",
    calories: 220,
    proteinG: 22,
    emoji: "🐟",
  },
  { name: "Idli", serving: "2 idlis", calories: 120, proteinG: 4, emoji: "⚪" },
  { name: "Dosa", serving: "1 plain", calories: 170, proteinG: 4, emoji: "🥞" },
  { name: "Poha", serving: "1 plate", calories: 250, proteinG: 5, emoji: "🍽️" },
  { name: "Upma", serving: "1 plate", calories: 250, proteinG: 6, emoji: "🍽️" },
  {
    name: "Oats",
    serving: "40 g dry",
    calories: 150,
    proteinG: 5,
    emoji: "🥣",
  },
  {
    name: "Sprouts salad",
    serving: "1 bowl",
    calories: 120,
    proteinG: 8,
    emoji: "🌱",
  },
  {
    name: "Biryani",
    serving: "1 plate",
    calories: 450,
    proteinG: 15,
    emoji: "🍛",
  },
  {
    name: "Whey protein",
    serving: "1 scoop",
    calories: 120,
    proteinG: 24,
    emoji: "💪",
  },
  {
    name: "Banana",
    serving: "1 medium",
    calories: 105,
    proteinG: 1,
    emoji: "🍌",
  },
  {
    name: "Apple",
    serving: "1 medium",
    calories: 95,
    proteinG: 0.5,
    emoji: "🍎",
  },
  {
    name: "Almonds",
    serving: "10 pieces",
    calories: 70,
    proteinG: 2.5,
    emoji: "🌰",
  },
  {
    name: "Peanut butter",
    serving: "1 tbsp",
    calories: 95,
    proteinG: 4,
    emoji: "🥜",
  },
  {
    name: "Chai with sugar",
    serving: "1 cup",
    calories: 70,
    proteinG: 2,
    emoji: "☕",
  },
  {
    name: "Samosa",
    serving: "1 piece",
    calories: 260,
    proteinG: 4,
    emoji: "🥟",
  },
];

export const MEALS: { value: MealType; label: string; emoji: string }[] = [
  { value: "BREAKFAST", label: "Breakfast", emoji: "🌅" },
  { value: "LUNCH", label: "Lunch", emoji: "☀️" },
  { value: "SNACK", label: "Snacks", emoji: "🍎" },
  { value: "DINNER", label: "Dinner", emoji: "🌙" },
];

/** A sensible default meal for the current time of day in India. */
export function mealForNow(): MealType {
  const hour = Number(
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      hourCycle: "h23",
    }).format(new Date()),
  );
  if (hour < 11) return "BREAKFAST";
  if (hour < 16) return "LUNCH";
  if (hour < 19) return "SNACK";
  return "DINNER";
}
