import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000";

/** Error type thrown by every service call, so the UI can rely on one shape. */
export class ApiError extends Error {
  status?: number;
  isNetworkError: boolean;

  constructor(message: string, status?: number, isNetworkError = false) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 10_000,
  headers: { "Content-Type": "application/json" },
});

// TODO: when you add auth, replace this with a real token (e.g. from expo-secure-store)
let authToken: string | null = null;
export const setAuthToken = (token: string | null) => {
  authToken = token;
};

/* ------------------------------ Request interceptor ------------------------------ */
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (authToken) {
      config.headers.set("Authorization", `Bearer ${authToken}`);
    }

    if (__DEV__) {
      console.log(
        `➡️  ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`,
        {
          params: config.params,
          data: config.data,
        },
      );
    }

    return config;
  },
  (error) => Promise.reject(error),
);

/* ------------------------------ Response interceptor ----------------------------- */
apiClient.interceptors.response.use(
  (response) => {
    if (__DEV__) {
      console.log(`⬅️  ${response.status} ${response.config.url}`);
    }
    return response;
  },
  (error: AxiosError<{ error?: string }>) => {
    if (__DEV__) {
      console.log(
        `❌ ${error.config?.url}`,
        error.response?.status ?? error.code,
        error.message,
      );
    }

    if (error.code === "ECONNABORTED") {
      return Promise.reject(
        new ApiError(
          "The request timed out. Please try again.",
          undefined,
          true,
        ),
      );
    }

    if (!error.response) {
      return Promise.reject(
        new ApiError(
          "Can't reach the server. Check your connection.",
          undefined,
          true,
        ),
      );
    }

    const { status, data } = error.response;

    if (status === 401) {
      // TODO: when you add auth, clear the token and send the user to the login screen here
    }

    const message = data?.error ?? `Something went wrong (${status})`;
    return Promise.reject(new ApiError(message, status));
  },
);
