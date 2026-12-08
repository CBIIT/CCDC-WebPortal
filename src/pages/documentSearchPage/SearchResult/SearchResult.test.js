/* eslint-env jest */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SearchResult from './SearchResult';

const renderResults = (results) => render(<MemoryRouter><SearchResult resultList={results} /></MemoryRouter>);

test('renders Dataset clinical card fields without inventing missing values', () => {
  renderResults([{
 type: 'dataset',
id: 'ds1',
title: 'CEDCD',
link: '/dataset/ds1',
case_id: 0,
    case_sex: [{ n: 'Male', k: 'male', v: 207 }, { k: 'Female', v: 169 }],
    case_age_at_diagnosis: [{ k: '39-87 years', v: -1 }],
case_race: [{ k: 'White', v: 201 }],
    case_disease_diagnosis: [{ k: 'Basal cell carcinoma', v: 376 }]
}]);
  expect(screen.getByRole('link', { name: 'CEDCD' })).toHaveAttribute('href', '/dataset/ds1');
  expect(screen.getByText('0')).toBeInTheDocument();
  expect(screen.getByText('Male (207), Female (169)')).toBeInTheDocument();
  expect(screen.getByText('39-87 years')).toBeInTheDocument();
  expect(screen.getByText('White (201)')).toBeInTheDocument();
  expect(screen.getByText('Basal cell carcinoma')).toBeInTheDocument();
  expect(screen.queryByText(/Not available/)).not.toBeInTheDocument();
});

test('Resource cards expand descriptions and use actual provider metadata and URLs', () => {
  renderResults([{
 type: 'resource',
id: 'r1',
title: 'Provider',
link: '/resource/r1',
    description: 'Long provider description',
resource_type: 'Repository',
    data_update_date: '2026-05-25',
resource_uri: 'https://example.org/data'
}]);
  const toggle = screen.getByRole('button', { name: 'Expand description for Provider' });
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(toggle);
  expect(screen.getByRole('button', { name: 'Collapse description for Provider' })).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByText('Repository')).toBeInTheDocument();
  expect(screen.getByText('05/25/2026')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /example.org\/data/ })).toHaveAttribute('rel', 'noopener noreferrer');
  expect(screen.queryByText('PDF, JSON')).not.toBeInTheDocument();
});

test('About snippets allow bold text but never execute or retain unsafe HTML', () => {
  const { container } = renderResults([{
 type: 'about',
id: 'about',
title: 'About CCDC',
link: '/about',
    description: 'Fallback',
text: ['Childhood <b>cancer</b> <img src=x onerror=alert(1)>research<script>alert(1)</script>']
}]);
  expect(screen.getByText('cancer').tagName).toBe('STRONG');
  expect(container.querySelector('script')).toBeNull();
  expect(container.querySelector('img[src="x"]')).toBeNull();
  expect(container.textContent).not.toContain('alert(1)');
  expect(screen.getByRole('link', { name: 'About CCDC' })).toHaveAttribute('href', '/about');
});

test('About uses the description fallback and unsafe URLs fall back to an internal page', () => {
  renderResults([
    {
 type: 'about', id: 'about', title: 'About', link: '/about', description: 'Fallback copy', text: []
},
    {
 type: 'resource', id: 'r1', title: 'Provider', link: '/resource/r1', resource_uri: ['javascript', 'alert(1)'].join(':')
},
  ]);
  expect(screen.getByText('Fallback copy')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /localhost\/resource\/r1/ })).toHaveAttribute('href', '/resource/r1');
});
