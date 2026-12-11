import { toast } from "sonner";
import { api, errorMessage, type Query } from "@/lib/api/client";
import type { FileJob } from "@/lib/api/types";

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/** Downloads a file the API produces on demand (receipts, statements, certificates). */
export async function download(path: string, query?: Query) {
  try {
    const file = await api.file(path, query);
    saveBlob(file.blob, file.name);
  } catch (error) {
    toast.error(errorMessage(error));
  }
}

export async function waitForJob(job: FileJob) {
  let current = job;
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (current.status === "done") return current;
    if (current.status === "failed") break;
    await new Promise((resolve) => setTimeout(resolve, 1000));
    current = await api.get<FileJob>(`/coop/file-jobs/${job.id}`);
  }
  throw new Error(current.error ?? "The file is taking too long. Try again in a moment.");
}

/** Asks for an export, waits for the background worker, then downloads the result. */
export function runExport(path: string, body?: Record<string, unknown>) {
  const clean = body && Object.fromEntries(Object.entries(body).filter(([, v]) => v));
  const work = async () => {
    const job = await waitForJob(await api.post<FileJob>(path, clean));
    const file = await api.file(`/coop/file-jobs/${job.id}/download`);
    saveBlob(file.blob, file.name);
  };
  toast.promise(work(), {
    loading: "Preparing your file…",
    success: "Download ready",
    error: (error: unknown) =>
      error instanceof Error && error.name !== "ApiError" ? error.message : errorMessage(error),
  });
}
