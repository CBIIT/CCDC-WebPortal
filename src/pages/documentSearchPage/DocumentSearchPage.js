import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import SearchResult from './SearchResult/SearchResult';
import PageInfo from './PageInfo/PageInfo';
import banner from '../../assets/globalSearch/banner.png';
import searchIcon from '../../assets/globalSearch/search.svg';
import clearIcon from '../../assets/img/xmark-solid.svg';

const categories = [
  { key: 'all', label: 'All', count: 'total_count' },
  { key: 'dataset', label: 'Dataset', count: 'dataset_count' },
  { key: 'resource', label: 'Resource', count: 'resource_count' },
  { key: 'about', label: 'About', count: 'about_count' },
];

const Banner = styled.section`
  position: relative;
  display: flex;
  align-items: center;
  min-width: 1420px;
  height: 167px;
  overflow: hidden;
`;
const BannerContent = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  width: 1420px;
  flex-shrink: 0;
  height: 100%;
  margin: 0 auto;
`;
const BannerArtwork = styled.div`
  position: absolute;
  left: 50%;
  top: 0;
  width: 1512px;
  height: 167px;
  transform: translateX(-50%);
  pointer-events: none;
  overflow: hidden;
  img {
    position: absolute;
    left: 47.59%;
    top: -1.2%;
    width: 52.53%;
    height: 102.4%;
    max-width: none;
  }
