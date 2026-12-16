import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL;

const config = {
  baseURL: BASE_URL,
  headers: { Accept: "application/json" },
  withCredentials: true, // Mengirim HttpOnly Cookie ke backend.
  timeout: 15000,
};

// Instance utama: seluruh request aplikasi menggunakan ini.
// Memiliki response interceptor untuk auto-refresh dan retry.
const api = axios.create(config);

// Instance khusus refresh dan logout.
// Tidak memiliki interceptor api, sehingga mencegah infinite loop.
const raw = axios.create(config);

// Endpoint yang tidak boleh memicu auto-refresh.
// /auth/me sengaja tidak dimasukkan agar tetap bisa refresh
// ketika access token expired saat halaman di-reload.
const NO_REFRESH = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/logout",
];

const isAuthPath = (url = "") => {
  try {
    const pathname = new URL(
      url,
      BASE_URL || window.location.origin
    ).pathname.replace(/\/+$/, "");

    return NO_REFRESH.some((path) => pathname === path);
  } catch {
    return false;
  }
};

// ============================================================
// LOGOUT
// ============================================================

// Logout manual. Best-effort: logout lokal tetap bisa berjalan
// meskipun backend sedang offline atau mengalami error.
export async function logout() {
  try {
    await raw.post("/auth/logout");
  } catch {
    // Abaikan error dari server.
  }
}

// ============================================================
// SESSION EXPIRATION
// ============================================================

// Penanda agar event auth:expired hanya dikirim satu kali.
// Berguna ketika beberapa request gagal refresh secara bersamaan.
let expiredEmitted = false;

function expireSession() {
  // Jika event sudah pernah dikirim, hentikan eksekusi.
  if (expiredEmitted) return;

  // Tandai sebelum proses berikutnya agar pemanggilan lain
  // tidak mengirim event yang sama berulang kali.
  expiredEmitted = true;

  // Minta backend membersihkan HttpOnly Cookie.
  // Fire-and-forget: tidak menunggu response logout.
  logout();

  // Beri tahu aplikasi bahwa sesi user sudah tidak valid.
  // Auth Store / App.vue dapat mendengarkan event ini.
  window.dispatchEvent(new CustomEvent("auth:expired"));
}

// Dipanggil setelah login berhasil.
// Mengembalikan flag ke false agar sesi baru dapat mengirim
// event auth:expired kembali jika nantinya diperlukan.
export function resetSessionState() {
  expiredEmitted = false;
}

// ============================================================
// REFRESH SESSION
// ============================================================

// Menyimpan Promise refresh yang sedang berjalan.
//
// Mengapa di luar function?
// Karena semua request yang mendapatkan 401 harus bisa
// menggunakan Promise yang sama.
//
// Contoh:
// Request A -> 401 -> membuat refresh Promise.
// Request B -> 401 -> menggunakan Promise milik A.
// Request C -> 401 -> menggunakan Promise milik A.
//
// Hasilnya: 3 request hanya memicu 1 kali POST /auth/refresh.
let refreshPromise = null;

function refreshSession() {
  // Belum ada proses refresh? Buat satu request baru.
  if (!refreshPromise) {
    refreshPromise = raw
      .post("/auth/refresh")
      .catch((err) => {
        const status = err.response?.status;

        // Hanya anggap sesi benar-benar mati jika backend
        // secara eksplisit menolak refresh token (401/403).
        // Network error dan 5xx tidak otomatis mengakhiri sesi.
        if (status === 401 || status === 403) {
          expireSession();
        }

        // Teruskan rejection agar interceptor tahu refresh gagal.
        throw err;
      })
      .finally(() => {
        // Selalu bersihkan Promise setelah selesai,
        // baik berhasil maupun gagal.
        // Request berikutnya dapat membuat refresh baru.
        refreshPromise = null;
      });
  }

  // Semua pemanggil menunggu Promise yang sama.
  return refreshPromise;
}

// ============================================================
// RESPONSE INTERCEPTOR
// ============================================================

api.interceptors.response.use(
  // Response sukses langsung diteruskan ke pemanggil.
  (res) => res,

  // Menangani response error, khususnya HTTP 401.
  async (error) => {
    const original = error.config;

    // Jangan refresh jika:
    // 1. Konfigurasi request tidak tersedia.
    // 2. Status bukan 401.
    // 3. Request sudah pernah di-retry.
    // 4. Endpoint termasuk NO_REFRESH.
    if (
      !original ||
      error.response?.status !== 401 ||
      original._retry ||
      isAuthPath(original.url)
    ) {
      return Promise.reject(error);
    }

    // Tandai request agar hanya boleh melakukan retry sekali.
    // Mencegah infinite loop jika retry tetap mendapatkan 401.
    original._retry = true;

    try {
      // Tunggu refresh selesai.
      // Jika ada beberapa request 401 bersamaan,
      // semuanya menunggu refreshPromise yang sama.
      await refreshSession();
    } catch {
      // Refresh gagal: teruskan error dari request awal
      // kepada komponen/service yang memanggilnya.
      return Promise.reject(error);
    }

    // Refresh berhasil: kirim ulang request asli.
    // Setiap request mengulang URL dan konfigurasi miliknya sendiri.
    return api(original);
  }
);

// ============================================================
// HTTP CLIENT
// ============================================================

const request = (method, url, data = null, cfg = {}) =>
  api({ method, url, data, ...cfg });

export const client = {
  get: (url, params = {}, cfg) =>
    request("GET", url, null, { params, ...cfg }),

  post: (url, data, cfg) =>
    request("POST", url, data, cfg),

  put: (url, data, cfg) =>
    request("PUT", url, data, cfg),

  patch: (url, data, cfg) =>
    request("PATCH", url, data, cfg),

  del: (url, cfg) =>
    request("DELETE", url, null, cfg),
};

// Kompatibilitas dengan kode lama yang menggunakan useClient().
export const useClient = () => client;