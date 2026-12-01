<script lang="ts">
	import { base } from '$app/paths';
	import { ANIMA_STYLES_URL, MOOSHIEUI_URL, REPO_URL } from '$lib/site';
</script>

<footer class="site">
	<div class="wrap-narrow foot-inner">
		<span class="meta">ComfyUI Guide · open tutorials, workflows, and reference for ComfyUI</span>
		<div class="foot-links">
			<a href="{base}/">Overview</a>
			<a href="{base}/guides/installation">Installation</a>
			<a href="{base}/guides/first-workflow">First Workflow</a>
			<a href="{base}/gallery">Gallery</a>
			<a href={MOOSHIEUI_URL} target="_blank" rel="noopener noreferrer">MooshieUI</a>
			<a href={ANIMA_STYLES_URL} target="_blank" rel="noopener noreferrer">Anima Styles</a>
			<a href={REPO_URL} target="_blank" rel="noopener noreferrer">GitHub</a>
		</div>
	</div>
</footer>

<style>
	.site {
		padding: 40px 0;
		border-top: 1px solid var(--border-700);
		margin-top: 24px;
	}
	.foot-inner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		flex-wrap: wrap;
	}
	.meta {
		font-size: var(--text-xs);
		color: var(--text-subtle);
	}
	.foot-links {
		display: flex;
		gap: 18px;
		flex-wrap: wrap;
	}
	.foot-links a {
		font-size: var(--text-sm);
		color: var(--text-muted);
		transition: color var(--dur-fast);
	}
	.foot-links a:hover {
		color: var(--accent-400);
	}
</style>
