export type GuideLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export interface GuidePageMeta {
	slug: string;
	title: string;
	icon: string;
	level?: GuideLevel;
	blurb: string;
}

export interface GuideGroupMeta {
	title: string;
	icon: string;
	pages: GuidePageMeta[];
}

export const GUIDE_GROUPS: GuideGroupMeta[] = [
	{
		title: 'Start Here',
		icon: 'rocket',
		pages: [
			{
				slug: '',
				title: 'Overview',
				icon: 'book',
				blurb: 'ComfyUI roadmap, pipeline diagram, and full guide index'
			},
			{
				slug: 'installation',
				title: 'Installation',
				icon: 'download',
				level: 'Beginner',
				blurb: 'Desktop app, Windows, Linux distros, macOS Apple Silicon, Docker, and ComfyUI-Manager'
			},
			{
				slug: 'core-concepts',
				title: 'Interface & Core Concepts',
				icon: 'layers',
				level: 'Beginner',
				blurb: 'Nodes, color-coded data types, PNG workflow import, groups, and keyboard shortcuts'
			},
			{
				slug: 'first-workflow',
				title: 'Your First Workflow',
				icon: 'sparkles',
				level: 'Beginner',
				blurb: 'Build text-to-image graphs for both classic checkpoints and modern split-weight models'
			}
		]
	},
	{
		title: 'Core Techniques',
		icon: 'sliders',
		pages: [
			{
				slug: 'models-and-loras',
				title: 'Models, Checkpoints & LoRAs',
				icon: 'box',
				level: 'Beginner',
				blurb: 'Model directories, FP8/GGUF quantization, chaining LoRAs, and extra_model_paths.yaml'
			},
			{
				slug: 'prompting-and-samplers',
				title: 'Prompting, Samplers & Schedulers',
				icon: 'pen',
				level: 'Intermediate',
				blurb: 'Tag vs natural-language prompts, weighting, CFG by model family, samplers, and native sizes'
			},
			{
				slug: 'img2img-inpainting-upscaling',
				title: 'Img2Img, Inpainting & Upscaling',
				icon: 'brush',
				level: 'Intermediate',
				blurb: 'Denoise strength, masked inpainting, outpainting, pixel upscalers, Hi-Res Fix, and tiled passes'
			},
			{
				slug: 'controlnet-and-references',
				title: 'ControlNet & Style References',
				icon: 'shapes',
				level: 'Intermediate',
				blurb: 'Canny, Depth, OpenPose, multi-ControlNet scheduling, IP-Adapter, and reference conditioning'
			}
		]
	},
	{
		title: 'Advanced & Reference',
		icon: 'cpu',
		pages: [
			{
				slug: 'tips-and-optimization',
				title: 'Performance & Optimization',
				icon: 'settings',
				level: 'Advanced',
				blurb: 'VRAM launch flags, attention backends, Tiled VAE, caching, batching, and workflow organization'
			},
			{
				slug: 'troubleshooting',
				title: 'Troubleshooting & FAQ',
				icon: 'help',
				level: 'Beginner',
				blurb: 'Fast fixes for CUDA OOM, missing custom nodes, black or NaN outputs, and PyTorch mismatches'
			},
			{
				slug: 'custom-nodes',
				title: 'Custom Node Development',
				icon: 'code',
				level: 'Expert',
				blurb: 'Python node classes, INPUT_TYPES, PyTorch [B,H,W,C] image tensors, caching, and packaging'
			}
		]
	}
];

export const START_SLUGS = ['installation', 'core-concepts', 'first-workflow', 'models-and-loras'];

export const PAGE_META = new Map<string, GuidePageMeta & { group: string }>(
	GUIDE_GROUPS.flatMap((g) => g.pages.map((p) => [p.slug, { ...p, group: g.title }]))
);

export const PAGE_ICONS: Record<string, string> = Object.fromEntries(
	GUIDE_GROUPS.flatMap((g) => g.pages.map((p) => [p.slug, p.icon]))
);
