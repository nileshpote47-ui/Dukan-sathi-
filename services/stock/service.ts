import 'server-only'
import { unstable_cache } from 'next/cache'
import { STOCK_LINKS_MAX_AGE_MS, STOCK_SEARCH_CACHE_SECONDS } from '@/lib/config/stock'
import { log } from '@/lib/observability/log'
import { searchWordsInEnglish } from '@/services/translate/service'
import { getStockProvider, getStockProviderId } from './provider'
import { StockError, type StockSearchResult } from './types'

/*
 * The only entry points for stock photos. Searches are cached for 24 hours (provider rule) by
 * provider + query + page; the API key is never part of the cache key or the logs. Pixabay understands only
 * English, so Marathi/Hindi words are translated to English first (searchWordsInEnglish, cached).
 */
const cachedSearch = unstable_cache(
  async (_provider: string, query: string, page: number): Promise<StockSearchResult & { fetchedAt: number }> => ({
    ...(await getStockProvider().search(query, page)),
    fetchedAt: Date.now(),
  }),
  ['stock-search-v3'],
  { revalidate: STOCK_SEARCH_CACHE_SECONDS },
)

export async function searchStockPhotos(query: string, page: number): Promise<StockSearchResult> {
  const provider = getStockProviderId()
  if (!provider) throw new StockError('not_configured', 'Stock photos are not configured')
  try {
    const english = await searchWordsInEnglish(query)
    const words = (english ?? query).trim().toLowerCase()
    const cached = await cachedSearch(provider, words, page)
    // The cache can hand back an old result once while it refreshes; by then its photo links may have expired.
    const { fetchedAt, ...result } = cached
    const fresh = Date.now() - fetchedAt > STOCK_LINKS_MAX_AGE_MS ? await getStockProvider().search(words, page) : result
    return english ? { ...fresh, searchedFor: english } : fresh
  } catch (error) {
    log.error('[stock] search failed', { provider, code: error instanceof StockError ? error.code : 'unknown', reason: error instanceof Error ? error.message : 'unknown' })
    throw error instanceof StockError ? error : new StockError('unavailable', 'Stock search failed', { cause: error })
  }
}

export async function lookupStockPhoto(id: string) {
  const provider = getStockProvider()
  try {
    return { ...(await provider.lookup(id)), provider: provider.id }
  } catch (error) {
    log.error('[stock] lookup failed', { provider: provider.id, code: error instanceof StockError ? error.code : 'unknown', reason: error instanceof Error ? error.message : 'unknown' })
    throw error instanceof StockError ? error : new StockError('unavailable', 'Stock lookup failed', { cause: error })
  }
}
