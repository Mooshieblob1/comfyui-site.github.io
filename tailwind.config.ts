import aspectRatio from '@tailwindcss/aspect-ratio';
import containerQueries from '@tailwindcss/container-queries';
import forms from '@tailwindcss/forms';
import typography from '@tailwindcss/typography';
import type { Config } from 'tailwindcss';

export default {
	content: ['./src/**/*.{html,js,svelte,ts}'],
	darkMode: 'class',
	theme: {
		extend: {
			colors: {
				blobyellow: '#FFCC00',
				bg: 'var(--bg)',
				'surface-950': 'var(--surface-950)',
				'surface-900': 'var(--surface-900)',
				'surface-800': 'var(--surface-800)',
				'border-700': 'var(--border-700)',
				'accent-300': 'var(--accent-300)',
				'accent-400': 'var(--accent-400)',
				'accent-500': 'var(--accent-500)',
				'accent-600': 'var(--accent-600)'
			},
			fontFamily: {
				sans: ['Hanken Grotesk', 'system-ui', 'sans-serif'],
				mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace']
			}
		}
	},
	plugins: [typography, forms, containerQueries, aspectRatio]
} as Config;
