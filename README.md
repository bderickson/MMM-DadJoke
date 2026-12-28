# MMM-DadJoke

A [MagicMirror²](https://magicmirror.builders) module that shows a dad joke from [GroanDeck](https://groandeck.com) and swaps in a new one every hour.

![MMM-DadJoke on a kitchen dashboard](screenshot.png)

## Installation

```bash
cd ~/MagicMirror/modules
git clone https://github.com/bderickson/MMM-DadJoke.git
```

There's no `npm install` step. The module has no dependencies, and the GroanDeck API is free and needs no key.

## Update

```bash
cd ~/MagicMirror/modules/MMM-DadJoke
git pull
```

## Configuration

Add it to the `modules` array in `config/config.js`:

```js
{
	module: "MMM-DadJoke",
	position: "top_right",
	config: {
		maxLength: 60
	}
},
```

| Option | Default | Description |
|---|---|---|
| `updateInterval` | `3600000` (1 hour) | How often to show a new joke, in milliseconds. |
| `animationSpeed` | `1000` | Fade time when the joke changes, in milliseconds. |
| `category` | `null` | Only show jokes from one category, e.g. `"animals"`. The list is at https://groandeck.com/api/v1/categories. |
| `maxLength` | `0` (off) | Max characters for the setup and for the punchline, each. Longer jokes are skipped. See below. |
| `maxAttempts` | `5` | How many jokes to try when looking for one within `maxLength`. |
| `showTags` | `false` | Show the joke's tags under the punchline. |
| `apiUrl` | `https://groandeck.com/api/v1/random` | The endpoint to fetch from. You shouldn't need to change this. |

## Keeping jokes on one line

Most jokes are short, but a long one wraps onto extra lines and shoves whatever is below it out of place. The GroanDeck API has no length filter, so the module handles it. With `maxLength` set, it skips any joke whose setup or punchline is longer and asks for another, up to `maxAttempts` times. If none fit, it shows the shortest one it saw.

With the default styles on a 24px base font, the punchline fits about 60 characters in the module's 800px width, so `maxLength: 60` keeps both lines on one row. About 95% of GroanDeck's jokes make the cut, so it rarely needs more than one request. If you change the font size or width, adjust it to match.

## Styling

Override any of these in `config/custom.css`:

| Selector | What it is |
|---|---|
| `.dad-joke` | The wrapper. `max-width: 800px`, centered. |
| `.dad-joke .setup` | The setup line, `1.2em`. |
| `.dad-joke .punchline` | The punchline, `1.35em` bold. |
| `.dad-joke .tags` | Tags, when `showTags` is on. |

## How it behaves

- **Every screen shows the same joke.** The module's server side owns the current joke, so opening your mirror in another browser shows the same one instead of swapping the joke on the wall.
- **It retries after a minute if the first fetch fails.** This is common right after boot, when the network isn't up yet.
- **If GroanDeck is down, the last joke stays up** rather than an error.
- **It pauses while hidden.** If another module (MMM-pages, for example) hides it, it stops asking for jokes until it's shown again.
- Requests time out after 10 seconds.

## Development

```bash
npm test
```

Tests use Node's built-in test runner (`node --test`), so there's nothing to install. You'll need Node 22 or newer (22.13+ for linting).

Linting uses ESLint, which does need an install:

```bash
npm install
npm run lint
```

`npm run lint:fix` fixes what it can automatically.

Pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

Jokes come from [GroanDeck](https://groandeck.com), which has a free public API. Go give them a visit.

The free tier allows 30 requests a minute with no key. With the default settings a mirror makes one request an hour, or up to `maxAttempts` (5) when `maxLength` is set, so you're nowhere near the limit.

## License

MIT. See [LICENSE](LICENSE).
