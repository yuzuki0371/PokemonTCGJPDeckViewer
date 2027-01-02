import type { CloudflareConfig } from "cf/config";

export default {
  worker: {
    name: "pokemontcgjpdeckviewer",
    compatibilityDate: "2026-12-08",
    workersDev: false,
    previewUrls: false,
    observability: {
      enabled: true,
      headSamplingRate: 1,
      logs: {
        enabled: true,
        headSamplingRate: 1,
        invocationLogs: true,
        persist: true,
      },
      traces: {
        enabled: true,
        headSamplingRate: 1,
        persist: true,
      },
      issues: {
        enabled: true,
      },
    },
    assets: {
      notFoundHandling: "single-page-application",
    },
  },
} satisfies CloudflareConfig;
