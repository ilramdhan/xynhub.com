import { zCreateWaitlistEntryBody } from "@/server/api/generated/zod.gen";
import { createWaitlistEntry } from "@/server/api/leads";
import { submitHandler } from "@/server/submit";

export const POST = submitHandler("waitlist", zCreateWaitlistEntryBody, createWaitlistEntry);
