// Offline test for the AgentMail adapter. Uses a fake SDK client; no network, no API key.
import assert from "node:assert/strict";
import test from "node:test";
import type { AgentMail } from "agentmail";
import {
  createAgentMailAdapter,
  type AgentMailClientLike,
  type AgentMailSocketLike,
} from "./agentmail.ts";

const INBOX_ID = "inbox_123";
const INBOX_EMAIL = "assistant@agentmail.to";

type FakeState = {
  createCalls: number;
  sendCalls: Array<{ inboxId: string; request: AgentMail.SendMessageRequest }>;
  replyCalls: Array<{
    inboxId: string;
    messageId: string;
    request: AgentMail.ReplyToMessageRequest;
  }>;
  subscribeCalls: AgentMail.Subscribe[];
  sockets: FakeSocket[];
};

class FakeSocket implements AgentMailSocketLike {
  handlers: { open?: () => void; message?: (message: unknown) => void } = {};
  connected = false;
  state: FakeState;

  constructor(state: FakeState) {
    this.state = state;
  }
  on(event: "open", callback: () => void): void;
  on(event: "message", callback: (message: unknown) => void): void;
  on(event: "open" | "message", callback: (() => void) | ((message: unknown) => void)): void {
    if (event === "open") this.handlers.open = callback as () => void;
    else this.handlers.message = callback as (message: unknown) => void;
  }
  sendSubscribe(message: AgentMail.Subscribe): void {
    this.state.subscribeCalls.push(message);
  }
  connect(): unknown {
    this.connected = true;
    return this;
  }
  close(): void {}
  emitOpen(): void {
    this.handlers.open?.();
  }
  emitMessage(message: unknown): void {
    this.handlers.message?.(message);
  }
}

function createFakeClient() {
  const state: FakeState = {
    createCalls: 0,
    sendCalls: [],
    replyCalls: [],
    subscribeCalls: [],
    sockets: [],
  };
  const inbox: AgentMail.inboxes.Inbox = {
    podId: "pod_1",
    inboxId: INBOX_ID,
    email: INBOX_EMAIL,
    updatedAt: new Date(0),
    createdAt: new Date(0),
  };
  const client: AgentMailClientLike = {
    inboxes: {
      async create(request) {
        state.createCalls += 1;
        if (request?.displayName) inbox.displayName = request.displayName;
        return { ...inbox };
      },
      async get(inboxId) {
        if (inboxId !== INBOX_ID) throw new Error("not found");
        return { ...inbox };
      },
      messages: {
        async send(inboxId, request) {
          state.sendCalls.push({ inboxId, request });
          return { messageId: "msg_out_1", threadId: "thread_out_1" };
        },
        async reply(inboxId, messageId, request) {
          state.replyCalls.push({ inboxId, messageId, request });
          return { messageId: "msg_reply_1", threadId: "thread_in_1" };
        },
      },
    },
    websockets: {
      async connect() {
        const socket = new FakeSocket(state);
        state.sockets.push(socket);
        return socket;
      },
    },
  };
  return { client, state };
}

function inboundEvent(eventId: string, overrides: Partial<AgentMail.ReceivedMessage> = {}) {
  const message: AgentMail.ReceivedMessage = {
    inboxId: INBOX_ID,
    threadId: "thread_in_1",
    messageId: "msg_in_1",
    labels: [],
    timestamp: new Date(0),
    from: "student@example.com",
    to: [INBOX_EMAIL],
    subject: "سؤال عن الدرس",
    text: "متى موعد الامتحان؟",
    size: 100,
    updatedAt: new Date(0),
    createdAt: new Date(0),
    ...overrides,
  };
  return {
    type: "event" as const,
    eventType: "message.received" as const,
    eventId,
    message,
    thread: {
      inboxId: INBOX_ID,
      threadId: "thread_in_1",
      labels: [],
      timestamp: new Date(0),
      senders: [message.from],
      recipients: [INBOX_EMAIL],
      lastMessageId: message.messageId,
      messageCount: 1,
      size: 100,
      updatedAt: new Date(0),
      createdAt: new Date(0),
    },
  };
}

test("creates the inbox once and reuses its ID", async () => {
  const { client, state } = createFakeClient();
  const adapter = createAgentMailAdapter(client, { displayName: "منصة البرمجة" });
  const first = await adapter.ensureInbox();
  const second = await adapter.ensureInbox();
  assert.equal(state.createCalls, 1);
  assert.equal(first.inboxId, INBOX_ID);
  assert.equal(second.inboxId, INBOX_ID);
});

