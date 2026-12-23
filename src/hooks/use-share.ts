import { Toast } from "@base-ui/react/toast";

/** Opens the share sheet, or copies to the clipboard where there isn't one. */
export function useShare() {
  const { add } = Toast.useToastManager();
  return async (data: { title?: string; text: string } | { title?: string; url: string }) => {
    try {
      if (navigator.share) return await navigator.share(data);
      await navigator.clipboard.writeText("url" in data ? data.url : data.text);
      add({ title: "url" in data ? "Link copied" : "Results copied" });
    } catch {
      // Closed the share sheet, or the clipboard is blocked. It is all on screen anyway.
    }
  };
}
