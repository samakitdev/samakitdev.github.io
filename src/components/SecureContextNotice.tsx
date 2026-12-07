/** Shown by tools that need WebCrypto, which browsers disable on plain-HTTP origins. */
export default function SecureContextNotice() {
  if (globalThis.crypto?.subtle) return null
  return (
    <p role="alert" className="shrink-0 rounded-md border border-destructive p-3 text-sm text-destructive">
      This tool needs a secure connection. Open the app over HTTPS or from http://localhost.
    </p>
  )
}
