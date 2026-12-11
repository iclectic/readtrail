import {
  initCrashReporting,
  reportError,
  reportMessage,
} from "../../src/services/crashReporting";

describe("crashReporting seat", () => {
  it("initialises and accepts reports without throwing", () => {
    expect(() => initCrashReporting()).not.toThrow();
    expect(() => initCrashReporting()).not.toThrow();
    expect(() => reportError(new Error("test"), { where: "unit" })).not.toThrow();
    expect(() => reportMessage("hello", { where: "unit" })).not.toThrow();
  });
});
