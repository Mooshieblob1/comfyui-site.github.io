import { fullMarkdown } from '$lib/server/guides';
import { SITE_URL } from '$lib/site';

export const prerender = true;

export function GET() {
	return new Response(fullMarkdown(SITE_URL), {
		headers: { 'Content-Type': 'text/plain; charset=utf-8' }
	});
}
