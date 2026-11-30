import { outbound } from "@/lib/net";
import type { DraftChannel } from "@/lib/types";

export type Delivery = { status: "sent" | "recorded"; detail: string };

function rawEmail(from: string, to: string, subject: string, body: string): string {
  const message = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "",
    body,
  ].join("\r\n");
  return Buffer.from(message).toString("base64url");
}

export async function deliverMessage(
  input: { channel: DraftChannel; recipient: string; subject: string; body: string },
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = outbound,
): Promise<Delivery> {
  if (input.channel === "slack" && env.SLACK_WEBHOOK_URL) {
    const response = await fetchImpl(env.SLACK_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: `*${input.subject}*\n${input.body}` }),
    });
    if (!response.ok) throw new Error("Slack was not sent. The draft is still waiting.");
    return { status: "sent", detail: "Sent to Slack." };
  }
  if (input.channel === "email" && env.GMAIL_ACCESS_TOKEN) {
    const from = env.GMAIL_SENDER || "library@marlow.studio";
    const response = await fetchImpl("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.GMAIL_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw: rawEmail(from, input.recipient, input.subject, input.body) }),
    });
    if (!response.ok) throw new Error("Email was not sent. The draft is still waiting.");
    return { status: "sent", detail: "Sent by email." };
  }
  return {
    status: "recorded",
    detail: "Recorded in the studio log. No message left this demo, because no sending token is set.",
  };
}
