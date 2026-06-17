export const getApiErrorMessage = (
  error,
  fallback = 'Something went wrong'
) => {
  const data = error?.response?.data;

  if (typeof data === 'string') return data;
  if (data?.error) return data.error;
  if (data?.message) return data.message;
  if (data?.detail) return data.detail;
  if (data?.non_field_errors?.[0]) return data.non_field_errors[0];
  if (data && typeof data === 'object') {
    const firstFieldError = Object.values(data)
      .flat()
      .find(Boolean);
    if (firstFieldError) return String(firstFieldError);
  }

  return error?.message || fallback;
};
