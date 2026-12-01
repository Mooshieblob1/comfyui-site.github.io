// Site-side SVG/HTML flow diagrams and quick-jump cards injected into rendered guides.
import { ICON_PATHS } from '$lib/icons/paths';

export interface HeadingEntry {
	depth: number;
	text: string;
	id: string;
}

interface FlowNode {
	icon: string;
	title: string;
	sub?: string;
	accent?: boolean;
}

interface FlowColumn {
	via?: string;
	nodes: FlowNode[];
}

interface ChoiceItem {
	icon: string;
	title: string;
	sub: string;
	heading: string;
}

const esc = (s: string) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const icon = (name: string) =>
	`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] ?? ''}</svg>`;

const node = ({ icon: i, title, sub, accent }: FlowNode) =>
	`<div class="wk-node${accent ? ' is-accent' : ''}"><span class="wk-node-icon">${icon(i)}</span><span class="wk-node-text"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span></div>`;

const arrow = (label = '') =>
	`<div class="wk-arrow" aria-hidden="true"><span class="wk-arrow-line"></span>${label ? `<span class="wk-arrow-label">${label.split('\n').map((t) => `<span>${esc(t)}</span>`).join('')}</span>` : ''}</div>`;

/** Columns of nodes joined by labelled arrows; stacks vertically on phones. */
export function flow(columns: FlowColumn[], caption?: string): string {
	const parts: string[] = [];
	columns.forEach((col, i) => {
		if (i > 0) parts.push(arrow(col.via));
		parts.push(`<div class="wk-flow-col">${col.nodes.map(node).join('')}</div>`);
	});
	return `<figure class="wk-fig wk-flow"><div class="wk-flow-row">${parts.join('')}</div>${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>`;
}

/** Grid of link cards that jump to sections of the same page. */
const choices = (items: ChoiceItem[], caption?: string) => (headings: HeadingEntry[]) => {
	const cards = items
		.map((c) => {
			const h = headings.find((item) =>
				item.text.toLowerCase().startsWith(c.heading.toLowerCase())
			);
			const href = h ? `#${encodeURIComponent(h.id)}` : '#';
			return `<a class="wk-choice" href="${href}"><span class="wk-node-icon">${icon(c.icon)}</span><b>${esc(c.title)}</b><small>${esc(c.sub)}</small></a>`;
		})
		.join('');
	return `<figure class="wk-fig wk-choices">${cards}${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>`;
};

/** Home page overview pipeline diagram. */
export const OVERVIEW_FLOW = flow(
	[
		{
			nodes: [
				{ icon: 'box', title: 'Model & LoRAs', sub: 'Checkpoint or split weights' },
				{ icon: 'pen', title: 'Prompts', sub: 'Positive + negative conditioning' },
				{ icon: 'grid', title: 'Empty Latent', sub: 'Canvas width, height, batch' }
			]
		},
		{
			via: 'Conditioning',
			nodes: [
				{
					icon: 'sliders',
					title: 'KSampler',
					sub: 'Steps, CFG, sampler, seed',
					accent: true
				}
			]
		},
		{
			via: 'Latent',
			nodes: [
				{ icon: 'image', title: 'VAE Decode', sub: 'Latent space to RGB pixels' },
				{ icon: 'download', title: 'Save Image', sub: 'Image/video with embedded graph' }
			]
		}
	],
	'Every ComfyUI workflow passes typed data left to right and embeds the full graph inside generated outputs.'
);

type FigureSpec = {
	after: string | null;
	html: string | ((headings: HeadingEntry[]) => string);
};

