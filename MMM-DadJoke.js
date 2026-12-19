/* MagicMirror² module: MMM-DadJoke
 * Shows a dad joke from GroanDeck (https://groandeck.com), refreshed on an interval.
 * Front-end files share one global scope with every other module, so nothing
 * lives outside Module.register.
 */

Module.register("MMM-DadJoke", {
	defaults: {
		updateInterval: 60 * 60 * 1000, // 1 hour
		animationSpeed: 1000,
		category: null, // e.g. "animals"; see https://groandeck.com/api/v1/categories
		maxLength: 0, // max characters for the setup and the punchline (each); 0 = no limit
		maxAttempts: 5, // jokes to try when looking for one within maxLength
		showTags: false,
		apiUrl: "https://groandeck.com/api/v1/random"
	},

	retryDelay: 60 * 1000,

	start() {
		this.joke = null;
		this.failed = false;
		this.retryTimer = null;
		this.refreshTimer = null;
		this.startTimer();
	},

	// MagicMirror calls suspend() when the module is hidden (e.g. by MMM-pages) and
	// resume() when it's shown again. No point fetching jokes nobody can see.
	suspend() {
		clearInterval(this.refreshTimer);
		clearTimeout(this.retryTimer);
		this.refreshTimer = null;
		this.retryTimer = null;
	},

	resume() {
		if (!this.refreshTimer) {
			this.startTimer(); // the helper answers from its cache unless a new joke is due
		}
	},

	startTimer() {
		this.requestJoke();
		this.refreshTimer = setInterval(() => this.requestJoke(), this.config.updateInterval);
	},

	getStyles() {
		return ["MMM-DadJoke.css"];
	},

	requestJoke() {
		const { apiUrl, category, maxLength, maxAttempts, updateInterval } = this.config;
		this.sendSocketNotification("GET_JOKE", {
			identifier: this.identifier,
			apiUrl,
			category,
			maxLength,
			maxAttempts,
			updateInterval
		});
	},

	socketNotificationReceived(notification, payload) {
		// The helper replies to every browser and every instance; only take our own.
		if (notification !== "JOKE_RESULT" || payload.identifier !== this.identifier) {
			return;
		}

		if (!payload.joke) {
			// Usually the network isn't up yet (e.g. right after boot). Try again soon
			// rather than waiting a full interval.
			clearTimeout(this.retryTimer);
			if (this.refreshTimer) { // not while hidden; resume() asks again
				this.retryTimer = setTimeout(() => this.requestJoke(), this.retryDelay);
			}
			if (!this.joke && !this.failed) {
				this.failed = true;
				this.updateDom();
			}
			return;
		}

		clearTimeout(this.retryTimer);
		const unchanged = this.joke && payload.joke.setup === this.joke.setup && payload.joke.punchline === this.joke.punchline;
		if (unchanged) {
			return; // another screen asked; nothing changed, so don't re-animate
		}
		this.joke = payload.joke;
		this.failed = false;
		this.updateDom(this.config.animationSpeed);
	},

	getDom() {
		const wrapper = document.createElement("div");
		wrapper.className = "dad-joke";

		if (!this.joke) {
			wrapper.classList.add("dimmed", "light", "small");
			wrapper.textContent = this.failed ? "Dad joke unavailable" : "Loading dad joke…";
			return wrapper;
		}

		const line = (className, text) => {
			const div = document.createElement("div");
			div.className = className;
			div.textContent = text;
			return div;
		};

		wrapper.append(line("setup", this.joke.setup), line("punchline", this.joke.punchline));
		if (this.config.showTags && this.joke.tags?.length) {
			wrapper.append(line("tags", this.joke.tags.join(", ")));
		}
		return wrapper;
	}
});
