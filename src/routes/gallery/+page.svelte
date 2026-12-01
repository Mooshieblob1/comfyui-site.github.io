<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { base } from '$app/paths';
	import Icon from '$lib/icons/Icon.svelte';
	import ImageLightbox, { type LightboxImage } from '$lib/components/shared/ImageLightbox.svelte';

	interface ImageVariant {
		type: string;
		url: string;
		width: number;
		height: number;
		file_ext: string;
	}

	interface AIPost {
		id: number;
		file_url: string;
		tag_string_general: string;
		tag_string_character: string;
		tag_string_copyright: string;
		tag_string_artist: string;
		tag_string_meta: string;
		tag_string_model: string;
		score: number;
		rating: string;
		media_asset?: {
			variants?: ImageVariant[];
		};
	}

	interface TagInfo {
		tag: string;
		count: number;
		category: string;
	}

	let posts = $state<AIPost[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let selectedImageIndex = $state<number | null>(null);
	let selectedTags = $state<Set<string>>(new Set());
	let tagSearchQuery = $state('');
	let showSuggestions = $state(false);
	let tagFeedback = $state<{ message: string; type: 'added' | 'removed' } | null>(null);
	let feedbackTimeout: ReturnType<typeof setTimeout> | null = null;

	function safeHttpsUrl(rawUrl: string | undefined): string {
		if (!rawUrl) return '';
		try {
			const parsed = new URL(rawUrl);
			return parsed.protocol === 'https:' ? parsed.href : '';
		} catch {
			return '';
		}
	}

	function getPreviewUrl(post: AIPost): string {
		const variant = post.media_asset?.variants?.find((v) => v.type === '720x720');
		return safeHttpsUrl(variant?.url) || safeHttpsUrl(post.file_url);
	}

	function getLightboxUrl(post: AIPost): string {
		const variant = post.media_asset?.variants?.find((v) => v.type === 'original');
		return safeHttpsUrl(variant?.url) || safeHttpsUrl(post.file_url);
	}

	function formatTagDisplay(tag: string): string {
		return tag.replace(/_/g, ' ');
	}

	function postTagSet(post: AIPost): Set<string> {
		const parts = [
			post.tag_string_general,
			post.tag_string_character,
			post.tag_string_copyright,
			post.tag_string_artist,
			post.tag_string_meta,
			post.tag_string_model
		]
			.filter(Boolean)
			.join(' ')
			.toLowerCase()
			.split(/\s+/)
			.filter(Boolean);
		return new Set(parts);
	}

	const allTags = $derived.by(() => {
		const map = new Map<string, { count: number; category: string }>();
		const addFrom = (raw: string, category: string) => {
			if (!raw) return;
			for (const tag of raw.split(/\s+/)) {
				const norm = tag.toLowerCase().trim();
				if (!norm) continue;
				const prev = map.get(norm);
				if (prev) prev.count++;
				else map.set(norm, { count: 1, category });
			}
		};
		for (const post of posts) {
			addFrom(post.tag_string_general, 'general');
			addFrom(post.tag_string_character, 'character');
			addFrom(post.tag_string_copyright, 'copyright');
			addFrom(post.tag_string_artist, 'artist');
			addFrom(post.tag_string_meta, 'meta');
			addFrom(post.tag_string_model, 'model');
		}
		return map;
	});

	const filteredPosts = $derived.by(() => {
		if (selectedTags.size === 0) return posts;
		const wanted = Array.from(selectedTags);
		return posts.filter((post) => {
			const tags = postTagSet(post);
			return wanted.every((t) => tags.has(t));
		});
	});

	const suggestedTags = $derived.by<TagInfo[]>(() => {
		const q = tagSearchQuery.toLowerCase().trim();
		if (!q) return [];
		return Array.from(allTags.entries())
			.filter(([tag]) => tag.includes(q))
			.sort(([, a], [, b]) => b.count - a.count)
			.slice(0, 10)
			.map(([tag, data]) => ({ tag, ...data }));
	});

	const popularGroups = $derived(
		(['general', 'character', 'artist'] as const)
			.map((category) => ({
				category,
				tags: Array.from(allTags.entries())
					.filter(([, data]) => data.category === category)
					.sort(([, a], [, b]) => b.count - a.count)
					.slice(0, 8)
					.map(([tag, data]) => ({ tag, ...data }))
			}))
			.filter((g) => g.tags.length > 0)
	);

	const lightboxImages = $derived<LightboxImage[]>(
		filteredPosts.map((post) => ({
			url: getLightboxUrl(post),
			alt: post.tag_string_general || 'ComfyUI artwork',
			tags: {
				general: post.tag_string_general || '',
				character: post.tag_string_character || '',
				copyright: post.tag_string_copyright || '',
				artist: post.tag_string_artist || '',
				meta: post.tag_string_meta || '',
				model: post.tag_string_model || ''
			}
		}))
	);

	function toggleTag(tag: string): 'added' | 'removed' {
		const norm = tag.toLowerCase().trim();
		const next = new Set(selectedTags);
		let action: 'added' | 'removed';
		if (next.has(norm)) {
			next.delete(norm);
			action = 'removed';
		} else {
			next.add(norm);
			action = 'added';
		}
		selectedTags = next;
		return action;
	}

	function clearTags() {
		selectedTags = new Set();
	}

	function selectSuggestedTag(tag: string) {
		toggleTag(tag);
		tagSearchQuery = '';
		showSuggestions = false;
	}

	function handleSearchKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			tagSearchQuery = '';
			showSuggestions = false;
		} else if (e.key === 'Enter' && suggestedTags.length > 0) {
			e.preventDefault();
			selectSuggestedTag(suggestedTags[0].tag);
		}
	}

	function handleLightboxTagClick(tag: string) {
		const action = toggleTag(tag);
		tagFeedback = {
			message:
				action === 'added'
					? `Filter added: "${formatTagDisplay(tag)}"`
					: `Filter removed: "${formatTagDisplay(tag)}"`,
			type: action
		};
		if (feedbackTimeout) clearTimeout(feedbackTimeout);
		feedbackTimeout = setTimeout(() => {
			tagFeedback = null;
			feedbackTimeout = null;
		}, 2600);
	}

	async function fetchPosts() {
		try {
			loading = true;
			error = null;
			const response = await fetch(
				'https://aibooru.online/posts.json?tags=rating%3Ageneral+blob_%28artist%29+comfyui'
			);
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}`);
			}
			const data = (await response.json()) as AIPost[];
			posts = data.filter((p) => Boolean(getPreviewUrl(p)));
		} catch (err) {
			error = err instanceof Error ? err.message : 'Unable to load gallery posts';
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		fetchPosts();
	});

	onDestroy(() => {
		if (feedbackTimeout) clearTimeout(feedbackTimeout);
	});
</script>

<svelte:head>
	<title>Showcase Gallery · ComfyUI Guide</title>
	<meta
		name="description"
		content="Community ComfyUI artwork showcase with interactive tag search, category filters, and full-resolution lightbox view."
	/>
</svelte:head>

<div class="gallery-wrap">
	<header class="head">
		<nav class="crumbs" aria-label="Breadcrumb">
			<a href="{base}/">Overview</a>
			<Icon name="chevron-right" size={13} />
			<span>Community</span>
		</nav>
		<div class="title-row">
			<span class="tile" aria-hidden="true"><Icon name="grid" size={26} /></span>
			<div>
				<h1>Showcase Gallery</h1>
				<p class="sub">
					Live ComfyUI creations from AIBooru. Click any image to inspect tags or filter by style.
				</p>
			</div>
		</div>
	</header>

	{#if tagFeedback}
		<div class="toast" class:removed={tagFeedback.type === 'removed'} role="status">
			{tagFeedback.message}
		</div>
	{/if}

	{#if loading}
		<div class="state-box">
			<div class="spinner" aria-hidden="true"></div>
			<span>Loading showcase images...</span>
		</div>
	{:else if error}
		<div class="state-box is-error" role="alert">
			<p>Could not load gallery posts ({error}).</p>
			<button type="button" class="btn btn-secondary btn-sm" onclick={fetchPosts}>Retry</button>
		</div>
	{:else}
		<section class="filters" aria-label="Gallery filters">
			<div class="search-card">
				<label for="gallery-tag-search" class="label">Filter by tag</label>
				<div class="input-wrap">
					<Icon name="search" size={16} />
					<input
						id="gallery-tag-search"
						type="search"
						bind:value={tagSearchQuery}
						oninput={() => (showSuggestions = tagSearchQuery.trim().length > 0)}
						onkeydown={handleSearchKeydown}
						placeholder="Search character, artist, or general tags..."
						autocomplete="off"
					/>
					{#if showSuggestions && suggestedTags.length > 0}
						<div class="suggestions" role="listbox">
							{#each suggestedTags as item}
								<button
									type="button"
									class="suggestion"
									onclick={() => selectSuggestedTag(item.tag)}
								>
									<span>{formatTagDisplay(item.tag)}</span>
									<span class="s-meta">
										<em>{item.category}</em>
										<span>({item.count})</span>
									</span>
								</button>
							{/each}
						</div>
					{/if}
				</div>
			</div>

			{#if selectedTags.size > 0}
				<div class="active-card">
					<div class="active-row">
						<span class="label">Active filters:</span>
						{#each Array.from(selectedTags) as tag}
							<button type="button" class="chip active" onclick={() => toggleTag(tag)}>
								<span>{formatTagDisplay(tag)}</span>
								<Icon name="close" size={12} />
							</button>
						{/each}
						<button type="button" class="clear-btn" onclick={clearTags}>Clear all</button>
					</div>
					<small>Showing {filteredPosts.length} of {posts.length} images</small>
				</div>
			{/if}

			<div class="popular-card">
				<span class="label">Popular tags</span>
				<div class="popular-grid">
					{#each popularGroups as group}
						<div class="pop-col">
							<h3>{group.category}</h3>
							<div class="pop-tags">
								{#each group.tags as item}
									<button
										type="button"
										class="chip"
										class:active={selectedTags.has(item.tag)}
										onclick={() => toggleTag(item.tag)}
									>
										{formatTagDisplay(item.tag)}
										<span class="cnt">{item.count}</span>
									</button>
								{/each}
							</div>
						</div>
					{/each}
				</div>
			</div>
		</section>

		{#if filteredPosts.length === 0}
			<div class="state-box">
				<p>No images match all selected tags.</p>
				<button type="button" class="btn btn-secondary btn-sm" onclick={clearTags}>
					Reset filters
				</button>
			</div>
		{:else}
			<div class="grid">
				{#each filteredPosts as post, index (post.id)}
					{@const thumb = getPreviewUrl(post)}
					<button
						type="button"
						class="card"
						onclick={() => (selectedImageIndex = index)}
					>
						<div class="thumb">
							{#if thumb}
								<img src={thumb} alt={post.tag_string_general || 'ComfyUI artwork'} loading="lazy" decoding="async" />
							{/if}
						</div>
						<div class="card-body">
							<b>{formatTagDisplay((post.tag_string_general || 'ComfyUI').split(' ')[0])}</b>
							<small>
								{(post.tag_string_general || '')
									.split(' ')
									.slice(1, 4)
									.map((t) => formatTagDisplay(t))
									.join(', ') || 'ComfyUI artwork'}
							</small>
							<div class="card-meta">
								<span>Score {post.score}</span>
								<span>{post.rating.toUpperCase()}</span>
							</div>
						</div>
					</button>
				{/each}
			</div>
		{/if}
	{/if}
</div>

{#if selectedImageIndex !== null}
	<ImageLightbox
		images={lightboxImages}
		initialIndex={selectedImageIndex}
		onClose={() => (selectedImageIndex = null)}
		onTagClick={handleLightboxTagClick}
		{selectedTags}
	/>
{/if}

<style>
	.gallery-wrap {
		padding: 32px 0 64px;
	}
	.head {
		position: relative;
		margin-bottom: 28px;
		padding-bottom: 24px;
		border-bottom: 1px solid var(--border-700);
	}
	.head::before {
		content: '';
		position: absolute;
		inset: -32px auto auto -40px;
		width: min(560px, calc(100% + 40px));
		height: 220px;
		background: radial-gradient(
			closest-side at 30% 40%,
			color-mix(in srgb, var(--accent-500) 9%, transparent),
			transparent
		);
		pointer-events: none;
		z-index: -1;
	}
	.crumbs {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: var(--text-xs);
		color: var(--text-subtle);
	}
	.crumbs a:hover {
		color: var(--accent-400);
	}
	.title-row {
		display: flex;
		align-items: center;
		gap: 16px;
		margin-top: 18px;
	}
	.tile {
		flex-shrink: 0;
		display: grid;
		place-items: center;
		width: 56px;
		height: 56px;
		border-radius: 16px;
		color: var(--accent-foreground);
		background: linear-gradient(145deg, var(--accent-300), var(--accent-600));
		box-shadow:
			inset 0 1px 0 color-mix(in srgb, #fff 45%, transparent),
			0 10px 28px -10px color-mix(in srgb, var(--accent-500) 60%, transparent);
	}
	h1 {
		margin: 0;
		font-size: clamp(1.875rem, 3.6vw, 2.5rem);
		line-height: 1.12;
		font-weight: 680;
		letter-spacing: -0.03em;
		color: var(--text-strong);
	}
	.sub {
		margin: 6px 0 0;
		font-size: var(--text-sm);
		color: var(--text-muted);
	}
	.toast {
		position: fixed;
		right: 20px;
		bottom: 20px;
		z-index: 80;
		padding: 10px 16px;
		border-radius: var(--radius-lg);
		border: 1px solid color-mix(in srgb, var(--success) 45%, transparent);
		background: var(--surface-900);
		color: var(--success-text);
		font-size: var(--text-xs);
		font-weight: 600;
		box-shadow: var(--shadow-panel);
	}
	.toast.removed {
		border-color: color-mix(in srgb, var(--warning) 45%, transparent);
		color: var(--warning-text);
	}
	.state-box {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 14px;
		min-height: 220px;
		border: 1px solid var(--border-700);
		border-radius: var(--radius-xl);
		background: var(--surface-900);
		color: var(--text-muted);
		font-size: var(--text-sm);
		padding: 24px;
		text-align: center;
	}
	.state-box.is-error {
		border-color: color-mix(in srgb, var(--danger-text) 45%, transparent);
		color: var(--danger-text);
	}
	.spinner {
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
	.filters {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin-bottom: 24px;
	}
	.search-card,
	.active-card,
	.popular-card {
		padding: 16px;
		border: 1px solid var(--border-700);
		border-radius: var(--radius-lg);
		background: var(--surface-900);
	}
	.label {
		display: block;
		font-size: var(--text-xs);
		font-weight: 650;
		letter-spacing: var(--tracking-wide);
		text-transform: uppercase;
		color: var(--text-subtle);
		margin-bottom: 10px;
	}
	.input-wrap {
		position: relative;
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 0 12px;
		border: 1px solid var(--border-700);
		border-radius: var(--radius-md);
		background: var(--surface-950);
		color: var(--text-subtle);
	}
	.input-wrap:focus-within {
		border-color: var(--accent-500);
		box-shadow: var(--focus-ring);
	}
	.input-wrap input {
		flex: 1;
		min-width: 0;
		padding: 10px 0;
		border: 0;
		outline: 0;
		background: transparent;
		color: var(--text-strong);
		font-size: var(--text-sm);
	}
	.suggestions {
		position: absolute;
		top: calc(100% + 6px);
		left: 0;
		right: 0;
		z-index: 30;
		max-height: 260px;
		overflow-y: auto;
		border: 1px solid var(--border-700);
		border-radius: var(--radius-md);
		background: var(--surface-900);
		box-shadow: var(--shadow-panel);
		padding: 4px;
	}
	.suggestion {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 100%;
		padding: 8px 10px;
		border: 0;
		border-radius: var(--radius-sm);
		background: none;
		color: var(--text);
		font-size: var(--text-sm);
		text-align: left;
		cursor: pointer;
	}
	.suggestion:hover {
		background: var(--surface-800);
	}
	.s-meta {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-size: var(--text-xs);
		color: var(--text-subtle);
	}
	.s-meta em {
		font-style: normal;
		text-transform: capitalize;
		padding: 1px 6px;
		border-radius: 999px;
		background: var(--surface-800);
		border: 1px solid var(--border-700);
	}
	.active-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}
	.active-row .label {
		margin: 0 4px 0 0;
	}
	.active-card small {
		display: block;
		margin-top: 8px;
		font-size: var(--text-xs);
		color: var(--text-subtle);
	}
	.clear-btn {
		border: 0;
		background: none;
		color: var(--danger-text);
		font-size: var(--text-xs);
		font-weight: 600;
		cursor: pointer;
		padding: 4px 6px;
	}
	.clear-btn:hover {
		text-decoration: underline;
	}
	.popular-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 16px;
	}
	.pop-col h3 {
		margin: 0 0 8px;
		font-size: var(--text-xs);
		text-transform: capitalize;
		color: var(--text-muted);
		font-weight: 600;
	}
	.pop-tags {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 5px;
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
	.chip:hover {
		color: var(--text);
		border-color: var(--neutral-600);
	}
	.chip.active {
		border-color: var(--accent-500);
		background: color-mix(in srgb, var(--accent-500) 14%, var(--surface-800));
		color: var(--accent-300);
		font-weight: 600;
	}
	.chip .cnt {
		opacity: 0.6;
		font-family: var(--font-mono);
		font-size: 11px;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
		gap: 14px;
	}
	.card {
		display: flex;
		flex-direction: column;
		text-align: left;
		padding: 0;
		border: 1px solid var(--border-700);
		border-radius: var(--radius-lg);
		background: var(--surface-900);
		overflow: hidden;
		cursor: pointer;
		transition:
			border-color var(--dur-fast),
			transform var(--dur-fast);
	}
	.card:hover {
		border-color: color-mix(in srgb, var(--accent-500) 50%, transparent);
		transform: translateY(-2px);
	}
	.thumb {
		width: 100%;
		aspect-ratio: 3 / 4;
		background: var(--surface-950);
		overflow: hidden;
	}
	.thumb img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.card-body {
		padding: 12px 14px 14px;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.card-body b {
		font-size: var(--text-sm);
		font-weight: 650;
		color: var(--text-strong);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.card-body small {
		font-size: var(--text-xs);
		color: var(--text-muted);
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
		min-height: 2.2em;
	}
	.card-meta {
		display: flex;
		justify-content: space-between;
		margin-top: 6px;
		padding-top: 8px;
		border-top: 1px solid color-mix(in srgb, var(--border-700) 60%, transparent);
		font-family: var(--font-mono);
		font-size: 11px;
		color: var(--text-subtle);
	}
	@media (max-width: 900px) {
		.popular-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
