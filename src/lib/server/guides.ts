// Loads Markdown guides from /guides/*.md at build time and renders them with
// sanitized HTML, anchor links, copyable code blocks, callouts, and flow diagrams.
import { Marked, type Tokens } from 'marked';
import GithubSlugger from 'github-slugger';
import { GUIDE_GROUPS, PAGE_META, type GuideLevel } from '$lib/guide/meta';
import { REPO_URL, UPDATED_ISO } from '$lib/site';
import { withFigures, type HeadingEntry } from './figures';

export interface GuidePage {
	slug: string;
	file: string;
	title: string;
	group: string;
	icon: string;
	level?: GuideLevel;
	blurb: string;
	description: string;
	minutes: number;
	words: number;
	headings: HeadingEntry[];
	html: string;
	markdown: string;
	editUrl: string;
}

export interface SearchEntry {
	s: string;
	t: string;
	h: string;
	a: string;
	x: string;
}

const files = import.meta.glob('/guides/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
}) as Record<string, string>;

const rawBySlug = new Map<string, string>();
for (const [path, text] of Object.entries(files)) {
	const slug = path.split('/').pop()!.replace(/\.md$/, '');
	rawBySlug.set(slug, text.replace(/\r\n/g, '\n'));
}

const escapeHtml = (s: string) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Allows only http(s), relative paths (/), or fragment anchors (#). */
function safeHref(rawUrl: string): string {
	const value = rawUrl.trim();
	if (!value) return '#';
	if (value.startsWith('#')) return value;
	if (value.startsWith('/') && !value.startsWith('//')) return value;

	// Rewrite relative sibling markdown links like "./models-and-loras.md#lora"
	const localGuide = value.match(/^(?:\.\/)?([a-z0-9-]+)\.md(#.*)?$/i);
	if (localGuide && PAGE_META.has(localGuide[1])) {
		return `/guides/${localGuide[1]}${localGuide[2] ?? ''}`;
	}

	try {
		const parsed = new URL(value);
		return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '#';
	} catch {
		return '#';
	}
}

function safeImageSrc(rawSrc: string): string {
	const value = rawSrc.trim();
	if (!value) return '';
	if (value.startsWith('/') && !value.startsWith('//')) return value;
	try {
		const parsed = new URL(value);
		return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '';
	} catch {
		return '';
	}
}

function plain(md: string): string {
	return md
		.replace(/```[\s\S]*?```/g, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/!\[[^\]]*\]\([^)]*\)/g, '')
		.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
		.replace(/`([^`]+)`/g, '$1')
		.replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, '$1')
		.replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
		.replace(/^\|?[\s:|-]+\|?$/gm, '')
		.replace(/\|/g, ' ')
		.replace(/\\(.)/g, '$1')
		.replace(/\s+/g, ' ')
		.trim();
}

function firstParagraph(markdown: string): string | undefined {
	return markdown
		.replace(/^#\s+.+$/m, '')
		.split(/\n\s*\n/)
		.map((p) => p.trim())
		.find((p) => p && !/^(#|\||```|[-*]\s|\d+\.\s|<|!\[|\[!\[|---|>)/.test(p));
}

function truncate(s: string, n: number): string {
	if (s.length <= n) return s;
	const cut = s.slice(0, n);
	const space = cut.lastIndexOf(' ');
	return (space > 0 ? cut.slice(0, space) : cut) + '...';
}

const COMMENT_LANGS = new Set([
	'bash',
	'sh',
	'shell',
	'powershell',
	'ps1',
	'yaml',
	'yml',
	'python',
	'py',
	'dockerfile',
	'env',
	''
]);

function renderMarkdown(md: string): { html: string; headings: HeadingEntry[] } {
	const slugger = new GithubSlugger();
	const headings: HeadingEntry[] = [];
	const marked = new Marked({ gfm: true });

	marked.use({
		renderer: {
			// Escape raw HTML blocks in Markdown so untrusted markup can never execute.
			html({ text }: Tokens.HTML | Tokens.Tag) {
				return escapeHtml(text);
			},
			heading({ tokens, depth, text }: Tokens.Heading) {
				const inner = this.parser.parseInline(tokens);
				const label = plain(text);
				const id = slugger.slug(label);
				if (depth === 1) return '';
				if (depth <= 3) headings.push({ depth, text: label, id });
				return `<h${depth} id="${escapeHtml(id)}"><a class="wk-anchor" href="#${escapeHtml(id)}" aria-label="Link to this section">#</a>${inner}</h${depth}>\n`;
			},
			code({ text, lang }: Tokens.Code) {
				const language = (lang || '').trim().split(/\s/)[0].toLowerCase();
				let body = escapeHtml(text);
				if (COMMENT_LANGS.has(language)) {
					body = body.replace(/^(\s*#.*)$/gm, '<span class="wk-c">$1</span>');
				}
				const label = language || 'text';
				return `<div class="wk-code"><div class="wk-code-bar"><span>${escapeHtml(label)}</span><button type="button" class="wk-copy" data-copy>Copy</button></div><pre><code>${body}</code></pre></div>\n`;
			},
			blockquote({ tokens }: Tokens.Blockquote) {
				const body = this.parser.parse(tokens);
				const alert = body.match(/^<p>\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i);
				const kind = alert ? alert[1].toLowerCase() : 'note';
				const clean = alert ? body.replace(alert[0], '<p>') : body;
				return `<aside class="wk-callout wk-${escapeHtml(kind)}">${clean}</aside>\n`;
			},
			image({ href, title, text }: Tokens.Image) {
				const src = safeImageSrc(href);
				if (!src) return '';
				const t = title ? ` title="${escapeHtml(title)}"` : '';
				return `<img src="${escapeHtml(src)}" alt="${escapeHtml(text)}"${t} loading="lazy" decoding="async" />`;
			},
			link({ href, title, tokens }: Tokens.Link) {
				const text = this.parser.parseInline(tokens);
				const url = safeHref(href.replace(/&amp;/g, '&'));
				const external = /^https?:\/\//i.test(url);
				const t = title ? ` title="${escapeHtml(title)}"` : '';
				return external
					? `<a href="${escapeHtml(url)}"${t} target="_blank" rel="noopener noreferrer" class="wk-ext">${text}</a>`
					: `<a href="${escapeHtml(url)}"${t}>${text}</a>`;
			}
		}
	});

	const parsedHtml = (marked.parse(md) as string)
		.replace(/<table>/g, '<div class="wk-table"><table>')
		.replace(/<\/table>/g, '</table></div>');

	return { html: parsedHtml, headings };
}

const GUIDE_SLUGS = GUIDE_GROUPS.flatMap((g) => g.pages)
	.map((p) => p.slug)
	.filter((s) => s !== '' && rawBySlug.has(s));

const pages = new Map<string, GuidePage>();

for (const slug of GUIDE_SLUGS) {
	const meta = PAGE_META.get(slug)!;
	const markdown = rawBySlug.get(slug)!;
	const { html, headings } = renderMarkdown(markdown);
	const firstPara = firstParagraph(markdown);
	const words = plain(markdown).split(/\s+/).filter(Boolean).length;
	pages.set(slug, {
		slug,
		file: `guides/${slug}.md`,
		title: meta.title,
		group: meta.group,
		icon: meta.icon,
		level: meta.level,
		blurb: meta.blurb,
		description: firstPara ? truncate(plain(firstPara), 180) : meta.blurb,
		minutes: Math.max(1, Math.round(words / 220)),
		words,
		headings,
		html: withFigures(slug, html, headings),
		markdown,
		editUrl: `${REPO_URL}/blob/main/guides/${slug}.md`
	});
}

export const nav = GUIDE_GROUPS.map((g) => ({
	title: g.title,
	icon: g.icon,
	pages: g.pages
		.filter((p) => p.slug === '' || pages.has(p.slug))
		.map((p) => {
			if (p.slug === '') {
				return {
					slug: '',
					title: p.title,
					icon: p.icon,
					blurb: p.blurb,
					minutes: 2,
					level: undefined as GuideLevel | undefined
				};
			}
			const gp = pages.get(p.slug)!;
			return {
				slug: gp.slug,
				title: gp.title,
				icon: gp.icon,
				blurb: gp.blurb,
				minutes: gp.minutes,
				level: gp.level
			};
		})
}));

export function getPage(slug: string): GuidePage | null {
	return pages.get(slug) ?? null;
}

export function guideSlugs(): string[] {
	return GUIDE_SLUGS;
}

export function hrefFor(slug: string): string {
	return slug === '' ? '/' : `/guides/${slug}`;
}

export function rawHrefFor(slug: string): string {
	return `/guides/${slug}.md`;
}

export function neighbours(slug: string) {
	const order = ['', ...GUIDE_SLUGS];
	const i = order.indexOf(slug);
	const brief = (s: string | undefined) => {
		if (s === undefined) return null;
		if (s === '') return { slug: '', title: 'Overview', href: '/' };
		const p = pages.get(s);
		return p ? { slug: s, title: p.title, href: `/guides/${s}` } : null;
	};
	return {
		prev: i > 0 ? brief(order[i - 1]) : null,
		next: i >= 0 && i < order.length - 1 ? brief(order[i + 1]) : null
	};
}

export function stats() {
	let words = 0;
	for (const p of pages.values()) words += p.words;
	return {
		pages: pages.size,
		words,
		minutes: Math.max(1, Math.round(words / 220))
	};
}

export function searchIndex(): SearchEntry[] {
	const entries: SearchEntry[] = [
		{
			s: '',
			t: 'Overview',
			h: '',
			a: '',
			x: 'ComfyUI Guide roadmap, pipeline diagram, quick start cards, gallery, and Markdown exports for LLMs.'
		}
	];
	for (const p of pages.values()) {
		const slugger = new GithubSlugger();
		const sections: { heading: string; id: string; lines: string[] }[] = [
			{ heading: '', id: '', lines: [] }
		];
		let inCode = false;
		for (const line of p.markdown.split('\n')) {
			if (/^```/.test(line)) inCode = !inCode;
			const h = !inCode && line.match(/^(#{1,6})\s+(.+)$/);
			if (h && h[1].length === 1) continue;
			if (h) {
				const text = plain(h[2]);
				const id = slugger.slug(text);
				if (h[1].length <= 3) sections.push({ heading: text, id, lines: [] });
				else sections[sections.length - 1].lines.push(text);
				continue;
			}
			sections[sections.length - 1].lines.push(line);
		}
		for (const s of sections) {
			const text = plain(s.lines.join('\n'));
			if (!text && !s.heading) continue;
			entries.push({ s: p.slug, t: p.title, h: s.heading, a: s.id, x: text });
		}
	}
	return entries;
}

export function fullMarkdown(origin: string): string {
	const parts = [
		`# ComfyUI Guide (complete)\n\nEvery page of ComfyUI Guide (${origin}) in one plain-ASCII Markdown document.\nUpdated: ${UPDATED_ISO}\nRepository: ${REPO_URL}\n`
	];
	for (const p of pages.values()) {
		const meta = [`Page: ${p.title}`, `${origin}${hrefFor(p.slug)}`];
		if (p.level) meta.push(`Level: ${p.level}`);
		parts.push(`\n\n---\n\n<!-- ${meta.join(' | ')} -->\n\n${p.markdown.trim()}\n`);
	}
	return parts.join('');
}

export function llmsIndex(origin: string): string {
	const lines = [
		'# ComfyUI Guide',
		'',
		'> Practical, up-to-date ComfyUI documentation covering installation, node graph fundamentals, classic and modern split-weight workflows, LoRAs and quantization, sampling, inpainting, ControlNet, VRAM optimization, troubleshooting, and custom Python node development.',
		'',
		`Full guide bundle as one Markdown file: ${origin}/llms-full.txt`,
		''
	];
	for (const g of nav) {
		lines.push(`## ${g.title}`, '');
		for (const p of g.pages) {
			if (p.slug === '') {
				lines.push(`- [Overview](${origin}/): ${p.blurb}`);
				continue;
			}
			const page = pages.get(p.slug)!;
			const tag = page.level ? ` (${page.level})` : '';
			lines.push(`- [${page.title}](${origin}${rawHrefFor(page.slug)})${tag}: ${page.blurb}`);
		}
		lines.push('');
	}
	lines.push(
		'## Community & Tools',
		'',
		`- [Community Gallery](${origin}/gallery): Filterable AI artwork showcase tagged from AIBooru`,
		`- [MooshieUI](https://mooshieui.com): Beginner-friendly desktop and web frontend for ComfyUI`,
		`- [Anima Style Explorer](https://anima.mooshieblob.com): Artist style tag browser`,
		`- [Source repository](${REPO_URL})`,
		''
	);
	return lines.join('\n');
}
