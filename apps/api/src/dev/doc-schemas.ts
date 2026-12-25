// DEV ONLY (see dev/docs.ts). What /docs shows for each route: the zod schemas from
// packages/shared. The routes themselves validate with zod inside the handler, so nothing
// here changes how the API behaves; a test fails when a route has no entry.
import {
  adminSiteContentResponseSchema,
  saveAnnouncementRequestSchema,
  saveAppVersionsRequestSchema,
  saveContactsRequestSchema,
  saveSiteTextRequestSchema,
  siteContentResponseSchema,
  opsResponseSchema,
  renewalResponseSchema,
  renewalsResponseSchema,
  createRenewalRequestSchema,
  updateRenewalRequestSchema,
  adminCommentsPageSchema,
  blockedUsersResponseSchema,
  commentResponseSchema,
  commentsPageSchema,
  createCommentRequestSchema,
  listAdminCommentsQuerySchema,
  listCommentsQuerySchema,
  muteUserResponseSchema,
  reportCommentRequestSchema,
  updateCommentRequestSchema,
  adminGiftResponseSchema,
  adminGiftsPageSchema,
  issueGiftRequestSchema,
  createGiftRequestSchema,
  giftResponseSchema,
  giftsResponseSchema,
  notificationsResponseSchema,
  listGiftsQuerySchema,
  redeemGiftRequestSchema,
  redeemGiftResponseSchema,
  voidGiftRequestSchema,
  adminPlanResponseSchema,
  adminPlansResponseSchema,
  createPlanRequestSchema,
  updatePlanRequestSchema,
  adminCategoriesResponseSchema,
  adminCategoryResponseSchema,
  adminPlaylistDetailResponseSchema,
  adminPlaylistListResponseSchema,
  adminSeriesDetailResponseSchema,
  adminSeriesListResponseSchema,
  createPlaylistRequestSchema,
  createSeriesRequestSchema,
  playlistItemsRequestSchema,
  reorderHomeRequestSchema,
  reorderPlaylistRequestSchema,
  updatePlaylistRequestSchema,
  reorderSeriesRequestSchema,
  updateSeriesRequestSchema,
  adminTagResponseSchema,
  adminTagsResponseSchema,
  createTagRequestSchema,
  updateTagRequestSchema,
  adminEpisodeResponseSchema,
  adminEpisodesPageSchema,
  createCategoryRequestSchema,
  createEpisodeRequestSchema,
  historyResponseSchema,
  bulkRequestSchema,
  bulkResponseSchema,
  listAdminEpisodesQuerySchema,
  previewResponseSchema,
  reorderCategoriesRequestSchema,
  scheduleRequestSchema,
  updateCategoryRequestSchema,
  updateEpisodeRequestSchema,
  adminSubscriptionResponseSchema,
  adminSubscriptionsPageSchema,
  adminUserDetailResponseSchema,
  adminUsersPageSchema,
  appConfigResponseSchema,
  appleLoginRequestSchema,
  auditPageSchema,
  categoriesResponseSchema,
  changeEmailRequestSchema,
  changeEmailVerifyRequestSchema,
  changePasswordRequestSchema,
  completeProfileRequestSchema,
  completeProfileResponseSchema,
  createSubscriptionRequestSchema,
  createSubscriptionResponseSchema,
  mockPaymentRequestSchema,
  currentSubscriptionResponseSchema,
  dashboardResponseSchema,
  devicesResponseSchema,
  episodeDetailResponseSchema,
  episodeScriptResponseSchema,
  episodesPageSchema,
  exportPaymentsQuerySchema,
  forgotPasswordRequestSchema,
  googleLoginRequestSchema,
  grantRequestSchema,
  homeResponseSchema,
  playlistResponseSchema,
  seriesResponseSchema,
  tagsResponseSchema,
  identitiesResponseSchema,
  linkAppleRequestSchema,
  linkGoogleRequestSchema,
  linkResponseSchema,
  listAuditQuerySchema,
  listEpisodesQuerySchema,
  listSavedQuerySchema,
  listSubscriptionsQuerySchema,
  listUsersQuerySchema,
  loginRequestSchema,
  loginResponseSchema,
  logoutRequestSchema,
  meResponseSchema,
  meStatsResponseSchema,
  plansResponseSchema,
  playResponseSchema,
  refreshRequestSchema,
  registerRequestSchema,
  registerResponseSchema,
  pushTokenRequestSchema,
  removeDeviceRequestSchema,
  resendCodeRequestSchema,
  resetPasswordRequestSchema,
  revokeRequestSchema,
  saveProgressRequestSchema,
  subscriptionSchema,
  tokenPairSchema,
  updateProfileRequestSchema,
  verifyEmailRequestSchema,
} from '@ongod/shared';
import { z } from 'zod';

