import { zCreateLeadBody } from "@/server/api/generated/zod.gen";
import { createLead } from "@/server/api/leads";
import { submitHandler } from "@/server/submit";

export const POST = submitHandler("leads", zCreateLeadBody, createLead);
