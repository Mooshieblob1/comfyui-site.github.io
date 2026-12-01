<script module lang="ts">
	export interface LightboxImage {
		url: string;
		alt: string;
		tags: {
			general: string;
			character: string;
			copyright: string;
			artist: string;
			meta: string;
			model: string;
		};
	}
</script>

<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import Icon from '$lib/icons/Icon.svelte';

	interface Props {
		images: LightboxImage[];
		initialIndex?: number;
		onClose: () => void;
		onTagClick?: (tag: string) => void;
		selectedTags?: Set<string>;
	}

	let {
		images,
		initialIndex = 0,
		onClose,
		onTagClick,
		selectedTags = new Set()
	}: Props = $props();

	let currentIndex = $state(0);
	let isLoading = $state(true);
	let tagFeedback = $state<{ tag: string; action: 'added' | 'removed' } | null>(null);
	let preloadedUrls = new Set<string>();
	let feedbackTimeout: ReturnType<typeof setTimeout> | null = null;

	$effect(() => {
		currentIndex = Math.min(Math.max(0, initialIndex), Math.max(0, images.length - 1));
	});

	const currentImage = $derived(images[currentIndex]);

	function safeHttpsUrl(rawUrl: string | undefined): string {
		if (!rawUrl) return '';
		try {
			const parsed = new URL(rawUrl);
			return parsed.protocol === 'https:' ? parsed.href : '';
		} catch {
			return '';
		}
	}

	const currentSrc = $derived(safeHttpsUrl(currentImage?.url));

	$effect(() => {
		currentIndex;
		isLoading = true;
	});

	$effect(() => {
		const neighbors = [currentIndex - 1, currentIndex + 1, currentIndex + 2];
		for (const i of neighbors) {
			const url = safeHttpsUrl(images[i]?.url);
			if (url && !preloadedUrls.has(url)) {
				const img = new Image();
				img.src = url;
				preloadedUrls.add(url);
			}
		}
	});

	function formatTags(tagString: string): string[] {
		return tagString ? tagString.split(' ').filter((tag) => tag.length > 0) : [];
	}

	function formatTagDisplay(tag: string): string {
		return tag.replace(/_/g, ' ');
	}

	function handleTagClick(tag: string) {
		if (!onTagClick) return;
		const normalizedTag = tag.toLowerCase().trim();
		const wasSelected = selectedTags.has(normalizedTag);
		onTagClick(tag);

		if (feedbackTimeout) clearTimeout(feedbackTimeout);
		tagFeedback = { tag, action: wasSelected ? 'removed' : 'added' };
		feedbackTimeout = setTimeout(() => {
			tagFeedback = null;
			feedbackTimeout = null;
		}, 2200);
	}

	function handlePrevious() {
		if (currentIndex > 0) currentIndex--;
	}

	function handleNext() {
		if (currentIndex < images.length - 1) currentIndex++;
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') onClose();
		else if (e.key === 'ArrowLeft') handlePrevious();
		else if (e.key === 'ArrowRight') handleNext();
	}

	onMount(() => {
		document.body.style.overflow = 'hidden';
		window.addEventListener('keydown', handleKeydown);
	});

	onDestroy(() => {
		document.body.style.overflow = '';
		window.removeEventListener('keydown', handleKeydown);
		preloadedUrls.clear();
		if (feedbackTimeout) clearTimeout(feedbackTimeout);
	});

	const tagGroups = $derived(
		currentImage
			? [
					{ label: 'Artist', tags: formatTags(currentImage.tags.artist), accent: true },
					{ label: 'Character', tags: formatTags(currentImage.tags.character), accent: false },
					{ label: 'Copyright', tags: formatTags(currentImage.tags.copyright), accent: false },
					{ label: 'Model', tags: formatTags(currentImage.tags.model), accent: false },
					{ label: 'Meta', tags: formatTags(currentImage.tags.meta), accent: false },
					{ label: 'General', tags: formatTags(currentImage.tags.general), accent: false }
				].filter((g) => g.tags.length > 0)
			: []
	);
</script>

