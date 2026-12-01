import { nav, stats } from '$lib/server/guides';
import { UPDATED_ISO } from '$lib/site';

export function load() {
	return { nav, stats: stats(), updated: UPDATED_ISO };
}
