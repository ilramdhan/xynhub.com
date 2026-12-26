import "server-only";
import { apiFetch } from "./client";
import type { LeadInput, WaitlistInput } from "./generated";
import { zCreateLeadResponse, zCreateWaitlistEntryResponse } from "./generated/zod.gen";

// Reuse the idempotency key when the visitor submits the same form again.

export const createLead = async (body: LeadInput, idempotencyKey: string, requestId?: string) =>
  (await apiFetch("/leads", zCreateLeadResponse, { post: { body, idempotencyKey }, requestId }))
    .data;

export const createWaitlistEntry = async (
  body: WaitlistInput,
  idempotencyKey: string,
  requestId?: string,
) =>
  (
    await apiFetch("/waitlist-entries", zCreateWaitlistEntryResponse, {
      post: { body, idempotencyKey },
      requestId,
    })
  ).data;
