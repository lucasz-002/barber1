export function getPasswordRequirements(password: string) {
  return {
    minLength: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
  };
}

export function isValidPassword(password: string): boolean {
  return Object.values(
    getPasswordRequirements(password)
  ).every(Boolean);
}

export const PASSWORD_HINT =
  'Utilize pelo menos 8 caracteres, uma letra maiúscula, uma minúscula e um número.';