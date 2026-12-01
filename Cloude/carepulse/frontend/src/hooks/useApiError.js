import { useCallback, useState } from 'react';
import { extractErrorMessage } from '../services/api';

export const useApiError = () => {
  const [error, setError] = useState('');

  const handleError = useCallback((err, fallback) => {
    const msg = extractErrorMessage(err, fallback);
    setError(msg);
    return msg;
  }, []);

  const clearError = useCallback(() => setError(''), []);

  return { error, setError, handleError, clearError };
};

export default useApiError;
