"use strict";

const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

// node_helper and logger only exist inside MagicMirror; stand in for them.
const stubs = {
	node_helper: { create: (definition) => ({ name: "MMM-DadJoke", ...definition }) },
	logger: { warn() {}, info() {} }
};
const originalLoad = Module._load;
Module._load = function (request, ...rest) {
	return Object.hasOwn(stubs, request) ? stubs[request] : originalLoad.call(this, request, ...rest);
};
const helper = require("../node_helper");
Module._load = originalLoad;

const HOUR = 60 * 60 * 1000;
const config = (identifier = "module_1_MMM-DadJoke") => ({
	identifier,
	apiUrl: "https://groandeck.com/api/v1/random",
	updateInterval: HOUR,
	maxLength: 0,
	maxAttempts: 5
});

// Answers each request with the next joke in `jokes`; null means a failed request.
function serveJokes(jokes) {
	let requests = 0;
	globalThis.fetch = async () => {
		const joke = jokes[requests++];
		return joke ? { ok: true, status: 200, json: async () => joke } : { ok: false, status: 503 };
	};
	return () => requests;
}

const joke = (n) => ({ setup: `Setup ${n}`, punchline: `Punchline ${n}` });

describe("node_helper", () => {
	const realFetch = globalThis.fetch;
	const realNow = Date.now;
	let now;

	beforeEach(() => {
		now = 0;
		Date.now = () => now;
		helper.start();
	});

	afterEach(() => {
		globalThis.fetch = realFetch;
		Date.now = realNow;
	});

	it("gives every screen the same joke until the interval is up", async () => {
		const requests = serveJokes([joke(1), joke(2)]);
		assert.deepEqual(await helper.currentJoke(config()), joke(1));

		now = 30 * 60 * 1000; // a second screen loads half an hour later
		assert.deepEqual(await helper.currentJoke(config()), joke(1));

		now = HOUR;
		assert.deepEqual(await helper.currentJoke(config()), joke(2));
		assert.equal(requests(), 2);
	});

	it("times the interval from when the request started, not when it finished", async () => {
		const requests = serveJokes([joke(1), joke(2)]);
		const slowFetch = globalThis.fetch;
		globalThis.fetch = async (...args) => {
			now += 90 * 1000; // retries against a slow API took a minute and a half
			return slowFetch(...args);
		};
		await helper.currentJoke(config());

		now = HOUR; // the screen's timer fires one interval after it asked
		assert.deepEqual(await helper.currentJoke(config()), joke(2));
		assert.equal(requests(), 2);
	});

	it("shares one request between screens that ask at the same time", async () => {
		const requests = serveJokes([joke(1)]);
		const answers = await Promise.all([helper.currentJoke(config()), helper.currentJoke(config())]);
		assert.deepEqual(answers, [joke(1), joke(1)]);
		assert.equal(requests(), 1);
	});

	it("keeps a separate joke for each module instance", async () => {
		serveJokes([joke(1), joke(2)]);
		assert.deepEqual(await helper.currentJoke(config("module_1_MMM-DadJoke")), joke(1));
		assert.deepEqual(await helper.currentJoke(config("module_2_MMM-DadJoke")), joke(2));
	});

	it("keeps showing the last joke when the API is down", async () => {
		serveJokes([joke(1), null]);
		await helper.currentJoke(config());
		now = HOUR;
		assert.deepEqual(await helper.currentJoke(config()), joke(1));
	});

	it("returns null when it has never had a joke", async () => {
		serveJokes([null]);
		assert.equal(await helper.currentJoke(config()), null);
	});

	it("replies with the instance's identifier", async () => {
		serveJokes([joke(1)]);
		const sent = [];
		helper.sendSocketNotification = (notification, payload) => sent.push([notification, payload]);
		await helper.socketNotificationReceived("GET_JOKE", config("module_7_MMM-DadJoke"));
		assert.deepEqual(sent, [["JOKE_RESULT", { identifier: "module_7_MMM-DadJoke", joke: joke(1) }]]);
	});
});
