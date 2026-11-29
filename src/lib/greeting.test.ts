import { describe, expect, it } from "vitest";
import { greeting, greetingFor } from "./greeting";

describe("greetingFor", () => {
  it("changes with the time of day", () => {
    expect(greetingFor(5)).toBe("Bonjour");
    expect(greetingFor(11)).toBe("Bonjour");
    expect(greetingFor(12)).toBe("Bon après-midi");
    expect(greetingFor(17)).toBe("Bon après-midi");
    expect(greetingFor(18)).toBe("Bonsoir");
    expect(greetingFor(22)).toBe("Bonsoir");
    expect(greetingFor(23)).toBe("Bonne nuit");
    expect(greetingFor(3)).toBe("Bonne nuit");
  });

  it("adds the first name when known", () => {
    expect(greeting(9, " Awa ")).toBe("Bonjour, Awa");
    expect(greeting(9, null)).toBe("Bonjour");
  });
});
