// AgentMail adapter (server-side only — never import this from client components).
// Import-safe: no client is created and no environment variable is read until
// getAgentMailAdapter() or createAgentMailAdapter() is called.
import { AgentMailClient } from "agentmail";
import type { AgentMail } from "agentmail";

/** Subset of the AgentMail SDK that the adapter uses. Injectable for offline tests. */
export type AgentMailClientLike = {
  inboxes: {
    create(request?: AgentMail.inboxes.CreateInboxRequest): Promise<AgentMail.inboxes.Inbox>;
    get(inboxId: string): Promise<AgentMail.inboxes.Inbox>;
    messages: {
      send(
        inboxId: string,
        request: AgentMail.SendMessageRequest,
      ): Promise<AgentMail.SendMessageResponse>;
      reply(
        inboxId: string,
        messageId: string,
        request: AgentMail.ReplyToMessageRequest,
      ): Promise<AgentMail.SendMessageResponse>;
    };
  };
  websockets: {
    connect(): Promise<AgentMailSocketLike>;
  };
};

/** Subset of the SDK WebSocket used to receive `message.received` events. */
export type AgentMailSocketLike = {
  on(event: "open", callback: () => void): void;
  on(event: "message", callback: (message: unknown) => void): void;
  sendSubscribe(message: AgentMail.Subscribe): void;
  connect(): unknown;
  close(): void;
};

export type AgentMailAdapterOptions = {
  /** Reuse an existing inbox ID instead of creating a new inbox. */
  inboxId?: string;
  /** Display name used if the adapter has to create the inbox. */
  displayName?: string;
};

export type SendMessageInput = {
  to: string;
  subject: string;
  text: string;
  /** Human approval. Outbound mail is never sent unless this is true. */
  approved: boolean;
};

export type ReplyToMessageInput = {
  messageId: string;
  text: string;
  to?: string;
  /** Human approval. Replies are never sent unless this is true. */
  approved: boolean;
};

export type SentMessage = {
  messageId: string;
  threadId: string;
};

/** A received message kept for human review. Sender text is untrusted. */
export type PendingReply = {
  eventId: string;
  messageId: string;
  threadId: string;
  from: string;
  subject: string;
  text: string;
};

export type InboundResult =
  | { status: "pending"; pending: PendingReply }
  | {
      status: "ignored";
      reason: "untrusted-event" | "wrong-inbox" | "duplicate" | "self-mail";
    };

export type AgentMailAdapter = {
  ensureInbox(): Promise<AgentMail.inboxes.Inbox>;
  sendMessage(input: SendMessageInput): Promise<SentMessage>;
  replyToMessage(input: ReplyToMessageInput): Promise<SentMessage>;
  handleInboundEvent(rawEvent: unknown): Promise<InboundResult>;
  listPendingReplies(): PendingReply[];
  connectInbound(onResult?: (result: InboundResult) => void): Promise<AgentMailSocketLike>;
};

function addressOf(from: string): string {
  const match = from.match(/<([^>]+)>/);
  return (match ? match[1] : from).trim().toLowerCase();
}

/** Validates the event envelope before any message content is read. */
function isMessageReceivedEvent(value: unknown): value is AgentMail.MessageReceivedEvent {
  if (typeof value !== "object" || value === null) return false;
  const event = value as Record<string, unknown>;
  if (event.type !== "event" || event.eventType !== "message.received") return false;
  if (typeof event.eventId !== "string" || event.eventId.length === 0) return false;
  const message = event.message;
  if (typeof message !== "object" || message === null) return false;
  const msg = message as Record<string, unknown>;
  return (
    typeof msg.inboxId === "string" &&
    typeof msg.messageId === "string" &&
    typeof msg.threadId === "string" &&
    typeof msg.from === "string"
  );
}

