async function apiRequest(url, options) {
  const fetchOptions = {
    credentials: 'same-origin'
  };

  if (options) {
    if (options.method) {
      fetchOptions.method = options.method;
    }

    if (options.body) {
      fetchOptions.body = options.body;

      if (!(options.body instanceof FormData)) {
        fetchOptions.headers = {
          'Content-Type': 'application/json'
        };
      }
    }
  }

  const response = await fetch(url, fetchOptions);

  let data = {};
  try {
    data = await response.json();
  } catch (error) {
    data = {};
  }

  if (!response.ok) {
    let errorMessage = 'Something went wrong.';
    if (data && data.message) {
      errorMessage = data.message;
    }

    const requestError = new Error(errorMessage);
    requestError.status = response.status;
    throw requestError;
  }

  return data;
}
