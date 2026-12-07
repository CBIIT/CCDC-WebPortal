import { connect } from 'react-redux';
import DocumentSearchPage from './DocumentSearchPage';
import { searchGlobalSearch } from '../../redux/actions/documentSearchActions';

const mapStateToProps = ({ documentSearch }) => ({
  searchKeyword: documentSearch.keyword,
  category: documentSearch.category,
  counts: documentSearch.counts,
  resultList: documentSearch.results,
  pageInfo: documentSearch.pageInfo,
  loading: documentSearch.loading,
  error: documentSearch.error,
});

export default connect(mapStateToProps, { onSearchGlobal: searchGlobalSearch })(DocumentSearchPage);
