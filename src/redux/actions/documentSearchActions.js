import * as types from "./actionTypes";
import * as globalSearchApi from "../../api/globalSearchApi";

let nextRequestId = 0;

export function loadDocumentSearchResultsSuccess(searchResults, requestId) {
  return { type: types.LOAD_DOCUMENT_SEARCH_RESULTS_SUCCESS, searchResults, requestId };
}

export function putSearchKeyword(searchText) {
  return { type: types.PUT_SEARCH_KEYWORD, searchText };
}

export function switchPage(pageInfo) {
  return { type: types.DOCUMENT_SEARCH_SWITCH_PAGE, pageInfo };
}

const positiveInteger = (value, fallback, maximum = Number.MAX_SAFE_INTEGER) => (Number.isSafeInteger(value) && value > 0 && value <= maximum ? value : fallback);

// Explicit criteria let the URL remain the source of truth for back/forward navigation.
export function searchGlobalSearch(criteria = {}) {
  return async (dispatch, getState) => {
    const current = getState().documentSearch;
    const keyword = typeof criteria.keyword === 'string' ? criteria.keyword.trim() : current.keyword;
    let category = criteria.keyword !== undefined && keyword !== current.keyword ? "all" : current.category;
    if (["all", "dataset", "resource", "about"].includes(criteria.category)) category = criteria.category;
    const pageSize = positiveInteger(criteria.pageSize, current.pageInfo.pageSize, 100);
    const reset = keyword !== current.keyword || category !== current.category || pageSize !== current.pageInfo.pageSize;
    const page = positiveInteger(criteria.page, reset ? 1 : current.pageInfo.page);
    nextRequestId += 1;
    const requestId = nextRequestId;
    dispatch({
      type: types.DOCUMENT_SEARCH_STARTED,
      requestId,
      criteria: {
        keyword, category, page, pageSize,
      },
    });
    try {
      const response = await globalSearchApi.searchGlobalSearch({
        input: keyword, category, first: pageSize, offset: (page - 1) * pageSize,
      });
      dispatch(loadDocumentSearchResultsSuccess(response.data, requestId));
      return response.data;
    } catch (error) {
      dispatch({type: types.DOCUMENT_SEARCH_FAILED, requestId, error: error.message || 'Unable to load global search results.'});
      // The visible error state owns request failures, including a disabled backend.
      return null;
    }
  };
}

export function startDocumentSearch(searchKeyword) {
  return searchGlobalSearch({keyword: searchKeyword, category: "all", page: 1});
}

export function selectSearchCategory(category) {
  return searchGlobalSearch({category, page: 1});
}

export function pageSelect(pageInfo) {
  return searchGlobalSearch(pageInfo);
}

export function changePageSize(pageSize) {
  return searchGlobalSearch({pageSize, page: 1});
}
