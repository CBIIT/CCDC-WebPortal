/* eslint-env jest */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import Pagination from './index';

const renderPaginations = (pageInfo, onSizeSelect) => (
  <>
    <Pagination pageInfo={pageInfo} pageClick={jest.fn()} sizeClick={onSizeSelect} />
    <Pagination pageInfo={pageInfo} pageClick={jest.fn()} sizeClick={onSizeSelect} />
  </>
);

test('top and bottom pagination dropdowns open independently after results update', () => {
  const onSizeSelect = jest.fn();
  const view = render(renderPaginations({ page: 1, pageSize: 10, total: 75 }, onSizeSelect));
  const openAndSelect = (index, size) => {
    const toggle = screen.getAllByRole('button', { name: '10', exact: true })[index];
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle.nextElementSibling).toHaveClass('show');
    const option = Array.from(toggle.nextElementSibling.querySelectorAll('a')).find((item) => item.textContent === String(size));
    fireEvent.click(option);
    expect(onSizeSelect).toHaveBeenLastCalledWith(size);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  };
  openAndSelect(0, 20);
  openAndSelect(1, 50);
  view.rerender(renderPaginations({ page: 2, pageSize: 10, total: 76 }, onSizeSelect));
  openAndSelect(0, 100);
  openAndSelect(1, 20);
  expect(onSizeSelect).toHaveBeenCalledTimes(4);
});
