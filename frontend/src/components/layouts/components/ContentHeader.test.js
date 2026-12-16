// flushPromises:
// Digunakan untuk menunggu Promise yang masih pending agar selesai diproses.
// Berguna ketika component menjalankan proses asynchronous,
// misalnya fetch data ketika component pertama kali dipasang (onMounted).
//
// mount:
// Digunakan untuk memasang component Vue ke lingkungan testing.
// mount() akan mengembalikan objek VueWrapper yang bisa kita gunakan
// untuk mengakses DOM, mencari element, melakukan interaksi, dan sebagainya.
import { flushPromises, mount } from '@vue/test-utils';

// describe:
// Mengelompokkan test berdasarkan component atau fitur.
//
// it:
// Mendefinisikan satu skenario pengujian.
//
// expect:
// Digunakan untuk membuat assertion (memeriksa hasil aktual
// apakah sesuai dengan hasil yang kita harapkan).
//
// afterEach:
// Hook yang dijalankan setelah setiap test selesai.
import { afterEach, describe, expect, it } from 'vitest';

// createMemoryHistory:
// Membuat history navigasi berbasis memori.
// Cocok untuk testing karena kita tidak membutuhkan URL browser sungguhan.
//
// createRouter:
// Membuat instance Vue Router yang akan digunakan oleh component.
import { createMemoryHistory, createRouter } from 'vue-router';

import ContentHeader from './ContentHeader.vue';

/*
|--------------------------------------------------------------------------
| ROUTES
|--------------------------------------------------------------------------
|
| Kita menyediakan daftar route palsu (dummy routes) untuk kebutuhan test.
|
| Kenapa?
| Karena ContentHeader mungkin menggunakan useRouter(), useRoute(),
| RouterLink, atau fitur Vue Router lainnya.
|
| Ketika component diuji secara terisolasi, aplikasi utama tidak otomatis
| berjalan. Karena itu, kita perlu menyediakan router sendiri.
|
*/
const routes = [
    { path: '/', component: { template: '<div />' } },
    { path: '/auth/login', component: { template: '<div />' } },
    { path: '/admin/dashboard', component: { template: '<div />' } },
    { path: '/admin/profile', component: { template: '<div />' } },
    { path: '/admin/product', component: { template: '<div />' } },
    { path: '/admin/product/:id', component: { template: '<div />' } },
];

