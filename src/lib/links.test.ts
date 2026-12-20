import { describe, expect, it } from "vitest";
import { youtubeId } from "./youtube";

describe("youtubeId", () => {
  it.each([
    "https://www.youtube.com/watch?v=zqJ-93mQwKo",
    "https://youtu.be/zqJ-93mQwKo?si=abc",
    "https://www.youtube.com/live/zqJ-93mQwKo?si=VD5Lz35",
    "https://m.youtube.com/shorts/zqJ-93mQwKo",
  ])("reads %s", (link) => expect(youtubeId(link)).toBe("zqJ-93mQwKo"));

  it.each([
    "zqJ-93mQwKo",
    "https://evil.com/watch?v=zqJ-93mQwKo",
    "https://youtube.com.evil.com/watch?v=zqJ-93mQwKo",
    "https://youtu.be/short",
    "",
  ])("refuses %s", (link) => expect(youtubeId(link)).toBeNull());
});
