import assert from "node:assert/strict";
import { test } from "node:test";
import { suggestRating } from "../lib/rating";

test("waits for content and centers neutral text", () => {
  for (const draft of ["", "  ", "...", "!?"])
    assert.equal(suggestRating(draft), null);
  assert.equal(suggestRating("Read a book before work."), 5);
  assert.equal(suggestRating("Nothing special"), 5);
});

test("rates positive and difficult days and limits repeated signals", () => {
  assert.equal(suggestRating("Amazing! I felt happy and grateful."), 10);
  assert.equal(suggestRating("Awful day, stressed and exhausted."), 1);
  assert.equal(suggestRating("good ".repeat(2000)), suggestRating("good"));
  assert.ok(suggestRating("very happy")! > suggestRating("happy")!);
  assert.ok(suggestRating("goooood")! > 5);
});

test("handles local negation, clause boundaries and changes of tone", () => {
  assert.ok(suggestRating("I'm not feeling good.")! < 5);
  assert.ok(suggestRating("I didn’t enjoy today.")! < 5);
  assert.ok(suggestRating("Not bad.")! > 5);
  assert.ok(suggestRating("No. Happy now!")! > 5);
  assert.equal(suggestRating("A good morning and a bad evening"), 5);
  assert.ok(suggestRating("Bad morning, but a good evening")! > 5);
  assert.ok(suggestRating("Good morning, but a bad evening")! < 5);
});

test("recognizes emojis and common Hinglish phrases", () => {
  assert.ok(suggestRating("😊")! > 5);
  assert.ok(suggestRating("😭")! < 5);
  assert.ok(suggestRating("Aaj ka din bahut achha tha")! > 5);
  assert.ok(suggestRating("Aaj bahut kharab din tha")! < 5);
});
