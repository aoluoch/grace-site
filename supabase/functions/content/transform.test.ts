import { describe, expect, it } from "vitest";
import { isContentKey, transform } from "./transform";

describe("content function", () => {
  it("accepts only listed content types", () => {
    expect(isContentKey("events")).toBe(true);
    for (const key of [null, "", "blog", "toString", "__proto__", "constructor"]) {
      expect(isContentKey(key)).toBe(false);
    }
  });

  it("resolves images and drops fields that are not listed", () => {
    const [event] = transform("events", {
      items: [
        {
          sys: { id: "e1" },
          fields: {
            title: "Event",
            internalNote: "private",
            image: { sys: { type: "Link", linkType: "Asset", id: "a1" } },
          },
        },
      ],
      includes: {
        Asset: [
          {
            sys: { id: "a1" },
            fields: {
              title: "Poster",
              file: {
                url: "//images.ctfassets.net/a.jpg",
                contentType: "image/jpeg",
                details: { image: { width: 10, height: 20 } },
              },
            },
          },
        ],
      },
    });
    expect(event).toEqual({
      id: "e1",
      title: "Event",
      image: {
        url: "https://images.ctfassets.net/a.jpg",
        alt: "Poster",
        contentType: "image/jpeg",
        width: 10,
        height: 20,
      },
    });
  });

  it("returns null for a missing image", () => {
    const [event] = transform("events", {
      items: [
        {
          sys: { id: "e1" },
          fields: { image: { sys: { type: "Link", linkType: "Asset", id: "gone" } } },
        },
      ],
    });
    expect(event).toEqual({ id: "e1", image: null });
  });
});
