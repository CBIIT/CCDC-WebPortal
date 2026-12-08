const baseUrl = `${process.env.REACT_APP_API_URL || ''}/service/globalsearch`;

async function post(path, body) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    payload = null;
  }
  if (!response.ok || !payload || payload.status !== 'success' || !payload.data) {
    const error = new Error((payload && payload.message)
      || (response.status === 503 ? 'Global search is temporarily unavailable. Please try again later.' : 'Unable to load global search results.'));
    error.status = response.status;
    error.code = payload && payload.code;
    throw error;
  }
  return payload;
}

export function searchGlobalSearch(body) {
  return post('', body);
}

export function countGlobalSearch(input) {
  return post('/count', { input });
}
