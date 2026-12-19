"use strict";

const NodeHelper = require("node_helper");
const Log = require("logger");
const { fetchJoke } = require("./lib/fetch-joke");

// Timer jitter: a screen asking a moment before the interval is up still counts as due.
const TOLERANCE = 5 * 1000;

module.exports = NodeHelper.create({
	start() {
		// The helper owns the current joke for each module instance. Socket
		// notifications reach every connected browser, so if each browser fetched
		// its own joke, opening the mirror on a laptop would swap the joke on the
		// wall. Instead every screen gets the same joke, refreshed once per interval.
		this.current = new Map(); // identifier -> { joke, fetchedAt }
		this.inFlight = new Map(); // identifier -> Promise<joke|null>
	},

	async socketNotificationReceived(notification, payload) {
		if (notification !== "GET_JOKE") {
			return;
		}
		const joke = await this.currentJoke(payload);
		this.sendSocketNotification("JOKE_RESULT", { identifier: payload.identifier, joke });
	},

	async currentJoke(config) {
		const { identifier, updateInterval } = config;
		const current = this.current.get(identifier);
		if (current && Date.now() - current.fetchedAt < updateInterval - TOLERANCE) {
			return current.joke;
		}

		// Several screens can ask at once (e.g. after a server restart); share one request.
		if (!this.inFlight.has(identifier)) {
			// Timestamp the request, not the response: retries can take a while, and the
			// screen's next request comes one interval after it asked.
			const fetchedAt = Date.now();
			const request = fetchJoke({
				...config,
				log: (level, message) => Log[level](message) // MagicMirror prefixes the module name
			})
				.then((joke) => joke && { joke, fetchedAt })
				.finally(() => this.inFlight.delete(identifier));
			this.inFlight.set(identifier, request);
		}

		const fresh = await this.inFlight.get(identifier);
		if (fresh) {
			this.current.set(identifier, fresh);
			return fresh.joke;
		}
		// The API is down: keep showing the last joke rather than an error.
		return current?.joke ?? null;
	}
});
