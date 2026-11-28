/** What to tell someone after they asked to resend an invite. */
export interface ResendOutcome {
  message: string;
  tone: "success" | "info" | "error";
}

/**
 * Reads the resend endpoint's answer. `null` means there was no session token to
 * send (signed out, or the token couldn't be fetched). A success whose body
 * can't be read is reported neutrally: the server may well have sent the email.
 */
export async function resendOutcome(res: Response | null): Promise<ResendOutcome> {
  if (!res) return { message: "Session expired. Please sign in again.", tone: "error" };
  if (!res.ok) return { message: "Couldn't resend the invite", tone: "error" };
  const data = (await res.json().catch(() => null)) as { sent?: boolean } | null;
  if (data?.sent === true) return { message: "Invite resent", tone: "success" };
  if (data?.sent === false) return { message: "Email isn't set up here, so nothing was sent", tone: "info" };
  return { message: "Resend requested", tone: "info" };
}
