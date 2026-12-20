import { useEffect } from "react";

const SITE = "Grace Arena Ministries";

/** Sets the browser title and search description for a page. */
export function usePageMeta(title: string, description?: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE}` : `${SITE} | When We Pray, Testimonies Follow`;
    if (description) {
      document
        .querySelector('meta[name="description"]')
        ?.setAttribute("content", description);
    }
  }, [title, description]);
}
