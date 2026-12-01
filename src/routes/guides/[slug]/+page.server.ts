import { error } from '@sveltejs/kit';
import { getPage, guideSlugs, neighbours, rawHrefFor } from '$lib/server/guides';

export function entries() {
	return guideSlugs().map((slug) => ({ slug }));
}

export function load({ params }: { params: { slug: string } }) {
	const page = getPage(params.slug);
	if (!page) error(404, 'Guide not found');
	return {
		page,
		rawHref: rawHrefFor(params.slug),
		...neighbours(params.slug)
	};
}
