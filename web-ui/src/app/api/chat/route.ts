import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";


type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function extractText(parts: unknown): string[] {
  if (!Array.isArray(parts)) return [];

  return parts.flatMap((part) =>
    isObject(part) && typeof part.text === "string"
      ? [part.text]
      : []
  );
}

function getAgentUrl(): string {
  const value = process.env.TRAVEL_AGENT_URL;

  if (!value) throw new Error("TRAVEL_AGENT_URL is missing.");

  const url = new URL(value);

  if (url.protocol !== "https:") {
    throw new Error("Travel Agent URL must use HTTPS.");
  }

  return url.toString().replace(/\/+$/, "");
}

export async function GET() {
  try {
    const response = await fetch(
      `${getAgentUrl()}/.well-known/agent-card.json`,
      { cache: "no-store", signal: AbortSignal.timeout(12000) }
    );

    if (!response.ok) {
      throw new Error(`Agent Card returned HTTP ${response.status}`);
    }

    const card: unknown = await response.json();

    if (!isObject(card)) throw new Error("Invalid Agent Card.");

    return NextResponse.json({
      connected: true,
      name: card.name ?? "Travel Agent",
      description: card.description ?? "",
      skills: Array.isArray(card.skills)
        ? card.skills.map((skill) =>
            isObject(skill) ? skill.name : null
          ).filter(Boolean)
        : [],
    });
  } catch (error) {
    return NextResponse.json(
      {
        connected: false,
        error: error instanceof Error ? error.message : "Agent unavailable",
      },
      { status: 503 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (!isObject(body) || typeof body.message !== "string") {
      return NextResponse.json(
        { error: "A message is required." },
        { status: 400 }
      );
    }

    const message = body.message.trim();

    if (!message || message.length > 4000) {
      return NextResponse.json(
        { error: "Message must contain between 1 and 4000 characters." },
        { status: 400 }
      );
    }

    const contextId =
      typeof body.contextId === "string" ? body.contextId : undefined;

    const userMessage: JsonObject = {
      messageId: randomUUID(),
      role: "ROLE_USER",
      parts: [{ text: message }],
    };

    if (contextId) userMessage.contextId = contextId;

    const rpcRequest = {
      jsonrpc: "2.0",
      id: randomUUID(),
      method: "SendMessage",
      params: { message: userMessage },
    };

    const response = await fetch(getAgentUrl(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "A2A-Version": "1.0",
      },
      body: JSON.stringify(rpcRequest),
      cache: "no-store",
      signal: AbortSignal.timeout(90000),
    });

    const data: unknown = await response.json();

    if (!response.ok) {
      throw new Error(`Travel Agent returned HTTP ${response.status}`);
    }

    if (!isObject(data)) throw new Error("Invalid A2A response.");

    if (isObject(data.error)) {
      throw new Error(String(data.error.message ?? "A2A request failed."));
    }

    const result = isObject(data.result) ? data.result : data;

    if (isObject(result.error)) {
      throw new Error(String(result.error.message ?? "A2A request failed."));
    }

    const task = isObject(result.task) ? result.task : result;
    const status = isObject(task.status) ? task.status : undefined;

    let text: string[] = [];

    if (Array.isArray(task.artifacts)) {
      text = task.artifacts.flatMap((artifact) =>
        isObject(artifact) ? extractText(artifact.parts) : []
      );
    }

    if (text.length === 0 && status && isObject(status.message)) {
      text = extractText(status.message.parts);
    }

    if (text.length === 0 && isObject(result.message)) {
      text = extractText(result.message.parts);
    }

    if (text.length === 0) {
      text = extractText(result.parts);
    }

    return NextResponse.json({
      text: text.join("\n\n") || "The agent completed the request without a text response.",
      contextId:
        (typeof task.contextId === "string" && task.contextId) ||
        (isObject(result.message) &&
          typeof result.message.contextId === "string"
          ? result.message.contextId
          : undefined),
      taskId: typeof task.id === "string" ? task.id : undefined,
      taskState: status?.state,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unexpected error.",
      },
      { status: 502 }
    );
  }
}
