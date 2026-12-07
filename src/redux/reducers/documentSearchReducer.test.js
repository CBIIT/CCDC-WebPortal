import reducer from './documentSearchReducer';
import * as types from '../actions/actionTypes';

test('catalog page actions cannot change the global-search page', () => {
  const initial = reducer(undefined, {});
  expect(reducer(initial, {type: types.SWITCH_PAGE, pageInfo: {page: 99, pageSize: 100}})).toBe(initial);
});

test('pending tabs retain badge counts while selecting their own total', () => {
  const initial = {...reducer(undefined, {}), keyword: 'cancer', counts: {dataset_count: 12, resource_count: 4, about_count: 3, total_count: 19}};
  const next = reducer(initial, {type: types.DOCUMENT_SEARCH_STARTED, requestId: 2, criteria: {keyword: 'cancer', category: 'about', page: 1, pageSize: 10}});
  expect(next.counts).toBe(initial.counts);
  expect(next.pageInfo.total).toBe(3);
  expect(next.loading).toBe(true);
});