export const FIGURES: Record<string, FigureSpec[]> = {
	installation: [
		{
			after: null,
			html: choices(
				[
					{
						icon: 'monitor',
						title: 'Desktop App',
						sub: 'Easiest Windows & macOS installer',
						heading: 'Desktop App'
					},
					{
						icon: 'download',
						title: 'Windows Portable',
						sub: '7-Zip standalone or manual venv',
						heading: 'Windows'
					},
					{
						icon: 'terminal',
						title: 'Linux',
						sub: 'Ubuntu, Fedora, Arch, openSUSE',
						heading: 'Linux'
					},
					{
						icon: 'laptop',
						title: 'macOS Apple Silicon',
						sub: 'MPS Metal acceleration',
						heading: 'macOS'
					},
					{
						icon: 'container',
						title: 'Docker',
						sub: 'Isolated GPU containers',
						heading: 'Docker'
					}
				],
				'Pick the setup method that matches your operating system and comfort level.'
			)
		}
	],
	'core-concepts': [
		{
			after: 'Data types and wire colors',
			html: flow(
				[
					{
						nodes: [
							{ icon: 'box', title: 'Load Checkpoint', sub: 'Outputs MODEL, CLIP, VAE' }
						]
					},
					{
						via: 'CLIP',
						nodes: [
							{ icon: 'pen', title: 'CLIP Text Encode', sub: 'Outputs CONDITIONING' }
						]
					},
					{
						via: 'MODEL + COND',
						nodes: [
							{ icon: 'sliders', title: 'KSampler', sub: 'Denoises LATENT tensor', accent: true }
						]
					},
					{
						via: 'LATENT',
						nodes: [
							{ icon: 'image', title: 'VAE Decode', sub: 'Outputs RGB IMAGE' }
						]
					}
				],
				'Matching colors enforce type safety: MODEL connects only to MODEL, CONDITIONING to CONDITIONING.'
			)
		}
	],
	'first-workflow': [
		{
			after: 'Modern split-weight workflow',
			html: flow(
				[
					{
						nodes: [
							{ icon: 'box', title: 'Load Diffusion Model', sub: 'Flux.2, Qwen, Z-Image, Anima' },
							{ icon: 'file-code', title: 'Load CLIP / Load CLIP (Dual)', sub: 'Qwen3, Gemma, UMT5, T5, or CLIP' },
							{ icon: 'layers', title: 'Load VAE', sub: 'Separate VAE file' }
						]
					},
					{
						via: 'MODEL + COND',
						nodes: [
							{ icon: 'sliders', title: 'KSampler / SamplerCustom', sub: 'CFG 1 for distilled, 4-5 for base', accent: true }
						]
					},
					{
						via: 'IMAGE',
						nodes: [
							{ icon: 'image', title: 'VAE Decode + Save Image', sub: 'Exports file with embedded graph' }
						]
					}
				],
				'Modern architectures separate diffusion weights, text encoders, and VAE into dedicated loaders.'
			)
		}
	],
	'img2img-inpainting-upscaling': [
		{
			after: 'Hi-Res Fix (two-pass upscale)',
			html: flow(
				[
					{
						nodes: [
							{ icon: 'sparkles', title: 'Pass 1: Base KSampler', sub: 'Native res, denoise 1.00' },
							{ icon: 'maximize', title: 'Upscale Image (Model)', sub: '4x-UltraSharp or Remacri' }
						]
					},
					{
						via: 'VAE Encode',
						nodes: [
							{ icon: 'sliders', title: 'Pass 2: Refine KSampler', sub: 'Low denoise 0.25-0.45', accent: true }
						]
					},
					{
						via: 'Crisp detail',
						nodes: [
							{ icon: 'image', title: 'VAE Decode & Save', sub: 'High-res output without extra limbs' }
						]
					}
				],
				'Pixel-space upscaling followed by a low-denoise latent pass adds crisp detail without structural hallucinations.'
			)
		}
	],
	'controlnet-and-references': [
		{
			after: 'How ControlNet fits into a graph',
			html: flow(
				[
					{
						nodes: [
							{ icon: 'image', title: 'Reference Image', sub: 'Photo, sketch, or pose' },
							{ icon: 'shapes', title: 'Preprocessor Node', sub: 'Canny, Depth Anything 3, or Pose' }
						]
					},
					{
						via: 'Control map',
						nodes: [
							{
								icon: 'sliders',
								title: 'Apply ControlNet',
								sub: 'Modifies positive + negative COND',
								accent: true
							}
						]
					},
					{
						via: 'Guided COND',
						nodes: [
							{ icon: 'sparkles', title: 'KSampler', sub: 'Generates matching layout' }
						]
					}
				],
				'Apply ControlNet sits between your text encoders and KSampler, steering structure across chosen step percentages.'
			)
		}
	],
	troubleshooting: [
		{
			after: null,
			html: choices(
				[
					{
						icon: 'cpu',
						title: 'CUDA Out of Memory',
						sub: 'Dynamic VRAM, native quant, Tiled VAE',
						heading: 'CUDA out of memory'
					},
					{
						icon: 'box',
						title: 'Missing Custom Nodes',
						sub: 'Manager auto-install & conflicts',
						heading: 'Missing custom nodes'
					},
					{
						icon: 'shield',
						title: 'Black or NaN Output',
						sub: 'FP16 VAE & precision fixes',
						heading: 'Black or NaN outputs'
					},
					{
						icon: 'terminal',
						title: 'PyTorch & Launch',
						sub: 'CUDA cu130, custom-node isolation, ports',
						heading: 'PyTorch and launch'
					}
				],
				'Jump directly to the most common ComfyUI errors and fixes.'
			)
		}
	]
};

/** Injects configured figures into rendered HTML after matching headings. */
export function withFigures(slug: string, html: string, headings: HeadingEntry[]): string {
	const figs = FIGURES[slug];
	if (!figs) return html;
	let out = html;
	for (const f of figs) {
		const markup = typeof f.html === 'function' ? f.html(headings) : f.html;
		const h =
			f.after &&
			headings.find((item) => item.text.toLowerCase().startsWith(f.after!.toLowerCase()));
		if (h) {
			const safeId = h.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
			const re = new RegExp(`(<h${h.depth} id="${safeId}">[\\s\\S]*?</h${h.depth}>\\n?)`);
			if (re.test(out)) {
				out = out.replace(re, `$1${markup}`);
				continue;
			}
		}
		const first = out.search(/<h2 /);
		out = first === -1 ? out + markup : out.slice(0, first) + markup + out.slice(first);
	}
	return out;
}
