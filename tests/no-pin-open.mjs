/* The server locks itself without a PIN (owner's order of 29 Dec 2026). A test of another part that runs it without one says so with this line:
   import "./no-pin-open.mjs";  The lock of a server WITH a PIN is never opened by it. tests/no-pin-shut.test.mjs proves that a server without this mark stays shut. */
globalThis[Symbol.for("engine-lock.tests")] = true;