export type DocAuth = 'none' | 'user' | 'pending' | 'admin' | 'cron';

export interface RouteDoc {
  tag: string;
  summary: string;
  description?: string;
  auth: DocAuth;
  body?: z.ZodType;
  query?: z.ZodType;
  /** Success responses by status; `null` = no content. */
  responses: Record<number, z.ZodType | null>;
  /** File upload form instead of a JSON body. */
  multipart?: { fields: z.ZodType; file: string };
  /** Plain-text responses (CSV). */
  contentType?: string;
}

const noContent = null;
const user = (
  tag: string,
  summary: string,
  rest: Partial<RouteDoc> & Pick<RouteDoc, 'responses'>,
): RouteDoc => ({
  tag,
  summary,
  auth: 'user',
  ...rest,
});
const admin = (
  summary: string,
  rest: Partial<RouteDoc> & Pick<RouteDoc, 'responses'>,
): RouteDoc => ({
  tag: 'admin',
  summary,
  auth: 'admin',
  ...rest,
});

/** Key = `METHOD /full/path` exactly as Fastify registers it. */
export const ROUTE_DOCS: Record<string, RouteDoc> = {
  // ---- system ----
  'GET /health': {
    tag: 'system',
    summary: 'Process and database are up',
    auth: 'none',
    responses: { 200: z.object({ status: z.literal('ok') }) },
  },
  'GET /v1/app-config': {
    tag: 'system',
    summary: 'Config the mobile app reads on start (min versions, flags). Never prices.',
    auth: 'none',
    responses: { 200: appConfigResponseSchema },
  },
  'GET /v1/site-content': {
    tag: 'system',
    summary: 'Texts, announcement and contacts saved by the admin; a null text = the built-in one',
    auth: 'none',
    responses: { 200: siteContentResponseSchema },
  },
  'POST /v1/cron/tick': {
    tag: 'system',
    summary: 'Runs the scheduled tasks and drains due jobs',
    description: 'Header `X-Cron-Secret` must equal CRON_SECRET from .env.',
    auth: 'cron',
    responses: {
      200: z.object({
        tasks: z.record(z.string(), z.unknown()),
        jobsProcessed: z.number(),
      }),
    },
  },

  // ---- auth (A, B, H) ----
  'POST /v1/auth/register': {
    tag: 'auth',
    summary: 'A. Register; a 6-digit code is emailed (see Mailpit)',
    auth: 'none',
    body: registerRequestSchema,
    responses: { 201: registerResponseSchema },
  },
  'POST /v1/auth/verify-email': {
    tag: 'auth',
    summary: 'A. Verify the email with the code',
    auth: 'none',
    body: verifyEmailRequestSchema,
    responses: { 204: noContent },
  },
  'POST /v1/auth/resend-code': {
    tag: 'auth',
    summary: 'A. Send a new verification code (60 s cooldown)',
    auth: 'none',
    body: resendCodeRequestSchema,
    responses: { 204: noContent },
  },
  'POST /v1/auth/login': {
    tag: 'auth',
    summary: 'B. Log in with username or email + password + deviceId',
    description:
      'Copy `accessToken` from the response into the **Authorize** button. Max 2 devices: use a different `deviceId` (8+ characters) per try, or the 3rd one gets DEVICE_LIMIT.',
    auth: 'none',
    body: loginRequestSchema,
    responses: { 200: loginResponseSchema },
  },
  'POST /v1/auth/refresh': {
    tag: 'auth',
    summary: 'B. Rotate the refresh token',
    auth: 'none',
    body: refreshRequestSchema,
    responses: { 200: tokenPairSchema },
  },
  'POST /v1/auth/logout': {
    tag: 'auth',
    summary: 'B. Log out this device (by refresh token)',
    auth: 'none',
    body: logoutRequestSchema,
    responses: { 204: noContent },
  },
  'POST /v1/auth/forgot-password': {
    tag: 'auth',
    summary: 'H. Email a password reset code',
    auth: 'none',
    body: forgotPasswordRequestSchema,
    responses: { 204: noContent },
  },
  'POST /v1/auth/reset-password': {
    tag: 'auth',
    summary: 'H. Set a new password with the emailed code',
    auth: 'none',
    body: resetPasswordRequestSchema,
    responses: { 204: noContent },
  },

  // ---- social login (C), only when SOCIAL_LOGIN=true ----
  'POST /v1/auth/google': {
    tag: 'auth',
    summary: 'C. Log in with a Google ID token (SOCIAL_LOGIN)',
    auth: 'none',
    body: googleLoginRequestSchema,
    responses: { 200: loginResponseSchema },
  },
  'POST /v1/auth/apple': {
    tag: 'auth',
    summary: 'C. Log in with an Apple ID token (SOCIAL_LOGIN)',
    auth: 'none',
    body: appleLoginRequestSchema,
    responses: { 200: loginResponseSchema },
  },
  'POST /v1/auth/complete-profile': {
    tag: 'auth',
    summary: 'C. Complete the profile after a first social login',
    auth: 'pending',
    body: completeProfileRequestSchema,
    responses: { 200: completeProfileResponseSchema },
  },

  // ---- me (H) ----
  'GET /v1/me': user('me', 'The signed-in user', {
    auth: 'pending',
    responses: { 200: meResponseSchema },
  }),
  'PATCH /v1/me': user('me', 'Change first name, last name or phone (ADR-0039)', {
    body: updateProfileRequestSchema,
    responses: { 200: meResponseSchema },
  }),
  'GET /v1/me/stats': user('me', 'Profile numbers: episodes finished, listening time (ADR-0039)', {
    responses: { 200: meStatsResponseSchema },
  }),
  'GET /v1/me/notifications': user(
    'app',
    'The bell on Нүүр: own notifications, newest first (ADR-0099)',
    {
      responses: { 200: notificationsResponseSchema },
    },
  ),
  'POST /v1/me/notifications/read': user('app', 'Mark all own notifications read', {
    responses: { 204: noContent },
  }),
  'POST /v1/me/change-password': user('me', 'H. Change password', {
    body: changePasswordRequestSchema,
    responses: { 204: noContent },
  }),
  'POST /v1/me/change-email': user(
    'me',
    'H. Start an email change (code goes to the new address)',
    {
      body: changeEmailRequestSchema,
      responses: { 204: noContent },
    },
  ),
  'POST /v1/me/change-email/verify': user('me', 'H. Finish the email change with the code', {
    body: changeEmailVerifyRequestSchema,
    responses: { 200: meResponseSchema },
  }),
  'GET /v1/me/devices': user('me', 'Signed-in devices (max 2)', {
    responses: { 200: devicesResponseSchema },
  }),
  'DELETE /v1/me/devices/:id': user('me', 'Remove a device (needs the password)', {
    body: removeDeviceRequestSchema,
    responses: { 204: noContent },
  }),
  'PUT /v1/me/push-token': user('me', "This device's push token, or null to stop push (ADR-0055)", {
    body: pushTokenRequestSchema,
    responses: { 204: noContent },
  }),
  'DELETE /v1/me': user('me', 'H. Delete the account (soft delete, anonymises personal data)', {
    responses: { 204: noContent },
  }),
  'POST /v1/me/link/google': user('me', 'C. Link a Google account (SOCIAL_LOGIN)', {
    body: linkGoogleRequestSchema,
    responses: { 200: linkResponseSchema },
  }),
  'POST /v1/me/link/apple': user('me', 'C. Link an Apple account (SOCIAL_LOGIN)', {
    body: linkAppleRequestSchema,
    responses: { 200: linkResponseSchema },
  }),
  'GET /v1/me/identities': user('me', 'C. Linked Google/Apple accounts (SOCIAL_LOGIN)', {
    responses: { 200: identitiesResponseSchema },
  }),
  'DELETE /v1/me/identities/:id': user('me', 'C. Unlink a Google/Apple account (SOCIAL_LOGIN)', {
    responses: { 204: noContent },
  }),

  // ---- catalog and playback (G) ----
  'GET /v1/categories': user('catalog', 'Categories', {
    responses: { 200: categoriesResponseSchema },
  }),
  'GET /v1/episodes': user('catalog', 'Published episodes (search, category, sort, cursor)', {
    query: listEpisodesQuerySchema,
    responses: { 200: episodesPageSchema },
  }),
  'GET /v1/episodes/:id': user('catalog', 'One episode with the next one', {
    responses: { 200: episodeDetailResponseSchema },
  }),
  'GET /v1/episodes/:id/script': user('catalog', 'The full text of an episode ("Зохиол")', {
    description:
      'ADR-0131. Needs the same access as playing: 403 NO_ACCESS for a paid episode without it. 404 when the episode has no text (`hasScript` on the episode says so).',
    responses: { 200: episodeScriptResponseSchema },
  }),
  'GET /v1/series/:id': user('catalog', 'A series: its published parts in part order', {
    responses: { 200: seriesResponseSchema },
  }),
  'GET /v1/playlists/:id': user('catalog', 'A playlist: its published items in order', {
    responses: { 200: playlistResponseSchema },
  }),
  'GET /v1/tags': user('catalog', 'Tags with at least one published episode', {
    responses: { 200: tagsResponseSchema },
  }),
  'GET /v1/home': user('catalog', 'Home rows and the next release within 7 days', {
    responses: { 200: homeResponseSchema },
  }),
  'POST /v1/episodes/:id/play': user(
    'catalog',
    'Signed audio URL or HLS video playlist (kind); paid items need active access',
    {
      description:
        'Paid items without access: 403 NO_ACCESS. A published free item needs only a login. Needs a registered device (the one you logged in on).',
      responses: { 200: playResponseSchema },
    },
  ),
  'PUT /v1/progress/:episodeId': user('catalog', 'Save the listening position', {
    body: saveProgressRequestSchema,
    responses: { 204: noContent },
  }),
  'PUT /v1/saved/:episodeId': user('catalog', 'Save an episode', { responses: { 204: noContent } }),
  'DELETE /v1/saved/:episodeId': user('catalog', 'Remove a saved episode', {
    responses: { 204: noContent },
  }),
  'GET /v1/saved': user('catalog', 'Saved episodes', {
    query: listSavedQuerySchema,
    responses: { 200: episodesPageSchema },
  }),

  // ---- subscribe (D), portal only ----
  'GET /v1/plans': {
    tag: 'portal',
    summary: 'D. Active plans and prices. Public (landing page); never shown in the apps',
    auth: 'none',
    responses: { 200: plansResponseSchema },
  },
  'POST /v1/subscriptions': user(
    'portal',
    'D. Apply for a plan: gives the QPay checkout link (verified email, one open request)',
    {
      body: createSubscriptionRequestSchema,
      responses: { 201: createSubscriptionResponseSchema },
    },
  ),
  'GET /v1/subscriptions/current': user(
    'portal',
    'D. The open request or the latest subscription',
    {
      responses: { 200: currentSubscriptionResponseSchema },
    },
  ),
  'POST /v1/subscriptions/:id/mock': user(
    'portal',
    'D. Development only: the mock checkout (success or cancel); 404 in production',
    {
      body: mockPaymentRequestSchema,
      responses: { 200: z.object({ subscription: subscriptionSchema }) },
    },
  ),
  'GET /v1/episodes/:id/comments': user('app', 'L. Comments of an episode, newest first, cursor', {
    query: listCommentsQuerySchema,
    responses: { 200: commentsPageSchema },
  }),
  'POST /v1/episodes/:id/comments': user('app', 'L. Post a comment (access or a free episode)', {
    body: createCommentRequestSchema,
    responses: { 201: commentResponseSchema },
  }),
  'PATCH /v1/comments/:id': user('app', 'L. Edit your own comment', {
    body: updateCommentRequestSchema,
    responses: { 200: commentResponseSchema },
  }),
  'DELETE /v1/comments/:id': user('app', 'L. Delete your own comment', {
    responses: { 204: noContent },
  }),
  'POST /v1/comments/:id/report': user('app', 'L. Report a comment (3 reports hide it)', {
    body: reportCommentRequestSchema,
    responses: { 204: noContent },
  }),
  'POST /v1/comments/:id/block': user('app', 'L. Block the author of a comment', {
    responses: { 204: noContent },
  }),
  'GET /v1/me/blocks': user('app', 'L. Users I blocked', {
    responses: { 200: blockedUsersResponseSchema },
  }),
  'DELETE /v1/me/blocks/:userId': user('app', 'L. Unblock a user', {
    responses: { 204: noContent },
  }),
  'POST /v1/gifts': user('portal', 'J. Buy a gift: an unpaid gift with its QPay checkout', {
    body: createGiftRequestSchema,
    responses: { 201: giftResponseSchema },
  }),
  'GET /v1/gifts': user('portal', 'J. My gifts, newest first; the code shows while PAID', {
    responses: { 200: giftsResponseSchema },
  }),
  'POST /v1/gifts/redeem': user(
    'portal',
    'J. Redeem a gift code: access starts at once; one code works once',
    { body: redeemGiftRequestSchema, responses: { 200: redeemGiftResponseSchema } },
  ),
  'POST /v1/gifts/:id/mock': user(
    'portal',
    'J. Development only: the mock checkout for a gift; 404 in production',
    { body: mockPaymentRequestSchema, responses: { 204: noContent } },
  ),
  'POST /v1/webhooks/wire': {
    tag: 'portal',
    summary: 'Wire tells us a QPay payment changed (signed; no login)',
    description:
      'Header `WirePayment-Signature` over the raw body. The intent is read again from Wire before access is granted. 503 without WIRE_WEBHOOK_SECRET, 400 for a bad signature.',
    auth: 'none',
    responses: { 200: z.object({ ok: z.boolean() }).passthrough() },
  },

  // ---- admin (E) ----
  'GET /v1/admin/dashboard': admin('Dashboard counts', {
    responses: { 200: dashboardResponseSchema },
  }),
  'GET /v1/admin/subscriptions': admin(
    'Payments list (status filter, default ACTIVE, newest first), search, paging',
    {
      query: listSubscriptionsQuerySchema,
      responses: { 200: adminSubscriptionsPageSchema },
    },
  ),
  'GET /v1/admin/subscriptions/:id': admin('One subscription', {
    responses: { 200: adminSubscriptionResponseSchema },
  }),
  'POST /v1/admin/subscriptions/:id/revoke': admin(
    'E. Revoke an ACTIVE subscription (refund / fraud)',
    {
      body: revokeRequestSchema,
      responses: { 200: adminSubscriptionResponseSchema },
    },
  ),
  'GET /v1/admin/users': admin('Users, search', {
    query: listUsersQuerySchema,
    responses: { 200: adminUsersPageSchema },
  }),
  'GET /v1/admin/users/:id': admin('User detail: profile, devices, subscriptions, audit', {
    responses: { 200: adminUserDetailResponseSchema },
  }),
  'POST /v1/admin/users/:id/grants': admin('E. Manual grant (gift, store-reviewer demo account)', {
    body: grantRequestSchema,
    responses: { 201: adminSubscriptionResponseSchema },
  }),
  'GET /v1/admin/comments': admin('L. Comments by filter (reported first), with search', {
    query: listAdminCommentsQuerySchema,
    responses: { 200: adminCommentsPageSchema },
  }),
  'POST /v1/admin/comments/:id/hide': admin('L. Hide a visible comment', {
    responses: { 204: noContent },
  }),
  'POST /v1/admin/comments/:id/restore': admin(
    'L. Show a hidden comment again (clears its reports)',
    {
      responses: { 204: noContent },
    },
  ),
  'POST /v1/admin/comments/:id/dismiss': admin('L. Dismiss the reports on a visible comment', {
    responses: { 204: noContent },
  }),
  'POST /v1/admin/comments/:id/delete': admin('L. Delete a comment', {
    responses: { 204: noContent },
  }),
  'POST /v1/admin/users/:id/comment-mute': admin('L. Stop a user from posting comments', {
    responses: { 200: muteUserResponseSchema },
  }),
  'DELETE /v1/admin/users/:id/comment-mute': admin('L. Let a muted user post comments again', {
    responses: { 200: muteUserResponseSchema },
  }),
  'GET /v1/admin/gifts': admin('J. Gifts with status filter and the unredeemed amount', {
    query: listGiftsQuerySchema,
    responses: { 200: adminGiftsPageSchema },
  }),
  'POST /v1/admin/gifts': admin(
    'J. Make one free one-time gift code (ADR-0091, ADR-0096); a retry with the same requestId returns the same code',
    { body: issueGiftRequestSchema, responses: { 201: adminGiftResponseSchema } },
  ),
  'POST /v1/admin/gifts/:id/void': admin(
    'J. Void a paid, unredeemed gift (refund outside the app)',
    {
      body: voidGiftRequestSchema,
      responses: { 200: adminGiftResponseSchema },
    },
  ),
  'GET /v1/admin/plans': admin('K. Every plan, active first, with subscription counts', {
    responses: { 200: adminPlansResponseSchema },
  }),
  'POST /v1/admin/plans': admin('K. Add a plan (name, days, price, active)', {
    body: createPlanRequestSchema,
    responses: { 201: adminPlanResponseSchema },
  }),
  'PATCH /v1/admin/plans/:id': admin(
    'K. Edit a plan; days are fixed once it has subscriptions, the last active plan stays on',
    { body: updatePlanRequestSchema, responses: { 200: adminPlanResponseSchema } },
  ),
  'GET /v1/admin/audit': admin('Audit log', {
    query: listAuditQuerySchema,
    responses: { 200: auditPageSchema },
  }),
  'GET /v1/admin/payments.csv': admin('CSV export of payments', {
    query: exportPaymentsQuerySchema,
    contentType: 'text/csv',
    responses: { 200: null },
  }),
  'GET /v1/admin/subscriptions/:id/history': admin('What the admins did to one subscription', {
    responses: { 200: historyResponseSchema },
  }),

  // ---- admin content (G) ----
  'GET /v1/admin/categories': admin('Categories with episode counts, in order', {
    responses: { 200: adminCategoriesResponseSchema },
  }),
  'POST /v1/admin/categories': admin('Create a category', {
    body: createCategoryRequestSchema,
    responses: { 201: adminCategoryResponseSchema },
  }),
  'POST /v1/admin/categories/reorder': admin('Set the order: every category id, first to last', {
    body: reorderCategoriesRequestSchema,
    responses: { 200: adminCategoriesResponseSchema },
  }),
  'PATCH /v1/admin/categories/:id': admin('Rename a category or change its slug', {
    body: updateCategoryRequestSchema,
    responses: { 200: adminCategoryResponseSchema },
  }),
  'DELETE /v1/admin/categories/:id': admin('Delete an empty category', {
    responses: { 204: noContent },
  }),
  'GET /v1/admin/ops': admin(
    'Costs and server for the dashboard: Bunny balance, CPU/RAM/disk, renewals, watch time, warnings (ADR-0120)',
    {
      responses: { 200: opsResponseSchema },
    },
  ),
  'GET /v1/admin/renewals': admin('Renewals (VPS, domain, ...), soonest first', {
    responses: { 200: renewalsResponseSchema },
  }),
  'POST /v1/admin/renewals': admin('Add a renewal; a YYYY-MM-DD date is that Ulaanbaatar day', {
    body: createRenewalRequestSchema,
    responses: { 201: renewalResponseSchema },
  }),
  'PATCH /v1/admin/renewals/:id': admin('Change a renewal', {
    body: updateRenewalRequestSchema,
    responses: { 200: renewalResponseSchema },
  }),
  'POST /v1/admin/renewals/:id/renewed': admin(
    'Paid: move the due date one period on (409 if it changed meanwhile)',
    {
      body: z.object({ expectDueAt: z.iso.datetime() }),
      responses: { 200: renewalResponseSchema },
    },
  ),
  'DELETE /v1/admin/renewals/:id': admin('Delete a renewal', {
    responses: { 204: noContent },
  }),
  'GET /v1/admin/tags': admin('Tags with episode counts', {
    responses: { 200: adminTagsResponseSchema },
  }),
  'POST /v1/admin/tags': admin('Create a tag; the slug is derived from the name', {
    body: createTagRequestSchema,
    responses: { 201: adminTagResponseSchema },
  }),
  'PATCH /v1/admin/tags/:id': admin('Rename a tag (the slug stays)', {
    body: updateTagRequestSchema,
    responses: { 200: adminTagResponseSchema },
  }),
  'DELETE /v1/admin/tags/:id': admin('Delete a tag; its episodes stay', {
    responses: { 204: noContent },
  }),
  'GET /v1/admin/series': admin('Series with episode counts', {
    responses: { 200: adminSeriesListResponseSchema },
  }),
  'POST /v1/admin/series': admin('Create a series', {
    body: createSeriesRequestSchema,
    responses: { 201: adminSeriesDetailResponseSchema },
  }),
  'GET /v1/admin/series/:id': admin('One series with its episodes in part order', {
    responses: { 200: adminSeriesDetailResponseSchema },
  }),
  'PATCH /v1/admin/series/:id': admin('Change a series title, slug or description', {
    body: updateSeriesRequestSchema,
    responses: { 200: adminSeriesDetailResponseSchema },
  }),
  'DELETE /v1/admin/series/:id': admin('Delete a series; its episodes stay without a series', {
    responses: { 204: noContent },
  }),
  'POST /v1/admin/series/:id/reorder': admin(
    'Set the order: every episode id of the series, first to last; parts become 1..n',
    {
      body: reorderSeriesRequestSchema,
      responses: { 200: adminSeriesDetailResponseSchema },
    },
  ),
  'POST /v1/admin/categories/:id/cover': admin(
    'Upload the category picture (JPEG, PNG, WebP, up to 10 MB)',
    {
      description:
        'multipart/form-data, field `cover`. Centre-cropped to 16:9 (1280x720 and 640x360), then stored by a job.',
      multipart: { fields: z.object({}), file: 'cover' },
      responses: { 202: adminCategoryResponseSchema },
    },
  ),
  'GET /v1/admin/site-content': admin('Апп тохиргоо: pictures and texts (ADR-0129)', {
    responses: { 200: adminSiteContentResponseSchema },
  }),
  'POST /v1/admin/site-content/images/:slot': admin(
    'Upload the app picture `front` or `home` (JPEG, PNG, WebP, up to 10 MB)',
    {
      description:
        'multipart/form-data, field `cover`. Centre-cropped (front 1080x1528, home 1280x720), then stored by a job.',
      multipart: { fields: z.object({}), file: 'cover' },
      responses: { 202: adminSiteContentResponseSchema },
    },
  ),
  'DELETE /v1/admin/site-content/images/:slot': admin('Back to the built-in picture', {
    responses: { 200: adminSiteContentResponseSchema },
  }),
  'PUT /v1/admin/site-content/texts/:kind': admin('Save the `terms` or `help` text', {
    body: saveSiteTextRequestSchema,
    responses: { 200: adminSiteContentResponseSchema },
  }),
  'DELETE /v1/admin/site-content/texts/:kind': admin('Back to the built-in text', {
    responses: { 200: adminSiteContentResponseSchema },
  }),
  'PUT /v1/admin/site-content/announcement': admin('Save the announcement on Нүүр (ADR-0130)', {
    description: 'With `push: true` a job also sends it once to everyone signed in to the app.',
    body: saveAnnouncementRequestSchema,
    responses: { 200: adminSiteContentResponseSchema },
  }),
  'DELETE /v1/admin/site-content/announcement': admin('Remove the announcement', {
    responses: { 200: adminSiteContentResponseSchema },
  }),
  'PUT /v1/admin/site-content/contacts': admin('Save the contact details (ADR-0130)', {
    body: saveContactsRequestSchema,
    responses: { 200: adminSiteContentResponseSchema },
  }),
  'PUT /v1/admin/site-content/versions': admin(
    'Save the newest and the oldest allowed app version per store (ADR-0132)',
    {
      body: saveAppVersionsRequestSchema,
      responses: { 200: adminSiteContentResponseSchema },
    },
  ),
  'POST /v1/admin/series/:id/cover': admin(
    'Upload the series cover (JPEG, PNG, WebP, up to 10 MB)',
    {
      description:
        'multipart/form-data, field `cover`. Centre-cropped to 16:9 (1280x720 and 640x360), then stored by a job.',
      multipart: { fields: z.object({}), file: 'cover' },
      responses: { 202: adminSeriesDetailResponseSchema },
    },
  ),
  'GET /v1/admin/playlists': admin(
    'Playlists with episode counts; Онцлох (id `featured`) is always first',
    {
      responses: { 200: adminPlaylistListResponseSchema },
    },
  ),
  'POST /v1/admin/playlists': admin('Create a playlist', {
    body: createPlaylistRequestSchema,
    responses: { 201: adminPlaylistDetailResponseSchema },
  }),
  'POST /v1/admin/playlists/home-order': admin(
    'Order the home-page playlists: homeOrder becomes 1..n; the featured id is rejected',
    {
      body: reorderHomeRequestSchema,
      responses: { 200: adminPlaylistListResponseSchema },
    },
  ),
  'GET /v1/admin/playlists/:id': admin('One playlist with its episodes in position order', {
    responses: { 200: adminPlaylistDetailResponseSchema },
  }),
  'PATCH /v1/admin/playlists/:id': admin(
    'Change a playlist; Онцлох title and slug are fixed (409 PLAYLIST_FEATURED)',
    {
      body: updatePlaylistRequestSchema,
      responses: { 200: adminPlaylistDetailResponseSchema },
    },
  ),
  'DELETE /v1/admin/playlists/:id': admin('Delete a playlist; its episodes stay. Онцлох: 409', {
    responses: { 204: noContent },
  }),
  'POST /v1/admin/playlists/:id/items': admin(
    'Append episodes in the given order; ones already in are skipped (max 100)',
    {
      body: playlistItemsRequestSchema,
      responses: { 200: adminPlaylistDetailResponseSchema },
    },
  ),
  'DELETE /v1/admin/playlists/:id/items/:episodeId': admin(
    'Remove one episode from the playlist; later positions close the gap',
    { responses: { 200: adminPlaylistDetailResponseSchema } },
  ),
  'POST /v1/admin/playlists/:id/reorder': admin(
    'Set the order: every episode id of the playlist, first to last',
    {
      body: reorderPlaylistRequestSchema,
      responses: { 200: adminPlaylistDetailResponseSchema },
    },
  ),
  'POST /v1/admin/playlists/:id/cover': admin(
    'Upload the playlist cover (JPEG, PNG, WebP, up to 10 MB)',
    {
      description:
        'multipart/form-data, field `cover`. Centre-cropped to 16:9 (1280x720 and 640x360), then stored by a job.',
      multipart: { fields: z.object({}), file: 'cover' },
      responses: { 202: adminPlaylistDetailResponseSchema },
    },
  ),
  'GET /v1/admin/episodes': admin(
    'Episodes: filters (status, category, series, tag, playlist, media), sort, calendar range, search, paging',
    {
      query: listAdminEpisodesQuerySchema,
      responses: { 200: adminEpisodesPageSchema },
    },
  ),
  'POST /v1/admin/episodes': admin('Create a draft episode', {
    body: createEpisodeRequestSchema,
    responses: { 201: adminEpisodeResponseSchema },
  }),
  'POST /v1/admin/episodes/bulk': admin('Bulk action on up to 100 episodes, all or nothing', {
    description:
      'Actions: setCategory, addToPlaylist, addTag, removeTag, publish, archive. An unknown id is 404, a not-ready publish is 409 NOT_READY_TO_PUBLISH, a wrong status is 409 EPISODE_STATE; `error.details.ids` lists the ids at fault.',
    body: bulkRequestSchema,
    responses: { 200: bulkResponseSchema },
  }),
  'POST /v1/admin/episodes/:id/duplicate': admin(
    'Copy an episode as a new draft (text, category, series, tags; no cover, no media)',
    { responses: { 201: adminEpisodeResponseSchema } },
  ),
  'POST /v1/admin/episodes/:id/preview': admin(
    'A signed play link for any episode with READY media (admin only, not cached)',
    { responses: { 200: previewResponseSchema } },
  ),
  'GET /v1/admin/episodes/:id': admin('One episode with its media status', {
    responses: { 200: adminEpisodeResponseSchema },
  }),
  'PATCH /v1/admin/episodes/:id': admin('Edit title, description or category', {
    body: updateEpisodeRequestSchema,
    responses: { 200: adminEpisodeResponseSchema },
  }),
  'DELETE /v1/admin/episodes/:id': admin(
    'Move an episode (any status) to the trash; it is removed for good after 72 hours',
    {
      description:
        'ADR-0110. Members stop seeing it at once. The cron task purgeTrashedEpisodes removes it, its files, comments, saved items and progress after 72 hours. 409 if it is already in the trash.',
      responses: { 204: noContent },
    },
  ),
  'POST /v1/admin/episodes/:id/untrash': admin('Restore an episode from the trash', {
    description:
      'ADR-0110. A published episode comes back published, a scheduled one as a draft. 409 if it is not in the trash.',
    responses: { 200: adminEpisodeResponseSchema },
  }),
  'DELETE /v1/admin/users/:id': admin('Delete a member account by hand (spam)', {
    description:
      'ADR-0110. The same deletion as the member own one: personal data anonymised, sessions and devices ended, payment records kept. 403 for an admin or owner account or for yourself. Audited as user.delete.',
    responses: { 204: noContent },
  }),
  'POST /v1/admin/episodes/:id/cover': admin('Upload the cover (JPEG, PNG, WebP, up to 10 MB)', {
    description:
      'multipart/form-data, field `cover`. Centre-cropped to 16:9 (1280x720 and 640x360), then stored by a job.',
    multipart: { fields: z.object({}), file: 'cover' },
    responses: { 202: adminEpisodeResponseSchema },
  }),
  'POST /v1/admin/episodes/:id/publish': admin(
    'Publish now (needs a cover and a READY audio or video file)',
    {
      responses: { 200: adminEpisodeResponseSchema },
    },
  ),
  'POST /v1/admin/episodes/:id/schedule': admin(
    'Schedule a publish time (with offset, e.g. +08:00)',
    {
      body: scheduleRequestSchema,
      responses: { 200: adminEpisodeResponseSchema },
    },
  ),
  'POST /v1/admin/episodes/:id/unschedule': admin('Back to draft', {
    responses: { 200: adminEpisodeResponseSchema },
  }),
  'POST /v1/admin/episodes/:id/archive': admin('Take a published episode out of the library', {
    responses: { 200: adminEpisodeResponseSchema },
  }),
  'POST /v1/admin/episodes/:id/unarchive': admin('Undo archive: back to published, no push', {
    responses: { 200: adminEpisodeResponseSchema },
  }),
  'POST /v1/admin/episodes/:id/restore': admin('Archived episode back to draft', {
    responses: { 200: adminEpisodeResponseSchema },
  }),
  'POST /v1/admin/episodes/:id/media/retry': admin('Retry a FAILED audio or video upload', {
    responses: { 200: adminEpisodeResponseSchema },
  }),
  'DELETE /v1/admin/users/:id/devices/:deviceId': admin(
    'Remove a user device and end its sessions',
    {
      responses: { 204: noContent },
    },
  ),
};
