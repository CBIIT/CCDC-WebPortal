import React from 'react';
import {fireEvent, render, screen} from '@testing-library/react';
import {MemoryRouter, useLocation} from 'react-router-dom';
import NavBar from './NavBar';

const Location = () => {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}{location.search}</output>;
};

test('global header search preserves reserved characters as a single keyword', () => {
  render(<MemoryRouter initialEntries={['/about']}><NavBar /><Location /></MemoryRouter>);
  fireEvent.change(screen.getByRole('textbox', {name: 'Global search'}), {target: {value: '  A&B #p53?  '}});
  fireEvent.click(screen.getByRole('button', {name: 'Submit global search'}));
  const url = new URL(screen.getByTestId('location').textContent, 'http://localhost');
  expect(url.pathname).toBe('/sitesearch');
  expect([...url.searchParams.entries()]).toEqual([['keyword', 'A&B #p53?']]);
});

test('header form submission shares the global search route used by its button', () => {
  render(<MemoryRouter initialEntries={['/about']}><NavBar /><Location /></MemoryRouter>);
  fireEvent.change(screen.getByRole('textbox', {name: 'Global search'}), {target: {value: 'BC'}});
  fireEvent.submit(screen.getByRole('search'));
  expect(screen.getByTestId('location').textContent).toBe('/sitesearch?keyword=BC');
});
