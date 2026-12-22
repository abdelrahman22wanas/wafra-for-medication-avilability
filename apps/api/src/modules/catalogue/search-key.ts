import { normalizeQuery } from '@wafra/shared';

/**
 * One spelling for stored names and for searches, on top of QueryNormalizer:
 * "500 MG" = "500mg", "1 gm" = "1g", "f.c." = "f c", ة = ه, and بنادول = بانادول.
 */
export function searchKey(input: string): string {
  return normalizeQuery(input)
    .replace(/[/+-]/g, ' ')
    .replace(/(?<!\d)\.|\.(?!\d)/g, ' ')
    .replace(/(\d)\s+(?=(?:mg|mcg|gm|g|ml|iu|%|مجم|مكجم|جم|مل)(?![\p{L}\p{N}]))/gu, '$1')
    .replace(/(\d)gm(?![a-z])/g, '$1g')
    .replace(/ة/g, 'ه')
    .replace(/(?<=\p{Script=Arabic})ا/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}
