import axios from 'axios';

type ErrorBody = { error?: string };

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ErrorBody | undefined;
    if (data && typeof data.error === 'string' && data.error.length > 0) {
      return data.error;
    }
    if (!error.response && (error.code === 'ERR_NETWORK' || error.message === 'Network Error')) {
      return 'Cannot reach the API. Confirm ngrok and the API are running, EXPO_PUBLIC_API_URL matches the current ngrok URL (no :3000), then restart Expo with --clear.';
    }
    if (error.message) {
      return error.message;
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}
