import React from 'react';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import Pagination from '../../../components/Pagination';
import dropdownIcon from '../../../assets/globalSearch/dropdown.svg';

const PageSection = styled.div`
  width: 100%; padding-top: 4px;
  .dropdown-toggle::after { border: 0; width: 9px; height: 4.5px; background: url(${dropdownIcon}) center no-repeat; vertical-align: middle; }
`;

const PageInfo = ({ pageInfo, onPageSelect, onSizeSelect }) => (
  <PageSection aria-label="Search result pagination">
    <Pagination pageInfo={pageInfo} pageClick={(page) => onPageSelect({ page, pageSize: pageInfo.pageSize })} sizeClick={onSizeSelect} />
  </PageSection>
);
PageInfo.propTypes = {
  pageInfo: PropTypes.object.isRequired,
  onPageSelect: PropTypes.func.isRequired,
  onSizeSelect: PropTypes.func.isRequired,
};
export default PageInfo;
