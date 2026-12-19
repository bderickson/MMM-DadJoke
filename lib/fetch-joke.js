"use strict";

// Setup and punchline each render on their own line, so the longer one decides
// whether a joke fits.
function longestLine(joke) {
	return Math.max(joke.setup.length, joke.punchline.length);
}

function isJoke(value) {
	return typeof value?.setup === "string" && typeof value?.punchline === "string";
}

function jokeUrl(apiUrl, category) {
	if (!category) {
		return apiUrl;
	}
	const url = new URL(apiUrl);
	url.searchParams.set("category", category);
	return url.toString();
}

/**
 * Fetch a random joke. With maxLength set, keep asking (up to maxAttempts) until
 * one fits, since the API has no length filter.
 * @returns {Promise<object|null>} The first joke that fits, else the shortest one
 *   seen, else null if every request failed.
 */
async function fetchJoke({
	apiUrl,
	category = null,
	maxLength = 0,
	maxAttempts = 5,
	timeout = 10_000,
	fetch = globalThis.fetch,
	log = () => {}
}) {
	const url = jokeUrl(apiUrl, category);
	const attempts = maxLength > 0 ? Math.max(1, Math.floor(maxAttempts) || 1) : 1;
	let shortest = null;

	for (let attempt = 1; attempt <= attempts; attempt++) {
		let joke;
		try {
			const response = await fetch(url, { signal: AbortSignal.timeout(timeout) });
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}`);
			}
			joke = await response.json();
		} catch (error) {
			log("warn", `Request ${attempt}/${attempts} failed: ${error.message}`);
			continue;
		}

		if (!isJoke(joke)) {
			log("warn", `Request ${attempt}/${attempts} returned no setup/punchline`);
			continue;
		}

		if (maxLength <= 0 || longestLine(joke) <= maxLength) {
			return joke;
		}
		if (!shortest || longestLine(joke) < longestLine(shortest)) {
			shortest = joke;
		}
	}

	if (shortest) {
		log("info", `No joke within ${maxLength} characters in ${attempts} tries; using the shortest (${longestLine(shortest)})`);
	}
	return shortest;
}

module.exports = { fetchJoke, longestLine };