/*
|--------------------------------------------------------------------------
| TEST HELPER: createWrapper()
|--------------------------------------------------------------------------
|
| Helper ini bertujuan menghindari penulisan setup component berulang kali.
|
| Bayangkan kita memiliki 10 test.
| Tanpa helper, kita harus membuat router dan melakukan mount()
| berulang kali pada setiap test.
|
| Dengan helper ini, kita cukup memanggil:
|
| const { wrapper, router } = await createWrapper()
|
| Kita juga bisa menentukan route awal:
|
| const { wrapper, router } = await createWrapper("/admin/product")
| 
| kenapa harus async? karena router.push(path) bersifat asynchronous
|
*/
const createWrapper = async (path = '/') => {
    const router = createRouter({
        // Menggunakan memory history agar navigasi berjalan di memori,
        // bukan mengubah URL browser sungguhan.
        history: createMemoryHistory(),
        // Mendaftarkan daftar route yang sudah kita definisikan sebelumnya.
        routes,
    });

    /*
    |--------------------------------------------------------------------------
    | MENENTUKAN INITIAL ROUTE
    |--------------------------------------------------------------------------
    |
    | router.push(path):
    | Meminta Vue Router melakukan navigasi menuju path yang diberikan.
    |
    | await:
    | Menunggu proses navigasi selesai sebelum melanjutkan kode.
    |
    | Contoh:
    | await router.push("/admin/dashboard")
    |
    | Setelah navigasi selesai, currentRoute akan menunjuk ke dashboard.
    |
    */

    await router.push(path);

    /*
    |--------------------------------------------------------------------------
    | MENUNGGU ROUTER SIAP
    |--------------------------------------------------------------------------
    |
    | router.isReady():
    | Menunggu initial navigation selesai.
    |
    | Ini berguna terutama ketika router memiliki proses initial navigation
    | yang asynchronous, misalnya navigation guard atau lazy-loaded route.
    |
    | Pada setup sederhana ini, setelah await router.push(path),
    | pemanggilan isReady() biasanya sudah redundan.
    | Namun, kita pertahankan agar konsep kesiapan router jelas.
    |
    */

    await router.isReady();

    /*
    |--------------------------------------------------------------------------
    | MOUNT COMPONENT
    |--------------------------------------------------------------------------
    |
    | mount():
    | Memasang component ContentHeader ke lingkungan testing Vue.
    |
    | global:
    | Konfigurasi global untuk component yang sedang diuji.
    |
    | plugins:
    | Mendaftarkan plugin yang dibutuhkan oleh component.
    |
    | [router]:
    | Memasang Vue Router sebagai plugin.
    |
    | Kenapa?
    | Agar ContentHeader bisa menggunakan fitur seperti:
    | - useRouter()
    | - useRoute()
    | - RouterLink
    | - RouterView
    |
    | Tanpa router, component yang membutuhkan Vue Router
    | bisa mengalami injection error.
    |
    */

    const wrapper = mount(ContentHeader, {
        global: {
            plugins: [router],
        },
    });

    /*
    |--------------------------------------------------------------------------
    | MENUNGGU ASYNCHRONOUS PROCESS
    |--------------------------------------------------------------------------
    |
    | flushPromises():
    | Menunggu Promise yang masih pending agar diselesaikan.
    |
    | Contoh penggunaan:
    | - Component menjalankan async function di onMounted().
    | - Component melakukan request API.
    | - Component menunggu hasil Promise sebelum menampilkan data.
    |
    | Catatan:
    | Ini tidak otomatis menyelesaikan timer atau semua jenis asynchronous
    | task. Timer perlu ditangani menggunakan mekanisme timer testing.
    |
    | Jika component tidak memiliki proses asynchronous,
    | pemanggilan ini mungkin tidak diperlukan.
    |
    */

    await flushPromises();

    /*
    |--------------------------------------------------------------------------
    | MENGEMBALIKAN HASIL
    |--------------------------------------------------------------------------
    |
    | Kita mengembalikan dua object:
    |
    | wrapper:
    | Untuk mengakses dan menguji component.
    |
    | router:
    | Untuk memeriksa route aktif, navigasi, dan sebagainya.
    |
    | Object shorthand:
    | { wrapper, router }
    |
    | Sama dengan:
    | {
    |     wrapper: wrapper,
    |     router: router
    | }
    |
    */

    return { wrapper, router };
};

const getLink = (wrapper, path) => {
    return wrapper.find(`a[href="${path}"]`);
};

const getAdminLabel = (wrapper) => {
    return wrapper.find(`div.relative.cursor-pointer.flex.items-center.h-\\[var\\(--height-container-header\\)\\]`);
};

