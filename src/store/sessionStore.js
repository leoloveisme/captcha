/**
 * Captcha session storage — interface any backend can implement:
 *   create(id, answer, ttlSeconds) -> void
 *   verify(id, answer) -> boolean   (single-use: consumes the session either way)
 *   size() -> number                (for diagnostics)
 *   stop() -> void                  (release timers/connections)
 *
 * MemoryStore below is the default (fine for a single instance). If this
 * service is ever scaled horizontally, swap in a Redis-backed implementation
 * of the same interface — nothing above this layer needs to change.
 */
export class MemoryCaptchaStore {
  constructor({ cleanupIntervalMs = 30_000 } = {}) {
    this.sessions = new Map(); // id -> { answer, expiresAt }
    this.timer = setInterval(() => this.#sweep(), cleanupIntervalMs);
    this.timer.unref?.();
  }

  create(id, answer, ttlSeconds) {
    this.sessions.set(id, {
      answer: answer.toLowerCase(),
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  /** Single-use: the session is deleted whether the answer is right or wrong. */
  verify(id, answer) {
    const session = this.sessions.get(id);
    this.sessions.delete(id);

    if (!session) return false;
    if (Date.now() > session.expiresAt) return false;

    return session.answer === String(answer ?? '').trim().toLowerCase();
  }

  size() {
    return this.sessions.size;
  }

  #sweep() {
    const now = Date.now();
    for (const [id, session] of this.sessions) {
      if (now > session.expiresAt) this.sessions.delete(id);
    }
  }

  stop() {
    clearInterval(this.timer);
  }
}
