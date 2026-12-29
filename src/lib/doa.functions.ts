import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const overviewInputSchema = z
  .object({
    forceRefresh: z.boolean().optional(),
  })
  .optional();

const analyticsInputSchema = z.object({
  cropId: z.number().int().min(1).max(500),
  year: z.number().int().min(2009).max(2030).default(2025),
  forceRefresh: z.boolean().optional(),
});

export const getDoaOverview = createServerFn({ method: "POST" })
  .validator((input: unknown) => overviewInputSchema.parse(input))
  .handler(async ({ data }) => {
    const { fetchOverviewServer } = await import("./doa.server");
    return fetchOverviewServer(Boolean(data?.forceRefresh));
  });

export const getCropAnalytics = createServerFn({ method: "POST" })
  .validator((input: unknown) => analyticsInputSchema.parse(input))
  .handler(async ({ data }) => {
    const { fetchCropAnalyticsServer } = await import("./doa.server");
    return fetchCropAnalyticsServer(data.cropId, data.year, Boolean(data.forceRefresh));
  });
