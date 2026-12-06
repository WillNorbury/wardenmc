import { describe, expect, it } from "vitest";
import { isValidSignupVerificationCode, SIGNUP_VERIFICATION_CODE_LENGTH } from "@/lib/signup-verification";

describe("sign-up email verification", () => {
  it("accepts the six-digit code sent by the sign-up email", () => {
    expect(SIGNUP_VERIFICATION_CODE_LENGTH).toBe(6);
    expect(isValidSignupVerificationCode("482913")).toBe(true);
  });

  it("does not confuse an eight-digit new-device code with email confirmation", () => {
    expect(isValidSignupVerificationCode("12345678")).toBe(false);
    expect(isValidSignupVerificationCode("12345")).toBe(false);
    expect(isValidSignupVerificationCode("abcdef")).toBe(false);
  });
});
