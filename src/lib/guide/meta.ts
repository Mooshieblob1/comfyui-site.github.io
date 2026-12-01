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
				blurb: 'Desktop App, comfy-cli, Windows, Linux (CUDA/ROCm/XPU), macOS Apple Silicon, Docker, and built-in Manager'
			},
			{
				slug: 'core-concepts',
				title: 'Interface & Core Concepts',
				icon: 'layers',
				level: 'Beginner',
				blurb: 'Nodes 2.0, Subgraphs, App Mode, data types, embedded metadata, and keyboard shortcuts'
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
				blurb: 'Model directories, native convrot int8/w6a8/FP8/NVFP4 quantization, chaining LoRAs, and extra_model_paths.yaml'
			},
			{
				slug: 'prompting-and-samplers',
				title: 'Prompting, Samplers & Schedulers',
				icon: 'pen',
				level: 'Intermediate',
				blurb: 'Tag vs natural-language prompts, wildcards, CFG by model family, samplers, and native sizes'
			},
			{
				slug: 'img2img-inpainting-upscaling',
				title: 'Img2Img, Inpainting & Upscaling',
				icon: 'brush',
				level: 'Intermediate',
				blurb: 'Denoise strength, instruction edits, masked inpainting, outpainting, pixel/latent/SeedVR2 upscaling, and tiled passes'
			},
			{
				slug: 'controlnet-and-references',
				title: 'ControlNet & Style References',
				icon: 'shapes',
				level: 'Intermediate',
				blurb: 'Built-in Canny/Depth Anything 3/SAM3 preprocessors, Union ControlNet, model patches, and multi-reference edits'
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
				blurb: 'Dynamic VRAM, async offloading, clean CLI flags, EasyCache, Comfy Kitchen, Tiled VAE, and Subgraphs'
			},
			{
				slug: 'troubleshooting',
				title: 'Troubleshooting & FAQ',
				icon: 'help',
				level: 'Beginner',
				blurb: 'Official top-4 checks, CUDA OOM, missing custom nodes, black or NaN outputs, and cu130 PyTorch fixes'
			},
			{
				slug: 'custom-nodes',
				title: 'Custom Node Development',
				icon: 'code',
				level: 'Expert',
				blurb: 'V3 Custom Node API (comfy_api.latest), io.Schema, [B,H,W,C] image tensors, lazy evaluation, and Comfy Registry'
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
