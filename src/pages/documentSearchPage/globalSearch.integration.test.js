import React from 'react';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import {Provider} from 'react-redux';
import {applyMiddleware, combineReducers, createStore} from 'redux';
import thunk from 'redux-thunk';
import {MemoryRouter, useLocation, useNavigate} from 'react-router-dom';
import DocumentSearchPage from './index';
import documentSearch from '../../redux/reducers/documentSearchReducer';

const originalFetch = global.fetch;
const counts = {dataset_count: 12, resource_count: 4, about_count: 3, total_count: 19};
const lists = {
  dataset: Array.from({length: 12}, (_, i) => ({type: 'dataset', id: `d${i}`, title: `Dataset ${i}`, link: `/dataset/d${i}`, case_id: 376})),
  resource: Array.from({length: 4}, (_, i) => ({type: 'resource', id: `r${i}`, title: `Resource ${i}`, link: `/resource/r${i}`, resource_type: 'Repository'})),
  about: Array.from({length: 3}, (_, i) => ({type: 'about', id: `a${i}`, title: `About ${i}`, link: '/about', text: ['About pediatric cancer research']})),
};
const lastRequest = () => JSON.parse(global.fetch.mock.calls[global.fetch.mock.calls.length - 1][1].body);
const HistoryControls = () => {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <button type="button" onClick={() => navigate(-1)}>Browser back</button>
      <output data-testid="current-url">{location.search}</output>
    </>
  );
};
const mount = () => render(
  <Provider store={createStore(combineReducers({documentSearch}), applyMiddleware(thunk))}>
    <MemoryRouter initialEntries={['/sitesearch?keyword=cancer']}>
      <DocumentSearchPage />
      <HistoryControls />
    </MemoryRouter>
  </Provider>
);

beforeEach(() => {
  global.fetch = jest.fn(async (url, options) => {
    const request = JSON.parse(options.body);
    if (request.input === 'unavailable') {
      return {ok: false, status: 503, json: async () => ({status: 'error', code: 'GLOBAL_SEARCH_UNAVAILABLE', message: 'Global search is temporarily unavailable.'})};
    }
    const results = request.category === 'all' ? Object.values(lists).flat() : lists[request.category];
    return {ok: true, status: 200, json: async () => ({status: 'success', data: {
      ...counts, category: request.category, first: request.first, offset: request.offset,
      results: results.slice(request.offset, request.offset + request.first),
    }})};
  });
});
afterEach(() => { global.fetch = originalFetch; });

test('connected search serializes one category request per tab/page/size and restores browser history', async () => {
  mount();
  await screen.findByRole('article', {name: 'Dataset: Dataset 0'});
  expect(global.fetch).toHaveBeenCalledTimes(1);
  expect(lastRequest()).toEqual({input: 'cancer', category: 'all', first: 10, offset: 0});

  fireEvent.click(screen.getByRole('tab', {name: /Resource\s*4/}));
  await screen.findByRole('article', {name: 'Resource: Resource 0'});
  expect(global.fetch).toHaveBeenCalledTimes(2);
  expect(lastRequest()).toEqual({input: 'cancer', category: 'resource', first: 10, offset: 0});
  expect(screen.getByRole('heading', {level: 2})).toHaveTextContent('4 Results');

  fireEvent.click(screen.getByRole('tab', {name: /Dataset\s*12/}));
  await screen.findByRole('article', {name: 'Dataset: Dataset 0'});
  expect(global.fetch).toHaveBeenCalledTimes(3);
  // The real shared pagination component, not a test replacement.
  fireEvent.click(screen.getByText('2', {selector: '.page-link'}));
  await screen.findByRole('article', {name: 'Dataset: Dataset 10'});
  expect(global.fetch).toHaveBeenCalledTimes(4);
  expect(lastRequest()).toEqual({input: 'cancer', category: 'dataset', first: 10, offset: 10});

  fireEvent.click(screen.getByText('20', {selector: '.dropdown-item'}));
  await screen.findByRole('article', {name: 'Dataset: Dataset 0'});
  expect(global.fetch).toHaveBeenCalledTimes(5);
  expect(lastRequest()).toEqual({input: 'cancer', category: 'dataset', first: 20, offset: 0});
  expect(new URLSearchParams(screen.getByTestId('current-url').textContent).get('page')).toBe('1');

  fireEvent.click(screen.getByRole('button', {name: 'Browser back'}));
  await screen.findByRole('article', {name: 'Dataset: Dataset 10'});
  expect(global.fetch).toHaveBeenCalledTimes(6);
  expect(lastRequest()).toEqual({input: 'cancer', category: 'dataset', first: 10, offset: 10});

  fireEvent.change(screen.getByRole('searchbox', {name: 'Search all content'}), {target: {value: 'A&B #p53?'}});
  fireEvent.submit(screen.getByRole('search'));
  await waitFor(() => expect(lastRequest()).toEqual({input: 'A&B #p53?', category: 'all', first: 10, offset: 0}));
  await screen.findByRole('article', {name: 'Dataset: Dataset 0'});
  expect(global.fetch).toHaveBeenCalledTimes(7);
  expect(new URLSearchParams(screen.getByTestId('current-url').textContent).get('keyword')).toBe('A&B #p53?');
});

test('connected backend errors remain errors rather than successful zero-result searches', async () => {
  mount();
  await screen.findByRole('article', {name: 'Dataset: Dataset 0'});
  fireEvent.change(screen.getByRole('searchbox', {name: 'Search all content'}), {target: {value: 'unavailable'}});
  fireEvent.submit(screen.getByRole('search'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Global search is temporarily unavailable.');
  expect(screen.getByRole('heading', {level: 2})).not.toHaveTextContent('0 Results');
  expect(screen.queryByRole('article')).not.toBeInTheDocument();
  const callCount = global.fetch.mock.calls.length;
  fireEvent.click(screen.getByRole('button', {name: 'Try again'}));
  await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(callCount + 1));
  await screen.findByRole('alert');
});
