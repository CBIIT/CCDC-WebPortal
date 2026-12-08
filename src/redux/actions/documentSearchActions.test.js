import {createStore, applyMiddleware} from 'redux';
import thunk from 'redux-thunk';
import reducer from '../reducers/documentSearchReducer';
import {searchGlobalSearch, startDocumentSearch, selectSearchCategory, pageSelect, changePageSize} from './documentSearchActions';
import * as api from '../../api/globalSearchApi';

jest.mock('../../api/globalSearchApi');

const counts = {dataset_count: 12, resource_count: 4, about_count: 3, total_count: 19};
const response = (results = []) => ({status: 'success', data: {...counts, results}});
const store = () => createStore((state = {}, action) => ({documentSearch: reducer(state.documentSearch, action)}), applyMiddleware(thunk));
const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return {promise, resolve, reject};
};
beforeEach(() => {
  api.searchGlobalSearch.mockReset();
  api.searchGlobalSearch.mockResolvedValue(response());
});

test('search, tab, paging and size changes make category-specific API calls with correct offsets', async () => {
  const state = store();
  await state.dispatch(startDocumentSearch('  cancer  '));
  expect(api.searchGlobalSearch).toHaveBeenLastCalledWith({input: 'cancer', category: 'all', first: 10, offset: 0});
  await state.dispatch(pageSelect({page: 2}));
  expect(api.searchGlobalSearch).toHaveBeenLastCalledWith({input: 'cancer', category: 'all', first: 10, offset: 10});
  await state.dispatch(selectSearchCategory('resource'));
  expect(api.searchGlobalSearch).toHaveBeenLastCalledWith({input: 'cancer', category: 'resource', first: 10, offset: 0});
  expect(state.getState().documentSearch.pageInfo.total).toBe(4);
  expect(state.getState().documentSearch.counts.total_count).toBe(19);
  await state.dispatch(pageSelect({page: 2}));
  await state.dispatch(changePageSize(20));
  expect(api.searchGlobalSearch).toHaveBeenLastCalledWith({input: 'cancer', category: 'resource', first: 20, offset: 0});
  await state.dispatch(startDocumentSearch('leukemia'));
  expect(api.searchGlobalSearch).toHaveBeenLastCalledWith({input: 'leukemia', category: 'all', first: 20, offset: 0});
});

test('explicit URL criteria restore category, page and size for back/forward navigation', async () => {
  const state = store();
  await state.dispatch(searchGlobalSearch({keyword: 'cancer', category: 'dataset', page: 3, pageSize: 20}));
  expect(api.searchGlobalSearch).toHaveBeenLastCalledWith({input: 'cancer', category: 'dataset', first: 20, offset: 40});
  expect(state.getState().documentSearch).toMatchObject({keyword: 'cancer', category: 'dataset', pageInfo: {page: 3, pageSize: 20, total: 12}});
});

test('an older tab response cannot overwrite the most recently selected tab', async () => {
  const state = store();
  const old = deferred();
  const latest = deferred();
  api.searchGlobalSearch.mockReturnValueOnce(old.promise).mockReturnValueOnce(latest.promise);
  const oldRequest = state.dispatch(startDocumentSearch('cancer'));
  const newRequest = state.dispatch(selectSearchCategory('resource'));
  latest.resolve(response([{type: 'resource', id: 'r1'}]));
  await newRequest;
  old.resolve(response([{type: 'dataset', id: 'd1'}]));
  await oldRequest;
  expect(state.getState().documentSearch).toMatchObject({category: 'resource', results: [{type: 'resource', id: 'r1'}], loading: false, error: null});
});

test('an older failed request cannot hide newer results', async () => {
  const state = store();
  const old = deferred();
  api.searchGlobalSearch.mockReturnValueOnce(old.promise).mockResolvedValueOnce(response([{id: 'latest'}]));
  const oldRequest = state.dispatch(startDocumentSearch('old'));
  await state.dispatch(startDocumentSearch('latest'));
  old.reject(new Error('Old failure'));
  await oldRequest;
  expect(state.getState().documentSearch).toMatchObject({keyword: 'latest', error: null, results: [{id: 'latest'}]});
});

test('keyword change clears stale results/counts and API errors resolve into visible state', async () => {
  const state = store();
  api.searchGlobalSearch.mockResolvedValueOnce(response([{id: 'old'}]));
  await state.dispatch(startDocumentSearch('old'));
  const pending = deferred();
  api.searchGlobalSearch.mockReturnValueOnce(pending.promise);
  const request = state.dispatch(startDocumentSearch('new'));
  expect(state.getState().documentSearch).toMatchObject({loading: true, results: [], counts: {total_count: 0}});
  pending.reject(new Error('Global search is temporarily unavailable.'));
  await expect(request).resolves.toBeNull();
  expect(state.getState().documentSearch).toMatchObject({loading: false, error: 'Global search is temporarily unavailable.', results: []});
});
