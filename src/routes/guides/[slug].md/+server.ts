import { error } from '@sveltejs/kit';
import { getPage, guideSlugs } from '$lib/server/guides';

export const prerender = true;

export function entries() {
	return guideSlugs().map((slug) => ({ slug }));
}

export function GET({ params }: { params: { slug: string } }) {
	const page = getPage(params.slug);
	if (!page) error(404, 'Not found');
	return new Response(page.markdown, {
		headers: { 'Content-Type': 'text/plain; charset=utf-8' }
	});
}
