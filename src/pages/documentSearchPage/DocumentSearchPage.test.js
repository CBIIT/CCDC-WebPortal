/* eslint-env jest */
import React from 'react';
import 'bootstrap/dist/js/bootstrap.bundle.min';
import {
 fireEvent, render, screen, waitFor
} from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import DocumentSearchPage, { readSearchCriteria, searchUrl } from './DocumentSearchPage';

const counts = {
 dataset_count: 12, resource_count: 4, about_count: 3, total_count: 19
};
const result = {
 type: 'dataset', id: 'ds1', title: 'Cancer cohort', link: '/dataset/ds1', case_id: 376
};
const baseProps = {
  searchKeyword: 'cancer',
category: 'all',
counts,
resultList: [result],
  pageInfo: { page: 1, pageSize: 10, total: 19 },
loading: false,
error: null,
};
function LocationControls() {
  const location = useLocation();
  const navigate = useNavigate();
  return (
<>
<output aria-label="Current search URL">{location.search}</output>
<button type="button" onClick={() => navigate(-1)}>Back</button>
</>
);
}
const setup = (props = {}, entry = '/sitesearch?keyword=cancer') => {
  const onSearchGlobal = jest.fn();
  const view = render(<MemoryRouter initialEntries={[entry]}>
{React.createElement(DocumentSearchPage, { ...baseProps, ...props, onSearchGlobal })}
<LocationControls />
                      </MemoryRouter>);
  return { ...view, onSearchGlobal };
};

test('hydrates explicit tab and pagination criteria from a deep link', async () => {
  const { onSearchGlobal } = setup({}, '/sitesearch?keyword=Basal%20cell%20carcinoma&category=dataset&page=2&pageSize=20');
  await waitFor(() => expect(onSearchGlobal).toHaveBeenCalledWith({
 keyword: 'Basal cell carcinoma', category: 'dataset', page: 2, pageSize: 20
}));
  expect(screen.getByRole('searchbox')).toHaveValue('Basal cell carcinoma');
  expect(screen.getByRole('tab', { name: /Dataset/ })).toHaveAttribute('aria-selected', 'true');
});

test('each tab requests its category at page one, with keyboard navigation', async () => {
  const { onSearchGlobal } = setup();
  fireEvent.click(screen.getByRole('tab', { name: 'Resource 4' }));
  await waitFor(() => expect(onSearchGlobal).toHaveBeenLastCalledWith({
 keyword: 'cancer', category: 'resource', page: 1, pageSize: 10
}));
  const resource = screen.getByRole('tab', { name: 'Resource 4' });
  expect(resource).toHaveAttribute('aria-selected', 'true');
  fireEvent.keyDown(resource, { key: 'ArrowRight' });
  await waitFor(() => expect(onSearchGlobal).toHaveBeenLastCalledWith({
 keyword: 'cancer', category: 'about', page: 1, pageSize: 10
}));
  expect(screen.getByRole('tab', { name: 'About 3' })).toHaveFocus();
});

test('submitting a keyword safely encodes punctuation and resets tab/page', async () => {
  const { onSearchGlobal } = setup({ category: 'resource', pageInfo: { page: 3, pageSize: 20, total: 4 } }, '/sitesearch?keyword=cancer&category=resource&page=3&pageSize=20');
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'ALL & CNS +?' } });
  fireEvent.submit(screen.getByRole('search'));
  await waitFor(() => expect(onSearchGlobal).toHaveBeenLastCalledWith({
 keyword: 'ALL & CNS +?', category: 'all', page: 1, pageSize: 20
}));
  expect(screen.getByLabelText('Current search URL')).toHaveTextContent('keyword=ALL+%26+CNS+%2B%3F');
  expect(onSearchGlobal).toHaveBeenCalledTimes(2);
});

