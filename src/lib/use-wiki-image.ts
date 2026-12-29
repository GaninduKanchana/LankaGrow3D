import { useQuery } from "@tanstack/react-query";

interface Summary {
  type?: string;
  thumbnail?: { source: string };
  content_urls?: { desktop?: { page?: string } };
}

/** Looks up a photo on Wikipedia for crops that have no local image. */
export function useWikiImage(name?: string, scientificName?: string) {
  return useQuery({
    queryKey: ["wiki-image", name, scientificName],
    enabled: Boolean(name),
    staleTime: Infinity,
    queryFn: async () => {
      // Scientific name first (genus + species), since common names can be ambiguous
      const titles = [scientificName?.split(/\s+/).slice(0, 2).join(" "), name];
      for (const title of titles) {
        if (!title) continue;
        const res = await fetch(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
        );
        if (!res.ok) continue;
        const data = (await res.json()) as Summary;
        if (data.type === "standard" && data.thumbnail) {
          return { url: data.thumbnail.source, page: data.content_urls?.desktop?.page };
        }
      }
      return null;
    },
  });
}