`;
const SearchForm = styled.form`
  position: relative;
  display: flex;
  width: 1040px;
  flex-shrink: 0;
  box-sizing: border-box;
  margin: 0 auto;
  height: 55px;
  .input-area { position: relative; display: flex; flex: 0 0 920px; width: 920px; background: white; }
  input {
    width: 100%; box-sizing: border-box; border: 2.5px solid #004187; border-right: none;
    border-radius: 0; padding: 5px 58px 5px 14px; color: #004187;
    background: white; font: 500 25px/25px Lato, sans-serif;
  }
  input::placeholder { color: #004187; opacity: 1; }
  input:focus { outline: 2px solid #0c79cc; outline-offset: -5px; }
  input::-webkit-search-cancel-button { -webkit-appearance: none; }
  .search-icon { position: absolute; right: 19px; top: 15px; pointer-events: none; }
  button[type='submit'] {
    flex: 0 0 120px; width: 120px; border: 0; border-radius: 0; background: #004187;
    color: white; font: 600 15px/1 Lato, sans-serif; letter-spacing: .3px;
  }
  button[type='submit']:hover { background: #075ba3; }
  .clear-search {
    position: absolute; right: 9px; top: 5.5px; width: 44px; height: 44px;
    display: flex; align-items: center; justify-content: center; padding: 0;
    border: 0; background: transparent; cursor: pointer;
  }
  .clear-search img { width: 20px; height: 20px; }
  button:focus-visible { outline: 3px solid #f1d40e; outline-offset: -5px; }
`;
const TabBar = styled.div`
  border-top: 1px solid #c3d5e0; border-bottom: 1px solid #c3d5e0;
  min-width: 1420px; height: 48px;
  [role='tablist'] {
    height: 100%; width: 1420px; margin: 0 auto;
    display: flex; align-items: stretch; justify-content: center; gap: 150px;
  }
`;
const Tab = styled.button`
  display: flex; align-items: center; gap: 4px; padding: 0;
  color: #004187; background: white; border: 0; border-bottom: 3px solid transparent;
  font: 700 14px/1 Lato, sans-serif; letter-spacing: .42px;
  span { font-weight: 400; letter-spacing: 0; }
  &[aria-selected='true'] { border-bottom-color: #004187; }
  &:hover { color: #0c79cc; }
  &:focus-visible { outline: 2px solid #0c79cc; outline-offset: -3px; }
`;
const ResultsSection = styled.section`
  min-width: 1420px; box-sizing: border-box; padding: 0 16px;
  .results-content {
    width: 1162px; box-sizing: border-box; margin: 0 auto; padding: 24px 60px 48px;
    border-left: 1px solid #c3d5e0; border-right: 1px solid #c3d5e0;
    display: flex; flex-direction: column; gap: 16px; min-height: 280px;
  }
  .results-content > * { width: 1040px; box-sizing: border-box; align-self: center; }
  h2 { margin: 0; padding: 15px 0; color: #212121; font: 500 25px/1.3 Lato, sans-serif; overflow-wrap: anywhere; }
  .search-message { color: #212121; padding: 12px 0; font-size: 18px; }
  .search-error { border-left: 4px solid #a62727; padding: 12px 16px; background: #fff4f4; }
  .search-error p { margin: 0 0 12px; }
  .search-error button { color: #004187; background: white; border: 1px solid #004187; padding: 6px 14px; }
`;

export const readSearchCriteria = (search) => {
  const query = new URLSearchParams(search);
  const category = query.get('category');
  const rawPage = query.get('page');
  const rawPageSize = query.get('pageSize');
  const page = /^\d+$/.test(rawPage || '') ? Number(rawPage) : 1;
  const pageSize = Number(rawPageSize || 10);
  return {
    keyword: (query.get('keyword') || '').trim().slice(0, 1000),
    category: categories.some((item) => item.key === category) ? category : 'all',
    page: Number.isSafeInteger(page) && page > 0 && page <= Math.floor(Number.MAX_SAFE_INTEGER / 100) ? page : 1,
    pageSize: [10, 20, 50, 100].includes(pageSize) ? pageSize : 10,
  };
};

export const searchUrl = ({
 keyword, category = 'all', page = 1, pageSize = 10
}) => {
  const query = new URLSearchParams({
 keyword, category, page: String(page), pageSize: String(pageSize)
});
  return `/sitesearch?${query.toString()}`;
};

const DocumentSearchPage = ({
 searchKeyword, category, counts, resultList, pageInfo, loading, error, onSearchGlobal
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const criteria = readSearchCriteria(location.search);
  const {
 keyword, category: activeCategory, page, pageSize
} = criteria;
  const [localText, setLocalText] = useState(keyword);
  const inputRef = useRef(null);
  const tabRefs = useRef([]);

  useEffect(() => {
    setLocalText(keyword);
    onSearchGlobal({
 keyword, category: activeCategory, page, pageSize
});
  }, [keyword, activeCategory, page, pageSize, onSearchGlobal]);

  const isCurrent = searchKeyword === keyword && category === activeCategory && pageInfo.page === page && pageInfo.pageSize === pageSize;
  const busy = loading || !isCurrent;
  const total = Number(counts[activeCategory === 'all' ? 'total_count' : `${activeCategory}_count`]) || 0;
  const go = (next) => {
    const url = searchUrl(next);
    if (`${location.pathname}${location.search}` === url) onSearchGlobal(next);
    else navigate(url);
  };
  const submit = (event) => {
    event.preventDefault();
    go({
 keyword: localText.trim(), category: 'all', page: 1, pageSize
});
  };
  const selectCategory = (next) => {
    if (next !== activeCategory) go({ ...criteria, category: next, page: 1 });
  };
  const moveTab = (event, index) => {
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % categories.length;
    else if (event.key === 'ArrowLeft') next = (index + categories.length - 1) % categories.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = categories.length - 1;
    if (next !== undefined) {
      event.preventDefault();
      tabRefs.current[next].focus();
      selectCategory(categories[next].key);
    }
  };
  const retry = () => onSearchGlobal(criteria);
  let content = <SearchResult resultList={resultList} />;
  if (busy) content = <p className="search-message" role="status">Loading search results…</p>;
  else if (error) {
    content = (
      <div className="search-error" role="alert">
        <p>{error}</p>
        <button type="button" onClick={retry}>Try again</button>
      </div>
    );
  } else if (!keyword) content = <p className="search-message">Enter a keyword to search datasets, participating resources, and About content.</p>;
  else if (!resultList.length && total > 0) {
    content = (
      <div className="search-message">
        <p>No results on this page.</p>
        <button type="button" onClick={() => go({ ...criteria, page: 1 })}>Back to first page</button>
      </div>
    );
  } else if (!resultList.length) content = <p className="search-message" role="status">{`No results for "${keyword}"`}</p>;
  const noResults = !busy && !error && !!keyword && total === 0 && !resultList.length;
  let summary = `${total.toLocaleString()} Results`;
  if (busy) summary = 'Searching';
  else if (error) summary = 'Search unavailable';

  return (
    <>
      <h1 className="visually-hidden">Global search</h1>
      <Banner aria-label="Global search">
        <BannerContent>
          <BannerArtwork aria-hidden="true">
            <img src={banner} alt="" aria-hidden="true" />
          </BannerArtwork>
          <SearchForm onSubmit={submit} role="search">
            <div className="input-area">
              <input
                ref={inputRef}
                type="search"
                aria-label="Search all content"
                placeholder="Type to search"
                maxLength={1000}
                value={localText}
                onChange={(event) => setLocalText(event.target.value)}
              />
              {localText.length > 0 ? (
                <button
                  type="button"
                  className="clear-search"
                  aria-label="Clear search"
                  onClick={() => {
                    setLocalText('');
                    inputRef.current.focus();
                  }}
                >
                  <img src={clearIcon} alt="" aria-hidden="true" />
                </button>
              ) : <img className="search-icon" src={searchIcon} alt="" aria-hidden="true" />}
            </div>
            <button type="submit">SUBMIT</button>
          </SearchForm>
        </BannerContent>
      </Banner>
      <TabBar>
        <div role="tablist" aria-label="Search categories">
          {categories.map((item, index) => (
            <Tab
              key={item.key}
              id={`search-tab-${item.key}`}
              ref={(element) => { tabRefs.current[index] = element; }}
              type="button"
              role="tab"
              aria-selected={activeCategory === item.key}
              aria-controls="search-results"
              tabIndex={activeCategory === item.key ? 0 : -1}
              onClick={() => selectCategory(item.key)}
              onKeyDown={(event) => moveTab(event, index)}
            >
              {item.label}
              {' '}
              <span>{!error && searchKeyword === keyword ? (Number(counts[item.count]) || 0).toLocaleString() : '–'}</span>
            </Tab>
          ))}
        </div>
      </TabBar>
      <ResultsSection id="search-results" role="tabpanel" aria-labelledby={`search-tab-${activeCategory}`} aria-busy={busy}>
        <div className="results-content">
          {!noResults && (
            <h2 aria-live="polite">
              {summary}
              {keyword ? ` for: “${keyword}”` : ''}
            </h2>
          )}
          {content}
          {!busy && !error && resultList.length > 0 && (
            <PageInfo
              pageInfo={{ page, pageSize, total }}
              onPageSelect={({ page: nextPage }) => go({ ...criteria, page: nextPage })}
              onSizeSelect={(size) => go({ ...criteria, page: 1, pageSize: size })}
            />
          )}
        </div>
      </ResultsSection>
    </>
  );
};

DocumentSearchPage.propTypes = {
  searchKeyword: PropTypes.string,
  category: PropTypes.string,
  counts: PropTypes.object,
  resultList: PropTypes.array,
  pageInfo: PropTypes.object,
  loading: PropTypes.bool,
  error: PropTypes.string,
  onSearchGlobal: PropTypes.func.isRequired,
};
DocumentSearchPage.defaultProps = {
  searchKeyword: '',
  category: 'all',
  counts: {},
  resultList: [],
  pageInfo: { page: 1, pageSize: 10, total: 0 },
  loading: false,
  error: null,
};
export default DocumentSearchPage;
