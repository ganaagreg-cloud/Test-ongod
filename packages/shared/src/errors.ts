import { z } from 'zod';

/** Error codes the API can return. Clients switch on these, never on messages. */
export const errorCodes = [
  'NOT_FOUND',
  'VALIDATION_ERROR',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'RATE_LIMITED',
  'BAD_REQUEST',
  'SERVICE_UNAVAILABLE',
  'INTERNAL',
  // Auth (SPEC A, B, H)
  'INVALID_CREDENTIALS',
  'EMAIL_TAKEN',
  'USERNAME_TAKEN',
  'CODE_INVALID',
  'CODE_EXPIRED',
  'CODE_ATTEMPTS_EXCEEDED',
  'RESEND_COOLDOWN',
  'DEVICE_LIMIT',
  'ACCOUNT_DISABLED',
  // Social login (SPEC C)
  'LINK_REQUIRED',
  'PROFILE_INCOMPLETE',
  'SOCIAL_TOKEN_INVALID',
  'SOCIAL_EMAIL_REQUIRED',
  'IDENTITY_TAKEN',
  'LAST_LOGIN_METHOD',
  // Playback (SPEC G)
  'NO_ACCESS',
  'DEVICE_NOT_REGISTERED',
  'MEDIA_NOT_READY',
  // Subscriptions (SPEC D)
  'EMAIL_NOT_VERIFIED',
  'OPEN_SUBSCRIPTION_EXISTS',
  'SUBSCRIPTION_STATE',
  // Plans (SPEC K, ADR-0059)
  'PLAN_NAME_TAKEN',
  'PLAN_IN_USE',
  'LAST_ACTIVE_PLAN',
  'PLAN_CHANGED',
  // Gifts (SPEC J, ADR-0060)
  'GIFT_NOT_REDEEMABLE',
  'GIFT_LIMIT',
  'GIFT_STATE',
  // Comments (SPEC L, ADR-0061)
  'COMMENT_REJECTED',
  'COMMENT_FORBIDDEN',
  'COMMENT_STATE',
  // Content (SPEC G)
  'SLUG_TAKEN',
  'CATEGORY_NOT_EMPTY',
  'NOT_READY_TO_PUBLISH',
  'EPISODE_STATE',
  'COVER_INVALID',
  'COVER_TOO_LARGE',
  'UPLOAD_REJECTED',
  'SITE_TEXT_TOO_LONG',
  'ANNOUNCEMENT_ENDED',
] as const;

export const errorCodeSchema = z.enum(errorCodes);
export type ErrorCode = z.infer<typeof errorCodeSchema>;

/** Every API error response has this shape: { error: { code, message } }. */
export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    /** Extra data for a few codes, e.g. the device list for DEVICE_LIMIT. */
    details: z.unknown().optional(),
  }),
});

export type ErrorResponse = z.infer<typeof errorResponseSchema>;
