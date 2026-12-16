import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe, // grouping test
  expect, // assertEquals
  it, // function test
  vi, // Mocking utilities
} from "vitest";

import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

import { client, resetSessionState } from "./client";

const server = setupServer();

// CustomEvent tidak selalu tersedia secara global di environment Node.js,
// sedangkan API aplikasi kita membutuhkan event dengan property `detail`.
// Class ini menjadi implementasi pengganti sederhana untuk kebutuhan testing.
class TestCustomEvent extends Event {
  // `type`       : nama event, misalnya "auth:expired".
  // `options`    : konfigurasi tambahan event.
  // `options = {}`: default object kosong jika options tidak diberikan.
  constructor(type, options = {}) {
    // Memanggil constructor parent class (Event).
    // Ini menginisialisasi event, termasuk property `type`.
    super(type);

    // Menambahkan property `detail` secara manual.
    // Property ini digunakan untuk membawa data tambahan pada event.
    // Contoh: { reason: "session_expired" }
    this.detail = options.detail;
  }
}

beforeAll(() => {
  // Memulai MSW server sebelum seluruh test dijalankan.
  // Request HTTP akan ditangani oleh handler MSW.
  server.listen({
    // Test akan gagal jika aplikasi mengirim request
    // yang belum memiliki handler MSW.
    onUnhandledRequest: "error",
  });
});

beforeEach(() => {
  // Membersihkan state session sebelum setiap test.
  // Mencegah state dari test sebelumnya memengaruhi test berikutnya.
  resetSessionState();

  // Vitest menyediakan vi.stubGlobal() untuk mengganti atau menyediakan global variable selama testing.
  // Menyediakan object EventTarget sebagai simulasi window browser.
  // EventTarget mendukung addEventListener, removeEventListener, dan dispatchEvent.
  vi.stubGlobal("window", new EventTarget());

  // Mengganti global CustomEvent dengan class simulasi kita.
  // Dengan demikian, kode aplikasi tetap bisa menggunakan:
  // new CustomEvent("auth:expired", { detail: {...} })
  vi.stubGlobal("CustomEvent", TestCustomEvent);
});

afterEach(() => {
  // Menghapus seluruh handler MSW tambahan yang dibuat dalam test.
  // Handler bawaan tetap dipertahankan.
  server.resetHandlers();

  // Mengembalikan global yang di-stub ke kondisi semula.
  vi.unstubAllGlobals();
});

afterAll(() => {
  // Menghentikan MSW server setelah seluruh test selesai.
  server.close();
});

describe("API Client - Basic HTTP", () => {
  it("should send GET request successfully", async () => {
    server.use(
      http.get("*/test", () => {
        return HttpResponse.json({
          message: "GET success",
        });
      }),
    );

    const response = await client.get("/test");

    expect(response.status).toBe(200);
    expect(response.data).toEqual({
      message: "GET success",
    });
  });

  it("should send GET request with query params", async () => {
    server.use(
      http.get("*/test", ({ request }) => {
        const url = new URL(request.url);

        expect(url.searchParams.get("page")).toBe("2");
        expect(url.searchParams.get("limit")).toBe("10");

        return HttpResponse.json({
          message: "GET with params",
        });
      }),
    );

    const response = await client.get("/test", {
      page: 2,
      limit: 10,
    });

    expect(response.status).toBe(200);
  });

  it("should send POST request with payload", async () => {
    const payload = {
      name: "Ilham",
      email: "ilham@example.com",
    };

    server.use(
      http.post("*/test", async ({ request }) => {
        const body = await request.json();

        expect(body).toEqual(payload);

        return HttpResponse.json(
          { message: "POST success" },
          { status: 201 },
        );
      }),
    );

    const response = await client.post("/test", payload);

    expect(response.status).toBe(201);
    expect(response.data.message).toBe("POST success");
  });

  it("should send PUT request with payload", async () => {
    const payload = {
      name: "Updated Product",
    };

    server.use(
      http.put("*/test/1", async ({ request }) => {
        expect(await request.json()).toEqual(payload);

        return HttpResponse.json({
          message: "PUT success",
        });
      }),
    );

    const response = await client.put("/test/1", payload);

    expect(response.status).toBe(200);
    expect(response.data.message).toBe("PUT success");
  });

  it("should send PATCH request with payload", async () => {
    const payload = {
      name: "Patched Product",
    };

    server.use(
      http.patch("*/test/1", async ({ request }) => {
        expect(await request.json()).toEqual(payload);

        return HttpResponse.json({
          message: "PATCH success",
        });
      }),
    );

    const response = await client.patch("/test/1", payload);

    expect(response.status).toBe(200);
    expect(response.data.message).toBe("PATCH success");
  });

  it("should send DELETE request successfully", async () => {
    server.use(
      http.delete("*/test/1", () => {
        return new HttpResponse(null, {
          status: 204,
        });
      }),
    );

    const response = await client.del("/test/1");

    expect(response.status).toBe(204);
  });

  it("should send Accept application/json header", async () => {
    server.use(
      http.get("*/test", ({ request }) => {
        expect(request.headers.get("accept")).toContain(
          "application/json",
        );

        return HttpResponse.json({
          message: "Header verified",
        });
      }),
    );

    await client.get("/test");
  });
});

