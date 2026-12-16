import { BASE } from '../../site.constants';

/** A program page's address: `/programs/1083/`. */
export function programHref(id: number): string {
    return `${BASE}${id}/`;
}