describe('ContentHeader.vue', () => {
    /*
    |--------------------------------------------------------------------------
    | SHARED VARIABLE
    |--------------------------------------------------------------------------
    |
    | Kita deklarasikan wrapper di luar blok it().
    |
    | Kenapa?
    | Agar variabel ini dapat diakses oleh test dan afterEach().
    |
    | let digunakan karena nilai wrapper akan berubah:
    | awalnya undefined, kemudian diisi hasil mount().
    |
    */

    let wrapper;
    let router;

    /*
    |--------------------------------------------------------------------------
    | CLEANUP: AFTER EACH TEST
    |--------------------------------------------------------------------------
    |
    | afterEach():
    | Dijalankan setelah setiap test (it) selesai.
    |
    | Tujuannya membersihkan component agar tidak meninggalkan
    | instance atau efek samping yang memengaruhi test berikutnya.
    |
    */

    afterEach(() => {
        wrapper?.unmount();
        wrapper = null;
    });

    describe('Rendering', () => {
        it('renders hamburger', async () => {
            ({ wrapper } = await createWrapper());
            expect(wrapper.find('#get-menu').exists()).toBe(true);
        });

        it('renders Components navigation link', async () => {
            ({ wrapper } = await createWrapper());
            expect(getLink(wrapper, '/').exists()).toBe(true);
            expect(wrapper.text()).toContain('Components');
        });

        it('renders Login Navigation Link', async () => {
            ({ wrapper } = await createWrapper('/auth/login'));
            expect(getLink(wrapper, '/auth/login').exists());
            expect(wrapper.text()).toContain('Login');
        });

        it('rendeers Admin dropdown', async () => {
            ({ wrapper } = await createWrapper());
            expect(getAdminLabel(wrapper).exists()).toBe(true);
        });

        it('renders all Admin child links', async () => {
            ({ wrapper } = await createWrapper());
            expect(getLink(wrapper, '/admin/dashboard').exists()).toBe(true);
            expect(getLink(wrapper, '/admin/profile').exists()).toBe(true);
            expect(getLink(wrapper, '/admin/product').exists()).toBe(true);
        });
    });

    describe('Active Navigation', () => {
        it('active Components on root route', async () => {
            ({ wrapper } = await createWrapper('/'));
            const link = getLink(wrapper, '/');
            expect(link.classes()).toContain('router-link-active');
        });

        it('does not active Components on other routes', async () => {
            ({ wrapper } = await createWrapper('/auth/login'));
            const link = getLink(wrapper, '/');
            expect(link.classes()).not.toContain('router-link-active');
        });

        it('actives Login on login route', async () => {
            ({ wrapper } = await createWrapper('/auth/login'));
            const link = getLink(wrapper, '/auth/login');
            expect(link.classes()).toContain('router-link-active');
        });

        it('actives Dashboard on dashboard route', async () => {
            ({ wrapper } = await createWrapper('/admin/dashboard'));
            const link = getLink(wrapper, '/admin/dashboard');
            expect(link.classes()).toContain('router-link-active');
        });

        it('actives Profile on profile route', async () => {
            ({ wrapper } = await createWrapper('/admin/profile'));
            const link = getLink(wrapper, '/admin/profile');
            expect(link.classes()).toContain('router-link-active');
        });

        it('actives Product on product route', async () => {
            ({ wrapper } = await createWrapper('/admin/product'));
            const link = getLink(wrapper, '/admin/product');
            expect(link.classes()).toContain('router-link-active');
        });

        it('actives Admin dropdown on nested product route', async () => {
            ({ wrapper } = await createWrapper('/admin/product/123'));
            const link = getLink(wrapper, '/admin/product');
            expect(link.html()).toContain('before:w-full');
        });

        it('does not active Admin dropdown on login route', async () => {
            ({ wrapper } = await createWrapper('/auth/login'));
            expect(getAdminLabel(wrapper).classes()).not.toContain('router-link-active');
        });
    });

    describe('Navigation', () => {
        it('navigates to Login when Login link is clicked', async () => {
            ({ wrapper, router } = await createWrapper());
            await getLink(wrapper, '/auth/login').trigger('click');
            await flushPromises();
            expect(router.currentRoute.value.fullPath).toBe('/auth/login');
        });

        it('navigates to Dashboard from dropdown', async () => {
            ({ wrapper, router } = await createWrapper('/'));
            await getAdminLabel(wrapper).trigger('hover');
            await getLink(wrapper, '/admin/dashboard').trigger('click');
            await flushPromises();
            expect(router.currentRoute.value.fullPath).toBe('/admin/dashboard');
        });

        it('navigates to Profile from dropdown', async () => {
            ({ wrapper, router } = await createWrapper('/'));
            await getAdminLabel(wrapper).trigger('hover');
            await getLink(wrapper, '/admin/profile').trigger('click');
            await flushPromises();
            expect(router.currentRoute.value.fullPath).toBe('/admin/profile');
        });

        it('navigates to Product from dropdown', async () => {
            ({ wrapper, router } = await createWrapper('/'));
            await getAdminLabel(wrapper).trigger('hover');
            await getLink(wrapper, '/admin/product').trigger('click');
            await flushPromises();
            expect(router.currentRoute.value.fullPath).toBe('/admin/product');
        });
    });
});
