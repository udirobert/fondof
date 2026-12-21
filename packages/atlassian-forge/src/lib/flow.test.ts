import { describe, expect, it } from "vitest";
import { selectPublishSpace, shouldRetryCreateWithoutParent } from "./flow";

describe("selectPublishSpace", () => {
  it("preserves an existing configured demo space", () => {
    expect(
      selectPublishSpace({
        configured: { id: "101", key: "ENGS", type: "global" },
        sourceSpaceId: "202",
        available: [
          { id: "101", key: "ENGS", type: "global" },
          { id: "202", key: "SD", type: "global" },
        ],
      }),
    ).toEqual({ id: "101", key: "ENGS", type: "global" });
  });

  it("publishes beside the source page when the configured space is absent", () => {
    expect(
      selectPublishSpace({
        configured: null,
        sourceSpaceId: "202",
        available: [
          { id: "202", key: "SD", type: "global" },
          { id: "303", key: "~papa", type: "personal" },
        ],
      }),
    ).toEqual({ id: "202", key: "SD", type: "global" });
  });

  it("uses a known source space even when the spaces list was not loaded", () => {
    expect(
      selectPublishSpace({ sourceSpaceId: "202", available: [] }),
    ).toEqual({ id: "202" });
  });

  it("falls back to the first global space when there is no source space", () => {
    expect(
      selectPublishSpace({
        available: [
          { id: "303", key: "~papa", type: "personal" },
          { id: "202", key: "SD", type: "global" },
          { id: "404", key: "ENG", type: "global" },
        ],
      }),
    ).toEqual({ id: "202", key: "SD", type: "global" });
  });

  it("only uses a personal space as a last resort", () => {
    expect(
      selectPublishSpace({
        available: [{ id: "303", key: "~papa", type: "personal" }],
      }),
    ).toEqual({ id: "303", key: "~papa", type: "personal" });
  });

  it("returns null when the site has no usable spaces", () => {
    expect(selectPublishSpace({ available: [] })).toBeNull();
  });
});

describe("shouldRetryCreateWithoutParent", () => {
  it("retries a missing or cross-space parent at the space root", () => {
    expect(shouldRetryCreateWithoutParent(400, "123")).toBe(true);
    expect(shouldRetryCreateWithoutParent(404, "123")).toBe(true);
  });

  it("does not treat other failures as a parent problem", () => {
    expect(shouldRetryCreateWithoutParent(403, "123")).toBe(false);
    expect(shouldRetryCreateWithoutParent(500, "123")).toBe(false);
    expect(shouldRetryCreateWithoutParent(400, "")).toBe(false);
  });
});