describe("API Client - Authentication", () => {
  it("should refresh token and retry original request", async () => {
    let productRequestCount = 0;
    let refreshRequestCount = 0;

    server.use(
      http.get("*/admin/products", () => {
        productRequestCount++;

        if (productRequestCount === 1) {
          return HttpResponse.json(
            { message: "Unauthenticated" },
            { status: 401 },
          );
        }

        return HttpResponse.json({
          data: [{ id: 1, name: "Product A" }],
        });
      }),

      http.post("*/auth/refresh", () => {
        refreshRequestCount++;

        return HttpResponse.json({
          message: "Token refreshed",
        });
      }),
    );

    const response = await client.get("/admin/products");

    expect(response.status).toBe(200);
    expect(response.data.data).toHaveLength(1);

    // Request awal + satu kali retry.
    expect(productRequestCount).toBe(2);

    // Refresh hanya satu kali.
    expect(refreshRequestCount).toBe(1);
  });

  it("should not refresh token when login returns 401", async () => {
    let refreshRequestCount = 0;

    server.use(
      http.post("*/auth/login", () => {
        return HttpResponse.json(
          { message: "Invalid credentials" },
          { status: 401 },
        );
      }),

      http.post("*/auth/refresh", () => {
        refreshRequestCount++;

        return HttpResponse.json({
          message: "Token refreshed",
        }, {status: 200});
      }),
    );
    await expect(
      client.post("/auth/login", {
        email: "wrong@example.com",
        password: "wrong-password",
      }),
    ).rejects.toMatchObject({
      response: {
        status: 401,
      },
    });

    expect(refreshRequestCount).toBe(1);
  });

  it("should refresh token for /auth/me when access token expires", async () => {
    let meRequestCount = 0;
    let refreshRequestCount = 0;

    server.use(
      http.get("*/auth/me", () => {
        meRequestCount++;

        if (meRequestCount === 1) {
          return HttpResponse.json(
            { message: "Unauthenticated" },
            { status: 401 },
          );
        }

        return HttpResponse.json({
          id: 1,
          name: "Ilham",
        });
      }),

      http.post("*/auth/refresh", () => {
        refreshRequestCount++;

        return HttpResponse.json({
          message: "Token refreshed",
        });
      }),
    );

    const response = await client.get("/auth/me");

    expect(response.status).toBe(200);
    expect(response.data.name).toBe("Ilham");
    expect(meRequestCount).toBe(2);
    expect(refreshRequestCount).toBe(1);
  });

  it("should not retry original request more than once", async () => {
    let productRequestCount = 0;
    let refreshRequestCount = 0;

    server.use(
      http.get("*/admin/products", () => {
        productRequestCount++;

        return HttpResponse.json(
          { message: "Still unauthenticated" },
          { status: 401 },
        );
      }),

      http.post("*/auth/refresh", () => {
        refreshRequestCount++;

        return HttpResponse.json({
          message: "Token refreshed",
        });
      }),
    );

    await expect(
      client.get("/admin/products"),
    ).rejects.toMatchObject({
      response: {
        status: 401,
      },
    });

    // Request awal + satu retry, tidak lebih.
    expect(productRequestCount).toBe(2);
    expect(refreshRequestCount).toBe(1);
  });
});