test("approved send routes through this inbox and returns thread ID", async () => {
  const { client, state } = createFakeClient();
  const adapter = createAgentMailAdapter(client);
  const result = await adapter.sendMessage({
    to: "student@example.com",
    subject: "موعد الامتحان",
    text: "الامتحان يوم الأحد.",
    approved: true,
  });
  assert.equal(state.sendCalls.length, 1);
  assert.equal(state.sendCalls[0].inboxId, INBOX_ID);
  assert.equal(state.sendCalls[0].request.to, "student@example.com");
  assert.deepEqual(result, { messageId: "msg_out_1", threadId: "thread_out_1" });
});

test("approved reply routes through this inbox with the inbound message ID", async () => {
  const { client, state } = createFakeClient();
  const adapter = createAgentMailAdapter(client);
  const result = await adapter.replyToMessage({
    messageId: "msg_in_1",
    to: "student@example.com",
    text: "شكرًا لسؤالك.",
    approved: true,
  });
  assert.equal(state.replyCalls.length, 1);
  assert.equal(state.replyCalls[0].inboxId, INBOX_ID);
  assert.equal(state.replyCalls[0].messageId, "msg_in_1");
  assert.equal(state.replyCalls[0].request.text, "شكرًا لسؤالك.");
  assert.deepEqual(result, { messageId: "msg_reply_1", threadId: "thread_in_1" });
});

test("missing approval produces zero sends and zero replies", async () => {
  const { client, state } = createFakeClient();
  const adapter = createAgentMailAdapter(client);
  await assert.rejects(
    adapter.sendMessage({ to: "a@example.com", subject: "s", text: "t", approved: false }),
    /approval/i,
  );
  await assert.rejects(
    adapter.replyToMessage({ messageId: "msg_in_1", text: "t", approved: false }),
    /approval/i,
  );
  assert.equal(state.sendCalls.length, 0);
  assert.equal(state.replyCalls.length, 0);
});

test("inbound event creates one pending reply; duplicate event ID is ignored", async () => {
  const { client, state } = createFakeClient();
  const adapter = createAgentMailAdapter(client);
  const event = inboundEvent("evt_1");

  const first = await adapter.handleInboundEvent(event);
  assert.equal(first.status, "pending");
  assert.equal(adapter.listPendingReplies().length, 1);
  assert.equal(adapter.listPendingReplies()[0].messageId, "msg_in_1");
  assert.equal(adapter.listPendingReplies()[0].threadId, "thread_in_1");
  assert.equal(adapter.listPendingReplies()[0].text, "متى موعد الامتحان؟");

  const duplicate = await adapter.handleInboundEvent(event);
  assert.deepEqual(duplicate, { status: "ignored", reason: "duplicate" });
  assert.equal(adapter.listPendingReplies().length, 1);
  assert.equal(state.sendCalls.length, 0);
  assert.equal(state.replyCalls.length, 0);
});

test("wrong inbox and self-mail produce no pending reply", async () => {
  const { client } = createFakeClient();
  const adapter = createAgentMailAdapter(client);

  const wrongInbox = await adapter.handleInboundEvent(
    inboundEvent("evt_wrong", { inboxId: "inbox_other" }),
  );
  assert.deepEqual(wrongInbox, { status: "ignored", reason: "wrong-inbox" });

  const selfMail = await adapter.handleInboundEvent(
    inboundEvent("evt_self", { from: `Assistant <${INBOX_EMAIL}>` }),
  );
  assert.deepEqual(selfMail, { status: "ignored", reason: "self-mail" });

  assert.equal(adapter.listPendingReplies().length, 0);
});

test("untrusted events are rejected before content is parsed", async () => {
  const { client } = createFakeClient();
  const adapter = createAgentMailAdapter(client);

  for (const bad of [
    null,
    "message.received",
    { type: "event", eventType: "message.received.spam", eventId: "e1", message: {} },
    { type: "event", eventType: "message.received" },
    { type: "subscribed" },
  ]) {
    const result = await adapter.handleInboundEvent(bad);
    assert.deepEqual(result, { status: "ignored", reason: "untrusted-event" });
  }
  assert.equal(adapter.listPendingReplies().length, 0);
});

test("connectInbound subscribes to this inbox over the SDK WebSocket and only drafts", async () => {
  const { client, state } = createFakeClient();
  const adapter = createAgentMailAdapter(client);
  const results: string[] = [];
  const socket = (await adapter.connectInbound((result) => results.push(result.status))) as FakeSocket;

  assert.equal(socket.connected, true);
  socket.emitOpen();
  assert.deepEqual(state.subscribeCalls, [
    { type: "subscribe", eventTypes: ["message.received"], inboxIds: [INBOX_ID] },
  ]);

  socket.emitMessage(inboundEvent("evt_ws"));
  await new Promise((resolve) => setImmediate(resolve));

  assert.deepEqual(results, ["pending"]);
  assert.equal(adapter.listPendingReplies().length, 1);
  assert.equal(state.sendCalls.length, 0);
  assert.equal(state.replyCalls.length, 0);
});
