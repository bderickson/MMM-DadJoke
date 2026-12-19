"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { fetchJoke, longestLine } = require("../lib/fetch-joke");

const API = "https://groandeck.com/api/v1/random";

const joke = (setup, punchline) => ({ setup, punchline, tags: [] });

// A fetch stand-in that plays back `responses` in order and records each URL.
// Each response is a joke object, an { status } error, or an Error to throw.
function fakeFetch(responses) {
	const calls = [];
	const fetch = async (url) => {
		calls.push(url);
		const next = responses[calls.length - 1];
		if (next instanceof Error) {
			throw next;
		}
		if (next.status) {
			return { ok: false, status: next.status, json: async () => ({}) };
		}
		return { ok: true, status: 200, json: async () => next };
	};
	return { fetch, calls };
}

describe("longestLine", () => {
	it("measures the longer of setup and punchline", () => {
		assert.equal(longestLine(joke("12345", "123")), 5);
		assert.equal(longestLine(joke("1", "1234567")), 7);
	});
});

describe("fetchJoke", () => {
	it("makes one request when there is no length limit", async () => {
		const long = joke("x".repeat(200), "y");
		const { fetch, calls } = fakeFetch([long]);
		assert.deepEqual(await fetchJoke({ apiUrl: API, fetch }), long);
		assert.equal(calls.length, 1);
	});

	it("skips jokes over maxLength until one fits", async () => {
		const fits = joke("short", "fits");
		const { fetch, calls } = fakeFetch([joke("x".repeat(80), "y"), joke("a", "b".repeat(70)), fits]);
		assert.deepEqual(await fetchJoke({ apiUrl: API, maxLength: 60, fetch }), fits);
		assert.equal(calls.length, 3);
	});

	it("falls back to the shortest joke when none fit", async () => {
		const medium = joke("x".repeat(65), "y");
		const { fetch, calls } = fakeFetch([joke("x".repeat(90), "y"), medium, joke("x".repeat(70), "y")]);
		assert.deepEqual(await fetchJoke({ apiUrl: API, maxLength: 60, maxAttempts: 3, fetch }), medium);
		assert.equal(calls.length, 3);
	});

	it("retries past HTTP errors, network errors and malformed responses", async () => {
		const good = joke("a", "b");
		const { fetch, calls } = fakeFetch([{ status: 503 }, new TypeError("fetch failed"), { message: "nope" }, good]);
		assert.deepEqual(await fetchJoke({ apiUrl: API, maxLength: 60, fetch }), good);
		assert.equal(calls.length, 4);
	});

	it("returns null when every request fails", async () => {
		const { fetch } = fakeFetch([{ status: 500 }, { status: 500 }]);
		assert.equal(await fetchJoke({ apiUrl: API, maxLength: 60, maxAttempts: 2, fetch }), null);
	});

	it("still makes a request when maxAttempts isn't a number", async () => {
		const { fetch, calls } = fakeFetch([joke("a", "b")]);
		assert.deepEqual(await fetchJoke({ apiUrl: API, maxLength: 60, maxAttempts: "five", fetch }), joke("a", "b"));
		assert.equal(calls.length, 1);
	});

	it("adds the category to the request URL", async () => {
		const { fetch, calls } = fakeFetch([joke("a", "b")]);
		await fetchJoke({ apiUrl: API, category: "animals", fetch });
		assert.equal(calls[0], `${API}?category=animals`);
	});

	it("logs failed attempts", async () => {
		const messages = [];
		const { fetch } = fakeFetch([{ status: 429 }, joke("a", "b")]);
		await fetchJoke({ apiUrl: API, maxLength: 60, fetch, log: (level, message) => messages.push([level, message]) });
		assert.deepEqual(messages, [["warn", "Request 1/5 failed: HTTP 429"]]);
	});
});
