// What the forms check before they send. Safe on both sides: `zod/mini` and no server code.
// The contract stays docs/api/openapi.yaml, lead-schema.test.ts keeps the two together.
import * as z from "zod/mini";
import { BUDGETS, PRODUCTS, SERVICES } from "./lead-schema-values";

const text = (min: number, max: number) => z.string().check(z.minLength(min), z.maxLength(max));
const email = z.email().check(z.maxLength(254));
const locale = z.enum(["id", "en"]);
const consent = z.literal(true);

const leadShape = {
  name: text(2, 100),
  email,
  company: z.optional(z.string().check(z.maxLength(120))),
  phone: z.optional(z.string().check(z.regex(/^\+[1-9][0-9]{7,14}$/))),
  service: z.enum(SERVICES),
  budget: z.optional(z.enum(BUDGETS)),
  message: text(20, 4000),
  locale,
  consent,
};
const waitlistShape = { email, product: z.enum(PRODUCTS), locale, consent };

export const leadSchema = z.object(leadShape);
export const waitlistSchema = z.object(waitlistShape);
export const shapes: Record<"leads" | "waitlist", Record<string, z.ZodMiniType>> = {
  leads: leadShape,
  waitlist: waitlistShape,
};
