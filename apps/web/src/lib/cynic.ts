/**
 * CYNIC Oracle Bridge — Tracing B&C UX to the sovereign cortex.
 */

const ADDR = process.env.CYNIC_REST_ADDR || "127.0.0.1:3030";
const API_KEY = process.env.CYNIC_API_KEY;

export async function observe(params: {
  tool: string;
  target?: string;
  domain?: string;
  status?: string;
  context?: string;
  value?: any;
  tags?: string[];
}): Promise<void> {
  if (!API_KEY) return;

  const body = {
    tool: params.tool,
    target: params.target ?? "poh",
    domain: params.domain ?? "chess",
    status: params.status ?? "info",
    project: "blitz-and-chill",
    agent_id: "ragnar-web-app",
    context: params.context,
    value: params.value,
    tags: ["poh", ...(params.tags ?? [])]
  };

  try {
    await fetch(`http://${ADDR}/observe`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${API_KEY}`
      },
      body: JSON.stringify(body)
    });
  } catch (err) {
    console.error("[CYNIC] Bridge error:", err);
  }
}
