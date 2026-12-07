/** Runs a conversion, turning a thrown error into its message. Blank input gives neither. */
export function attempt<T>(input: string, run: () => T): { value?: T; error?: string } {
  if (!input.trim()) return {}
  try {
    return { value: run() }
  } catch (e) {
    return { error: (e as Error).message }
  }
}
