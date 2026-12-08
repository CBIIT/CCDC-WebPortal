import {searchGlobalSearch, countGlobalSearch} from './globalSearchApi';

const originalFetch = global.fetch;
beforeEach(() => { global.fetch = jest.fn(); });
afterAll(() => { global.fetch = originalFetch; });

test('posts selected category and paging to the global-search endpoint', async () => {
  const payload = {status: 'success', data: {results: [], total_count: 0}};
  global.fetch.mockResolvedValue({ok: true, status: 200, json: async () => payload});
  const body = {input: 'cancer & rare', category: 'resource', first: 20, offset: 40};
  expect(await searchGlobalSearch(body)).toEqual(payload);
  expect(global.fetch).toHaveBeenCalledWith(expect.stringMatching(/\/service\/globalsearch$/), {
    method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body),
  });
});

test('counts-only uses its endpoint without retrieving result pages', async () => {
  global.fetch.mockResolvedValue({ok: true, status: 200, json: async () => ({status: 'success', data: {total_count: 4}})});
  await countGlobalSearch('cancer');
  expect(global.fetch).toHaveBeenCalledTimes(1);
  expect(global.fetch).toHaveBeenCalledWith(expect.stringMatching(/\/globalsearch\/count$/), expect.objectContaining({body: '{"input":"cancer"}'}));
});

test('preserves backend unavailable/error details for the visible error state', async () => {
  global.fetch.mockResolvedValue({ok: false, status: 503, json: async () => ({status: 'error', code: 'GLOBAL_SEARCH_UNAVAILABLE', message: 'Global search is temporarily unavailable.'})});
  await expect(searchGlobalSearch({input: 'cancer'})).rejects.toMatchObject({
    message: 'Global search is temporarily unavailable.', status: 503, code: 'GLOBAL_SEARCH_UNAVAILABLE',
  });
});

test('handles non-JSON errors without exposing parser errors', async () => {
  global.fetch.mockResolvedValue({ok: false, status: 503, json: async () => { throw new Error('Unexpected token <'); }});
  await expect(searchGlobalSearch({input: 'cancer'})).rejects.toThrow('Global search is temporarily unavailable.');
});

test('rejects malformed success responses rather than rendering them as empty results', async () => {
  global.fetch.mockResolvedValue({ok: true, status: 200, json: async () => ({})});
  await expect(searchGlobalSearch({input: 'cancer'})).rejects.toThrow('Unable to load global search results.');
});
