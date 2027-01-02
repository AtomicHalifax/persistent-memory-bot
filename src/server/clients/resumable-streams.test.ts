import { once } from "node:events";
import { createServer, type Socket } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createResumableStreams } from "~/server/clients/resumable-streams";

afterEach(() => vi.restoreAllMocks());

describe("createResumableStreams", () => {
  it("fails fast instead of reconnecting forever when Redis is down", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const streams = createResumableStreams("redis://127.0.0.1:1", 200);
    const started = Date.now();
    await expect(streams.resumeExistingStream("stream-1")).rejects.toThrow();
    // A second call tries again rather than reusing a dead connection.
    await expect(streams.resumeExistingStream("stream-1")).rejects.toThrow();
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it("fails fast when Redis accepts the connection and never answers, and closes it", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const sockets: Socket[] = [];
    // Reads and drops every command, like a Redis that never answers; reading lets it see the client close.
    const paused = createServer((socket) => {
      sockets.push(socket);
      socket.resume();
    });
    paused.listen(0, "127.0.0.1");
    await once(paused, "listening");
    const address = paused.address();
    if (address === null || typeof address === "string")
      throw new Error("no port");
    const streams = createResumableStreams(
      `redis://127.0.0.1:${address.port}`,
      200,
    );
    const started = Date.now();
    await expect(streams.resumeExistingStream("stream-1")).rejects.toThrow(
      "redis connect timed out",
    );
    expect(Date.now() - started).toBeLessThan(2000);
    await vi.waitFor(() => {
      expect(sockets.length).toBeGreaterThan(0);
      expect(sockets.every((socket) => socket.closed)).toBe(true);
    });
    paused.close();
  });

  it("starts over after Redis went away, and keeps using a live connection", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const sockets: Socket[] = [];
    // Enough of Redis to connect and look a stream up: "no such key" to GET, OK to the rest.
    const server = createServer((socket) => {
      sockets.push(socket);
      socket.on("data", (data) => {
        const commands = data.toString().match(/\*\d+\r\n\$\d+\r\n\w+/g) ?? [];
        socket.write(
          commands
            .map((command) => (command.endsWith("GET") ? "$-1\r\n" : "+OK\r\n"))
            .join(""),
        );
      });
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    if (address === null || typeof address === "string")
      throw new Error("no port");
    const streams = createResumableStreams(
      `redis://127.0.0.1:${address.port}`,
      500,
    );
    await streams.resumeExistingStream("stream-1");
    await streams.resumeExistingStream("stream-1");
    expect(sockets).toHaveLength(2);

    sockets.forEach((socket) => socket.destroy());
    await vi.waitFor(() =>
      expect(streams.resumeExistingStream("stream-1")).resolves.toBeUndefined(),
    );
    expect(sockets).toHaveLength(4);
    sockets.forEach((socket) => socket.destroy());
    server.close();
  });
});