export function createAgentMailAdapter(
  client: AgentMailClientLike,
  options: AgentMailAdapterOptions = {},
): AgentMailAdapter {
  let inboxPromise: Promise<AgentMail.inboxes.Inbox> | null = null;
  const seenEventIds = new Set<string>();
  const pendingReplies: PendingReply[] = [];

  async function ensureInbox(): Promise<AgentMail.inboxes.Inbox> {
    if (!inboxPromise) {
      inboxPromise = options.inboxId
        ? client.inboxes.get(options.inboxId)
        : client.inboxes.create(
            options.displayName ? { displayName: options.displayName } : undefined,
          );
      inboxPromise.catch(() => {
        inboxPromise = null;
      });
    }
    return inboxPromise;
  }

  async function sendMessage(input: SendMessageInput): Promise<SentMessage> {
    if (input.approved !== true) {
      throw new Error("Human approval is required before sending a message.");
    }
    const inbox = await ensureInbox();
    const response = await client.inboxes.messages.send(inbox.inboxId, {
      to: input.to,
      subject: input.subject,
      text: input.text,
    });
    return { messageId: response.messageId, threadId: response.threadId };
  }

  async function replyToMessage(input: ReplyToMessageInput): Promise<SentMessage> {
    if (input.approved !== true) {
      throw new Error("Human approval is required before replying to a message.");
    }
    const inbox = await ensureInbox();
    const request: AgentMail.ReplyToMessageRequest = input.to
      ? { to: input.to, text: input.text }
      : { text: input.text };
    const response = await client.inboxes.messages.reply(inbox.inboxId, input.messageId, request);
    return { messageId: response.messageId, threadId: response.threadId };
  }

  async function handleInboundEvent(rawEvent: unknown): Promise<InboundResult> {
    if (!isMessageReceivedEvent(rawEvent)) {
      return { status: "ignored", reason: "untrusted-event" };
    }
    const inbox = await ensureInbox();
    const event = rawEvent;
    if (event.message.inboxId !== inbox.inboxId) {
      return { status: "ignored", reason: "wrong-inbox" };
    }
    if (seenEventIds.has(event.eventId)) {
      return { status: "ignored", reason: "duplicate" };
    }
    seenEventIds.add(event.eventId);
    if (addressOf(event.message.from) === inbox.email.toLowerCase()) {
      return { status: "ignored", reason: "self-mail" };
    }
    // No automatic replies: keep the message as a plain-text draft for review.
    const pending: PendingReply = {
      eventId: event.eventId,
      messageId: event.message.messageId,
      threadId: event.message.threadId,
      from: event.message.from,
      subject: event.message.subject ?? "",
      text: event.message.text ?? event.message.extractedText ?? "",
    };
    pendingReplies.push(pending);
    return { status: "pending", pending };
  }

  async function connectInbound(
    onResult?: (result: InboundResult) => void,
  ): Promise<AgentMailSocketLike> {
    const inbox = await ensureInbox();
    const socket = await client.websockets.connect();
    socket.on("open", () => {
      socket.sendSubscribe({
        type: "subscribe",
        eventTypes: ["message.received"],
        inboxIds: [inbox.inboxId],
      });
    });
    socket.on("message", (message) => {
      void handleInboundEvent(message)
        .then((result) => onResult?.(result))
        .catch(() => onResult?.({ status: "ignored", reason: "untrusted-event" }));
    });
    socket.connect();
    return socket;
  }

  return {
    ensureInbox,
    sendMessage,
    replyToMessage,
    handleInboundEvent,
    listPendingReplies: () => pendingReplies.slice(),
    connectInbound,
  };
}

let liveAdapter: AgentMailAdapter | null = null;

/** Live factory: reads AGENTMAIL_API_KEY from the process environment on first use. */
export function getAgentMailAdapter(): AgentMailAdapter {
  if (!liveAdapter) {
    const apiKey = process.env.AGENTMAIL_API_KEY;
    if (!apiKey) {
      throw new Error("AGENTMAIL_API_KEY is not set.");
    }
    liveAdapter = createAgentMailAdapter(new AgentMailClient({ apiKey }));
  }
  return liveAdapter;
}
