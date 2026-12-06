export const SIGNUP_VERIFICATION_CODE_LENGTH = 6;

export function isValidSignupVerificationCode(code: string): boolean {
  return new RegExp(`^\\d{${SIGNUP_VERIFICATION_CODE_LENGTH}}$`).test(code);
}
