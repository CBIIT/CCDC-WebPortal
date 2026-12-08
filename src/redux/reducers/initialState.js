export default {
    participatingResources: {
      searchFilters: {
      },
      landing: [],
      searchCriteria: {
        facet_filters: {},
        pageInfo: {
          page: 1,
          pageSize: 10,
        }
      },
      searchResults: [],
      detail: {},
      datasets: [],
    },
    datasets: {
      searchCriteria: {
        search_text: "",
        resources_filter: [],
        pageInfo: {
            page: 1,
            pageSize: 10,
            total: 0,
        },
        sort: {
          name: "Dataset",
          k: "dataset_name.raw",
          v: "asc"
        }
      },
      searchResults: [],
      searchSourceResults: "all",
      resourcesList: [],
      viewType: "card",
      details: {},
    },
    documentSearch: {
      keyword: "",
      category: "all",
      results: [],
      counts: {
        dataset_count: 0, resource_count: 0, about_count: 0, total_count: 0,
      },
      loading: false,
      error: null,
      requestId: null,
      pageInfo: {
        page: 1,
        pageSize: 10,
        total: -1,
      },
    },
    application: {
      softwareVersion: "",
      siteDataUpdate: "",
      widgetUpdates: [],
      siteUpdates: [],
      pageInfo: {
        page: 1,
        pageSize: 3,
        total: 0,
      },
      glossaryTerms: {},
      glossaryLetters: {},
      glossaryDetails: {},
    },
};
