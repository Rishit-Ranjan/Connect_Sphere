export const getAuthToken = () => null;

export const storeAuthToken = (_token, _rememberMe) => {
  // Authentication is held in an HTTP-only cookie. This migration intentionally
  // does not recreate browser-storage credentials.
  clearAuthToken();
};

export const clearAuthToken = () => {
  localStorage.removeItem('token');
  sessionStorage.removeItem('token');
};
