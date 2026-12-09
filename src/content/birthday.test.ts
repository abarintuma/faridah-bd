import { describe, expect, it } from "vitest";
import { birthdayContent } from "./birthday";

describe("birthday content", () => {
  it("keeps the birthday letter personal to Faridah and signed by Hamza", () => {
    expect(birthdayContent.senderName).toBe("Hamza");
    expect(birthdayContent.personalLetter).toContain("secondary-school days");
    expect(birthdayContent.personalLetter).toContain(
      "With all my love and duas",
    );
  });

  it("provides lanterns, memories, and wishes", () => {
    expect(birthdayContent.lanterns).toHaveLength(4);
    expect(birthdayContent.memories).toHaveLength(4);
    expect(
      birthdayContent.memories.every((memory) =>
        memory.src?.startsWith("/photos/faridah/"),
      ),
    ).toBe(true);
    expect(birthdayContent.wishes).toHaveLength(5);
  });
});
