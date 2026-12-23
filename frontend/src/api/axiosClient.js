import axios from "axios";

// Địa chỉ backend Spring Boot. Hỗ trợ cả VITE_API_URL=http://localhost:8080 và http://localhost:8080/api
const rawBase = import.meta.env?.VITE_API_URL || "http://localhost:8080/api";
const BASE_URL = rawBase.replace(/\/+$/, "").endsWith("/api")
  ? rawBase.replace(/\/+$/, "")
  : `${rawBase.replace(/\/+$/, "")}/api`;

export const TOKEN_KEY = "token";

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY) || localStorage.getItem("bm_token"),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem("bm_token");
  },
};

const axiosClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

// Gắn JWT vào mọi request (middleware Auth/JWT do TV2 làm ở backend)
axiosClient.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Trả thẳng response.data; chuẩn hoá lỗi về dạng { status, message, data }
axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status ?? 0;
    const data = error.response?.data;
    let message = data?.message || data?.error || error.message;

    if (status === 0) message = "Không kết nối được máy chủ. Kiểm tra backend đã chạy chưa.";
    if (status === 401) {
      tokenStorage.clear();
      // Để router/layout tự lắng nghe và chuyển về trang đăng nhập
      window.dispatchEvent(new CustomEvent("auth:unauthorized"));
      message = data?.message || "Phiên đăng nhập đã hết hạn.";
    }
    if (status === 403) message = data?.message || "Bạn không có quyền thực hiện thao tác này.";

    return Promise.reject({ status, message, data });
  }
);

export default axiosClient;

