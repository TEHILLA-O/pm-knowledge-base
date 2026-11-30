/** Soften model punctuation so generated answers stay in plain sentences. */
export function plainLanguage(input: string): string {
  return input
    .replace(/[—–]/g, ", ")
    .replace(/([A-Za-z])-([A-Za-z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();
}

export function hasHyphen(value: string): boolean {
  return /[—–-]/.test(value);
}
