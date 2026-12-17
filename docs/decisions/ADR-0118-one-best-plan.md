---
id: ADR-0118
title: 'Website: only one plan gets the "Хэмнэлттэй" badge'
status: accepted
date: '2026-12-17'
supersedes: ['ADR-0117 (only which plans are raised with the badge)']
tags: [adr, area/portal]
---

## Context

On 2026-12-17 Ganaa set three plans: 1 month 19,000 ₮, 3 months 49,000 ₮, 1 year 99,000 ₮ (entered in the admin "Багц" page, [[ADR-0059-admin-plan-editor|ADR-0059]]). With [[ADR-0117-portal-polish-from-21st-dev|ADR-0117]] every plan that saves money against the monthly one was raised with the badge, so two cards would compete.

## Decision

Every plan that saves money still says how much. Only the plan with the lowest price per day is raised, with the badge and the edge light (`bestPlanOf` in `apps/portal/src/lib/planPrice.ts`).

## Consequences

- With the prices above, the yearly plan is the one raised; the 3-month card shows its 8,000 ₮ saving line without the badge.
