import * as types from "../actions/actionTypes";
import initialState from './initialState';

const emptyCounts = () => ({
  dataset_count: 0, resource_count: 0, about_count: 0, total_count: 0,
});

export default function documentSearchReducer(state = initialState.documentSearch, action) {
  switch (action.type) {
    case types.DOCUMENT_SEARCH_STARTED: {
      const {
        keyword, category, page, pageSize,
      } = action.criteria;
      const keywordChanged = keyword !== state.keyword;
      let total = category === 'all' ? state.counts.total_count : state.counts[`${category}_count`];
      if (keywordChanged) total = -1;
      return {
        ...state,
        keyword,
        category,
        results: [],
        counts: keywordChanged ? emptyCounts() : state.counts,
        pageInfo: {
          page,
          pageSize,
          total,
        },
        loading: true,
        error: null,
        requestId: action.requestId,
      };
    }
    case types.LOAD_DOCUMENT_SEARCH_RESULTS_SUCCESS: {
      if (action.requestId !== state.requestId) return state;
      const data = action.searchResults;
      const counts = Object.fromEntries(Object.keys(emptyCounts()).map((key) => [key, data[key] || 0]));
      return {
        ...state,
        results: data.results || [],
        counts,
        pageInfo: {...state.pageInfo, total: state.category === 'all' ? counts.total_count : counts[`${state.category}_count`]},
        loading: false,
        error: null,
      };
    }
    case types.DOCUMENT_SEARCH_FAILED:
      if (action.requestId !== state.requestId) return state;
      return {
        ...state, loading: false, error: action.error, results: [],
      };
    case types.PUT_SEARCH_KEYWORD:
      return {...state, keyword: action.searchText};
    case types.DOCUMENT_SEARCH_SWITCH_PAGE:
      return {...state, pageInfo: {...state.pageInfo, ...action.pageInfo}};
    default:
      return state;
  }
}
