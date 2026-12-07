import { describe, expect, it } from "vitest";
import {
  formatRating,
  MAX_REVIEW_COMMENT_LENGTH,
  parseReviewInput,
} from "@/app/_lib/review";

describe("formatRating", () => {
  it("C10: shows the average with one decimal, pt-BR style", () => {
    expect(formatRating(4.5)).toBe("4,5");
    expect(formatRating(5)).toBe("5,0");
    expect(formatRating(4.333)).toBe("4,3");
  });

  it("C10: shows Novo for a restaurant without reviews", () => {
    expect(formatRating(null)).toBe("Novo");
  });
});

describe("parseReviewInput", () => {
  const valid = { restaurantId: "r1", rating: 4, comment: "Muito bom" };

  it("C10: accepts a valid review", () => {
    expect(parseReviewInput(valid)).toEqual(valid);
  });

  it("C10: trims the comment and turns a blank one into null", () => {
    expect(parseReviewInput({ ...valid, comment: "  Ótimo  " })?.comment).toBe(
      "Ótimo",
    );
    expect(parseReviewInput({ ...valid, comment: "   " })?.comment).toBeNull();
    expect(
      parseReviewInput({ ...valid, comment: undefined })?.comment,
    ).toBeNull();
    expect(parseReviewInput({ ...valid, comment: null })?.comment).toBeNull();
  });

  it("C10: drops fields it does not know", () => {
    expect(parseReviewInput({ ...valid, userId: "someone-else" })).toEqual(
      valid,
    );
  });

  it.each([0, 6, 4.5, "5", null])("C10: rejects rating %s", (rating) => {
    expect(parseReviewInput({ ...valid, rating })).toBeNull();
  });

  it("C10: rejects a comment over the limit", () => {
    const comment = "a".repeat(MAX_REVIEW_COMMENT_LENGTH + 1);
    expect(parseReviewInput({ ...valid, comment })).toBeNull();
    expect(
      parseReviewInput({
        ...valid,
        comment: "a".repeat(MAX_REVIEW_COMMENT_LENGTH),
      }),
    ).not.toBeNull();
  });

  it.each([
    ["no restaurant", { rating: 4 }],
    ["empty restaurant", { restaurantId: "", rating: 4 }],
    ["comment that is not text", { ...valid, comment: 42 }],
    ["not an object", "r1"],
    ["null", null],
  ])("C10: rejects %s", (_, input) => {
    expect(parseReviewInput(input)).toBeNull();
  });
});