describe("API Client - Concurrent Refresh", () => {
  it("should use only one refresh request for concurrent 401 responses", async () => {
    const requestCounts = {
      products: 0,
      dashboard: 0,
      users: 0,
    };

    let refreshRequestCount = 0;

    server.use(
      http.get("*/admin/products", () => {
        requestCounts.products++;

        if (requestCounts.products === 1) {
          return HttpResponse.json(
            { message: "Unauthenticated" },
            { status: 401 },
          );
        }

        return HttpResponse.json({ data: [] });
      }),

      http.get("*/admin/dashboard", () => {
        requestCounts.dashboard++;

        if (requestCounts.dashboard === 1) {
          return HttpResponse.json(
            { message: "Unauthenticated" },
            { status: 401 },
          );
        }

        return HttpResponse.json({ data: {} });
      }),

      http.get("*/admin/users", () => {
        requestCounts.users++;

        if (requestCounts.users === 1) {
          return HttpResponse.json(
            { message: "Unauthenticated" },
            { status: 401 },
          );
        }

        return HttpResponse.json({ data: [] });
      }),

      http.post("*/auth/refresh", async () => {
        refreshRequestCount++;

        // Tahan refresh sebentar agar ketiga request
        // sempat menggunakan refreshPromise yang sama.
        await new Promise((resolve) => setTimeout(resolve, 50));

        return HttpResponse.json({
          message: "Token refreshed",
        });
      }),
    );

    const [products, dashboard, users] = await Promise.all([
      client.get("/admin/products"),
      client.get("/admin/dashboard"),
      client.get("/admin/users"),
    ]);

    expect(products.status).toBe(200);
    expect(dashboard.status).toBe(200);
    expect(users.status).toBe(200);

    // Setiap request dijalankan dua kali:
    // request awal + retry.
    expect(requestCounts.products).toBe(2);
    expect(requestCounts.dashboard).toBe(2);
    expect(requestCounts.users).toBe(2);

    // Tiga 401, tetapi hanya satu refresh.
    expect(refreshRequestCount).toBe(1);
  });
});

describe("API Client - Session Expiration", () => {
  it("should emit auth:expired when refresh returns 401", async () => {
    let expiredEventCount = 0;

    window.addEventListener("auth:expired", () => {
      expiredEventCount++;
    });

    server.use(
      http.get("*/admin/products", () => {
        return HttpResponse.json(
          { message: "Unauthenticated" },
          { status: 401 },
        );
      }),

      http.post("*/auth/refresh", () => {
        return HttpResponse.json(
          { message: "Refresh token expired" },
          { status: 401 },
        );
      }),

      http.post("*/auth/logout", () => {
        return new HttpResponse(null, {
          status: 204,
        });
      }),
    );

    await expect(
      client.get("/admin/products"),
    ).rejects.toMatchObject({
      response: {
        status: 401,
      },
    });

    expect(expiredEventCount).toBe(1);
  });

  it("should emit auth:expired only once for concurrent failed refresh", async () => {
    let expiredEventCount = 0;
    let refreshRequestCount = 0;

    window.addEventListener("auth:expired", () => {
      expiredEventCount++;
    });

    server.use(
      http.get("*/admin/:resource", () => {
        return HttpResponse.json(
          { message: "Unauthenticated" },
          { status: 401 },
        );
      }),

      http.post("*/auth/refresh", async () => {
        refreshRequestCount++;

        await new Promise((resolve) => setTimeout(resolve, 50));

        return HttpResponse.json(
          { message: "Refresh token expired" },
          { status: 401 },
        );
      }),

      http.post("*/auth/logout", () => {
        return new HttpResponse(null, {
          status: 204,
        });
      }),
    );

    const results = await Promise.allSettled([
      client.get("/admin/products"),
      client.get("/admin/dashboard"),
      client.get("/admin/users"),
    ]);

    expect(results.every((result) => result.status === "rejected")).toBe(
      true,
    );

    expect(refreshRequestCount).toBe(1);
    expect(expiredEventCount).toBe(1);
  });

  it("should allow auth:expired to be emitted again after session reset", async () => {
    let expiredEventCount = 0;

    window.addEventListener("auth:expired", () => {
      expiredEventCount++;
    });

    server.use(
      http.get("*/admin/products", () => {
        return HttpResponse.json(
          { message: "Unauthenticated" },
          { status: 401 },
        );
      }),

      http.post("*/auth/refresh", () => {
        return HttpResponse.json(
          { message: "Refresh token expired" },
          { status: 401 },
        );
      }),

      http.post("*/auth/logout", () => {
        return new HttpResponse(null, {
          status: 204,
        });
      }),
    );

    await expect(
      client.get("/admin/products"),
    ).rejects.toBeDefined();

    expect(expiredEventCount).toBe(1);

    // Simulasi login berhasil dan session baru dimulai.
    resetSessionState();

    await expect(
      client.get("/admin/products"),
    ).rejects.toBeDefined();

    expect(expiredEventCount).toBe(2);
  });

  it("should not emit auth:expired when refresh fails with server error", async () => {
    let expiredEventCount = 0;

    window.addEventListener("auth:expired", () => {
      expiredEventCount++;
    });

    server.use(
      http.get("*/admin/products", () => {
        return HttpResponse.json(
          { message: "Unauthenticated" },
          { status: 401 },
        );
      }),

      http.post("*/auth/refresh", () => {
        return HttpResponse.json(
          { message: "Internal server error" },
          { status: 500 },
        );
      }),
    );

    await expect(
      client.get("/admin/products"),
    ).rejects.toMatchObject({
      response: {
        status: 401,
      },
    });

    // 500 bukan berarti refresh token pasti invalid.
    expect(expiredEventCount).toBe(0);
  });
});