test('typing switches the magnifier to a clear button that clears and focuses without submitting', () => {
  const { container, onSearchGlobal } = setup({ searchKeyword: '' }, '/sitesearch');
  const input = screen.getByRole('searchbox');
  expect(container.querySelector('.search-icon')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
  fireEvent.change(input, { target: { value: 'cancer' } });
  expect(container.querySelector('.search-icon')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
  expect(input).toHaveValue('');
  expect(input).toHaveFocus();
  expect(container.querySelector('.search-icon')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
  expect(onSearchGlobal).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText('Current search URL')).toBeEmptyDOMElement();
});

test('a submitted keyword shows the clear button and clearing preserves the current results', () => {
  const { onSearchGlobal } = setup();
  fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
  expect(screen.getByRole('searchbox')).toHaveValue('');
  expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('19 Results for: “cancer”');
  expect(screen.getByLabelText('Current search URL')).toHaveTextContent('?keyword=cancer');
  expect(onSearchGlobal).toHaveBeenCalledTimes(1);
});

test('pagination and page-size changes use URL criteria without duplicate search calls', async () => {
  const { onSearchGlobal } = setup();
  fireEvent.click(screen.getByRole('button', { name: '2' }));
  await waitFor(() => expect(onSearchGlobal).toHaveBeenLastCalledWith({
 keyword: 'cancer', category: 'all', page: 2, pageSize: 10
}));
  fireEvent.click(screen.getByRole('button', { name: 'Back' }));
  await waitFor(() => expect(onSearchGlobal).toHaveBeenLastCalledWith({
 keyword: 'cancer', category: 'all', page: 1, pageSize: 10
}));
  fireEvent.click(screen.getByText('20'));
  await waitFor(() => expect(onSearchGlobal).toHaveBeenLastCalledWith({
 keyword: 'cancer', category: 'all', page: 1, pageSize: 20
}));
});

test('Back restores the previous tab and triggers the corresponding request', async () => {
  const { onSearchGlobal } = setup();
  fireEvent.click(screen.getByRole('tab', { name: 'Dataset 12' }));
  await waitFor(() => expect(onSearchGlobal).toHaveBeenLastCalledWith({
 keyword: 'cancer', category: 'dataset', page: 1, pageSize: 10
}));
  fireEvent.click(screen.getByRole('button', { name: 'Back' }));
  await waitFor(() => expect(onSearchGlobal).toHaveBeenLastCalledWith({
 keyword: 'cancer', category: 'all', page: 1, pageSize: 10
}));
  expect(screen.getByRole('tab', { name: 'All 19' })).toHaveAttribute('aria-selected', 'true');
});

test('loading, error/retry, and empty states are visible and do not show stale cards', () => {
  const loadingView = setup({ loading: true });
  expect(screen.getByText('Loading search results…')).toBeInTheDocument();
  expect(screen.queryByRole('article')).not.toBeInTheDocument();
  loadingView.unmount();
  const failedView = setup({ error: 'Global search is temporarily unavailable.' });
  expect(screen.getByRole('alert')).toHaveTextContent('Global search is temporarily unavailable.');
  expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Search unavailable');
  expect(screen.getByRole('tab', { name: 'All –' })).toBeInTheDocument();
  expect(screen.queryByText('0 Results')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(failedView.onSearchGlobal).toHaveBeenCalledTimes(2);
  failedView.unmount();
  setup({ resultList: [], counts: {} });
  expect(screen.getByText('No results for "cancer"')).toHaveAttribute('role', 'status');
  expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
});

test('an empty category names the submitted phrase even when other categories have results', () => {
  setup({
    searchKeyword: 'in North Carolina',
    category: 'dataset',
    counts: { dataset_count: 0, resource_count: 1, about_count: 0, total_count: 1 },
    resultList: [],
  }, '/sitesearch?keyword=in%20North%20Carolina&category=dataset');
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'unsubmitted edit' } });
  expect(screen.getByText('No results for "in North Carolina"')).toHaveAttribute('role', 'status');
  expect(screen.getByRole('tab', { name: 'All 1' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
});

test('normalizes invalid URL criteria and preserves encoded search values', () => {
  expect(readSearchCriteria('?keyword=a%26b&category=unknown&page=-4&pageSize=11')).toEqual({
 keyword: 'a&b', category: 'all', page: 1, pageSize: 10
});
  expect(readSearchCriteria('?page=9007199254740991')).toMatchObject({ page: 1 });
  expect(searchUrl({ keyword: 'a+b&c' })).toBe('/sitesearch?keyword=a%2Bb%26c&category=all&page=1&pageSize=10');
});

test('an empty out-of-range page offers recovery without implying zero matches', async () => {
  const { onSearchGlobal } = setup({ resultList: [], pageInfo: { page: 5, pageSize: 10, total: 19 } }, '/sitesearch?keyword=cancer&page=5');
  expect(screen.getByText('No results on this page.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Back to first page' }));
  await waitFor(() => expect(onSearchGlobal).toHaveBeenLastCalledWith({
 keyword: 'cancer', category: 'all', page: 1, pageSize: 10
}));
});

test('results-per-page dropdown opens on click with the app Bootstrap bundle loaded', () => {
  setup();
  const toggle = screen.getByRole('button', { name: '10' });
  const menu = toggle.nextElementSibling;
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(menu).toHaveClass('show');
  expect(Array.from(menu.querySelectorAll('a'), (item) => item.textContent)).toEqual(['10', '20', '50', '100']);
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(menu).not.toHaveClass('show');
});
