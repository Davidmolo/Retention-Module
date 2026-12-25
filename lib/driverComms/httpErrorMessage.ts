/** User-facing message when the API returns HTML/plain instead of JSON. */
export function driverCommsHttpErrorMessage(
  status: number,
  context: "broadcast" | "campaign" = "broadcast",
): string {
  if (status === 413) {
    return (
      "Upload too large for the server gateway (HTTP 413). Each attachment can be up to 5 MB; " +
      "try a smaller image or send text only, then retry."
    );
  }
  if (status === 504 || status === 502) {
    const extra =
      context === "broadcast"
        ? " Some texts may still have been sent; check Driver inbox threads."
        : "";
    return `Server returned an error page (HTTP ${status}).${extra}`;
  }
  return `Server returned an error page (HTTP ${status}).`;
}