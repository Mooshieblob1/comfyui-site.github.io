import { json } from '@sveltejs/kit';
import { searchIndex } from '$lib/server/guides';

export const prerender = true;

export function GET() {
	return json(searchIndex());
}