{#if currentImage}
	<div class="lb-backdrop">
		<button type="button" class="lb-scrim" aria-label="Close image viewer" onclick={onClose}></button>
		<div class="lb-shell" role="dialog" aria-modal="true" aria-label="Image lightbox">
			<div class="lb-stage">
				<button
					type="button"
					class="lb-close"
					aria-label="Close image viewer"
					onclick={onClose}
				>
					<Icon name="close" size={20} />
				</button>

				{#if tagFeedback}
					<div class="lb-toast" class:removed={tagFeedback.action === 'removed'}>
						{tagFeedback.action === 'added' ? 'Added' : 'Removed'} "{formatTagDisplay(
							tagFeedback.tag
						)}"
					</div>
				{/if}

				<button
					type="button"
					class="lb-nav prev"
					aria-label="Previous image"
					disabled={currentIndex === 0}
					onclick={handlePrevious}
				>
					<Icon name="chevron-left" size={22} />
				</button>

				<div class="lb-media">
					{#if isLoading}
						<div class="lb-spinner" aria-label="Loading image"></div>
					{/if}
					{#if currentSrc}
						{#key currentIndex}
							<img
								src={currentSrc}
								alt={currentImage.alt}
								class:ready={!isLoading}
								onload={() => (isLoading = false)}
								onerror={() => (isLoading = false)}
							/>
						{/key}
					{/if}
				</div>

				<button
					type="button"
					class="lb-nav next"
					aria-label="Next image"
					disabled={currentIndex === images.length - 1}
					onclick={handleNext}
				>
					<Icon name="chevron-right" size={22} />
				</button>

				<div class="lb-counter">
					{currentIndex + 1} / {images.length}
				</div>
			</div>

			<aside class="lb-aside" aria-label="Image tags">
				<div class="lb-aside-head">
					<h2>Image Tags</h2>
					<small>Click any tag to filter gallery</small>
				</div>
				<div class="lb-groups">
					{#each tagGroups as group}
						<div class="lb-group">
							<h3>{group.label}</h3>
							<div class="lb-tags">
								{#each group.tags as tag}
									{@const active = selectedTags.has(tag.toLowerCase().trim())}
									<button
										type="button"
										class="lb-tag"
										class:active
										class:artist={group.accent}
										disabled={!onTagClick}
										onclick={() => handleTagClick(tag)}
									>
										{formatTagDisplay(tag)}
									</button>
								{/each}
							</div>
						</div>
					{/each}
				</div>
			</aside>
		</div>
	</div>
{/if}

<style>
	.lb-backdrop {
		position: fixed;
		inset: 0;
		z-index: 95;
		display: grid;
		place-items: center;
		padding: 16px;
	}
	.lb-scrim {
		position: fixed;
		inset: 0;
		border: 0;
		background: color-mix(in srgb, #000 84%, transparent);
		backdrop-filter: blur(8px);
	}
	.lb-shell {
		position: relative;
		z-index: 1;
		width: min(1320px, 100%);
		height: min(88vh, 860px);
		display: grid;
		grid-template-columns: minmax(0, 1fr) 360px;
		background: var(--surface-950);
		border: 1px solid var(--border-700);
		border-radius: var(--radius-xl);
		box-shadow: var(--shadow-panel);
		overflow: hidden;
	}
	.lb-stage {
		position: relative;
		display: grid;
		grid-template-rows: minmax(0, 1fr);
		place-items: center;
		background: #070707;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
		padding: 24px 64px 48px;
	}
	.lb-close {
		position: absolute;
		top: 14px;
		right: 14px;
		z-index: 10;
		display: grid;
		place-items: center;
		width: 38px;
		height: 38px;
		border-radius: var(--radius-md);
		border: 1px solid var(--border-700);
		background: color-mix(in srgb, var(--surface-900) 85%, transparent);
		color: var(--text);
		cursor: pointer;
	}
	.lb-close:hover {
		border-color: var(--accent-500);
		color: var(--accent-400);
	}
	.lb-toast {
		position: absolute;
		top: 14px;
		left: 50%;
		transform: translateX(-50%);
		z-index: 10;
		padding: 6px 14px;
		border-radius: 999px;
		border: 1px solid color-mix(in srgb, var(--success) 45%, transparent);
		background: color-mix(in srgb, var(--surface-900) 92%, transparent);
		color: var(--success-text);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.lb-toast.removed {
		border-color: color-mix(in srgb, var(--warning) 45%, transparent);
		color: var(--warning-text);
	}
	.lb-nav {
		position: absolute;
		top: 50%;
		transform: translateY(-50%);
		z-index: 10;
		display: grid;
		place-items: center;
		width: 42px;
		height: 42px;
		border-radius: 999px;
		border: 1px solid var(--border-700);
		background: color-mix(in srgb, var(--surface-900) 85%, transparent);
		color: var(--text);
		cursor: pointer;
	}
	.lb-nav:hover:not(:disabled) {
		border-color: var(--accent-500);
		color: var(--accent-400);
	}
	.lb-nav:disabled {
		opacity: 0.35;
		cursor: not-allowed;
	}
	.lb-nav.prev {
		left: 14px;
	}
	.lb-nav.next {
		right: 14px;
	}
	.lb-media {
		position: relative;
		width: 100%;
		height: 100%;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
		display: grid;
		grid-template-rows: minmax(0, 1fr);
		place-items: center;
	}
	.lb-media img {
		width: auto;
		height: auto;
		max-width: 100%;
		max-height: 100%;
		min-height: 0;
		object-fit: contain;
		border-radius: var(--radius-md);
		opacity: 0;
		transition: opacity var(--dur-base);
	}
	.lb-media img.ready {
		opacity: 1;
	}
	.lb-spinner {
		position: absolute;
		width: 28px;
		height: 28px;
		border: 3px solid var(--border-700);
		border-top-color: var(--accent-500);
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
	.lb-counter {
		position: absolute;
		bottom: 14px;
		left: 50%;
		transform: translateX(-50%);
		padding: 3px 12px;
		border-radius: 999px;
		border: 1px solid var(--border-700);
		background: var(--surface-900);
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		color: var(--text-muted);
	}
	.lb-aside {
		display: flex;
		flex-direction: column;
		border-left: 1px solid var(--border-700);
		background: var(--surface-900);
		min-height: 0;
	}
	.lb-aside-head {
		padding: 16px 20px;
		border-bottom: 1px solid var(--border-700);
	}
	.lb-aside-head h2 {
		margin: 0;
		font-size: var(--text-base);
		font-weight: 650;
		color: var(--text-strong);
	}
	.lb-aside-head small {
		display: block;
		margin-top: 2px;
		font-size: var(--text-xs);
		color: var(--text-subtle);
	}
	.lb-groups {
		flex: 1;
		overflow-y: auto;
		padding: 16px 20px 24px;
		display: flex;
		flex-direction: column;
		gap: 18px;
	}
	.lb-group h3 {
		margin: 0 0 8px;
		font-size: var(--text-xs);
		font-weight: 650;
		letter-spacing: var(--tracking-wide);
		text-transform: uppercase;
		color: var(--text-subtle);
	}
	.lb-tags {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.lb-tag {
		padding: 4px 10px;
		border-radius: 999px;
		border: 1px solid var(--border-700);
		background: var(--surface-800);
		color: var(--text-muted);
		font-size: var(--text-xs);
		cursor: pointer;
		transition:
			border-color var(--dur-fast),
			color var(--dur-fast),
			background var(--dur-fast);
	}
	.lb-tag:hover {
		color: var(--text);
		border-color: var(--neutral-600);
	}
	.lb-tag.artist {
		border-color: color-mix(in srgb, var(--accent-500) 35%, transparent);
		color: var(--accent-300);
	}
	.lb-tag.active {
		border-color: var(--accent-500);
		background: color-mix(in srgb, var(--accent-500) 18%, var(--surface-800));
		color: var(--accent-300);
		font-weight: 600;
	}
	@media (max-width: 960px) {
		.lb-shell {
			grid-template-columns: 1fr;
			grid-template-rows: minmax(280px, 54vh) 1fr;
			height: 92vh;
		}
		.lb-stage {
			padding: 16px 52px 44px;
		}
		.lb-aside {
			border-left: 0;
			border-top: 1px solid var(--border-700);
		}
	}
</style>
