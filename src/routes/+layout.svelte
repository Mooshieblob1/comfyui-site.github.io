<script lang="ts">
	import '../app.css';
	import '$lib/guide/guide.css';
	import GuideHeader from '$lib/components/guide/GuideHeader.svelte';
	import GuideSidebar from '$lib/components/guide/GuideSidebar.svelte';
	import GuideFooter from '$lib/components/guide/GuideFooter.svelte';
	import GuideSearch from '$lib/components/guide/GuideSearch.svelte';

	let { data, children } = $props();
</script>

<div id="top" class="wiki-shell">
	<GuideHeader />
	<div class="wiki-grid">
		<GuideSidebar nav={data.nav} />
		<main id="wiki-content" tabindex="-1">
			{@render children()}
		</main>
	</div>
	<GuideFooter />
</div>
<GuideSearch />
