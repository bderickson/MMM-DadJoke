import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import globals from "globals";

export default defineConfig([
	js.configs.recommended,
	{
		files: ["**/*.js"],
		languageOptions: {
			sourceType: "commonjs",
			globals: globals.node
		}
	},
	{
		// Runs in the browser as a plain script; MagicMirror provides Module.
		files: ["MMM-DadJoke.js"],
		languageOptions: {
			sourceType: "script",
			globals: {
				...Object.fromEntries(Object.keys(globals.node).map((name) => [name, "off"])),
				...globals.browser,
				Module: "readonly"
			}
		}
	}
]);
