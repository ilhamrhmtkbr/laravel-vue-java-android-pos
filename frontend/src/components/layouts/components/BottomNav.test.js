import { mount, flushPromises } from '@vue/test-utils';
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { createRouter, createMemoryHistory } from 'vue-router';

import BottomNav from './BottomNav.vue';

// --------------------------------------------------
// Helpers
// --------------------------------------------------

const routes = [
    { path: '/', component: { template: '<div />' } },
    { path: '/auth/login', component: { template: '<div />' } },
    { path: '/admin/dashboard', component: { template: '<div />' } },
    { path: '/admin/profile', component: { template: '<div />' } },
    { path: '/admin/product', component: { template: '<div />' } },
    { path: '/admin/product/:id', component: { template: '<div />' } },
];

const createWrapper = async (path = '/') => {
    const router = createRouter({
        history: createMemoryHistory(),
        routes,
    });

    await router.push(path);
    await router.isReady();

    const wrapper = mount(BottomNav, {
        global: {
            plugins: [router],
        },
    });

    await flushPromises();

    return { wrapper, router };
};

const getLink = (wrapper, path) => {
    return wrapper.find(`a[href="${path}"]`);
};

const getAdminLabel = (wrapper) => {
    return wrapper.find('label[for="navigation-items-check-Admin"]');
};

const getAdminCheckbox = (wrapper) => {
    return wrapper.find('#navigation-items-check-Admin');
};

// --------------------------------------------------
// Test Suite
// --------------------------------------------------

describe('BottomNav.vue', () => {
    let wrapper;
    let router;

    afterEach(() => {
        wrapper?.unmount();
        wrapper = null;
    });

    // --------------------------------------------------
    // Rendering
    // --------------------------------------------------

    describe('Rendering', () => {
        it('renders navigation element', async () => {
            ({ wrapper } = await createWrapper());

            expect(wrapper.find('nav').exists()).toBe(true);
        });

        it('renders Components navigation link', async () => {
            ({ wrapper } = await createWrapper());

            expect(getLink(wrapper, '/').exists()).toBe(true);
            expect(wrapper.text()).toContain('Components');
        });

        it('renders Login navigation link', async () => {
            ({ wrapper } = await createWrapper());

            expect(getLink(wrapper, '/auth/login').exists()).toBe(true);

            expect(wrapper.text()).toContain('Login');
        });

        it('renders Admin dropdown', async () => {
            ({ wrapper } = await createWrapper());

            expect(getAdminLabel(wrapper).exists()).toBe(true);
            expect(wrapper.text()).toContain('Admin');
        });

        it('renders all Admin child links', async () => {
            ({ wrapper } = await createWrapper());

            expect(getLink(wrapper, '/admin/dashboard').exists()).toBe(true);

            expect(getLink(wrapper, '/admin/profile').exists()).toBe(true);

            expect(getLink(wrapper, '/admin/product').exists()).toBe(true);
        });
    });

    // --------------------------------------------------
    // Active Navigation
    // --------------------------------------------------

    describe('Active Navigation', () => {
        it('activates Components on root route', async () => {
            ({ wrapper } = await createWrapper('/'));

            const link = getLink(wrapper, '/');

            expect(link.classes()).toContain('bg-primary');
            expect(link.classes()).toContain('text-white');
        });

        it('does not activate Components on other routes', async () => {
            ({ wrapper } = await createWrapper('/auth/login'));

            const link = getLink(wrapper, '/');

            expect(link.classes()).not.toContain('bg-primary');
        });

        it('activates Login on login route', async () => {
            ({ wrapper } = await createWrapper('/auth/login'));

            const link = getLink(wrapper, '/auth/login');

            expect(link.classes()).toContain('bg-primary');
        });

        it('activates Dashboard on dashboard route', async () => {
            ({ wrapper } = await createWrapper('/admin/dashboard'));

            const link = getLink(wrapper, '/admin/dashboard');

            expect(link.classes()).toContain('bg-primary');
        });

        it('activates Profile on profile route', async () => {
            ({ wrapper } = await createWrapper('/admin/profile'));

            const link = getLink(wrapper, '/admin/profile');

            expect(link.classes()).toContain('bg-primary');
        });

        it('activates Product on product route', async () => {
            ({ wrapper } = await createWrapper('/admin/product'));

            const link = getLink(wrapper, '/admin/product');

            expect(link.classes()).toContain('bg-primary');
        });

        it('activates Admin dropdown when child route is active', async () => {
            ({ wrapper } = await createWrapper('/admin/product'));

            expect(getAdminLabel(wrapper).classes()).toContain('bg-primary');
        });

        it('activates Admin dropdown on nested product route', async () => {
            ({ wrapper } = await createWrapper('/admin/product/123'));

            expect(getAdminLabel(wrapper).classes()).toContain('bg-primary');
        });

        it('does not activate Admin dropdown on login route', async () => {
            ({ wrapper } = await createWrapper('/auth/login'));

            expect(getAdminLabel(wrapper).classes()).not.toContain('bg-primary');
        });
    });

    // --------------------------------------------------
    // Dropdown
    // --------------------------------------------------

    describe('Admin Dropdown', () => {
        it('renders dropdown checkbox', async () => {
            ({ wrapper } = await createWrapper());

            expect(getAdminCheckbox(wrapper).exists()).toBe(true);
        });

        it('dropdown is initially closed', async () => {
            ({ wrapper } = await createWrapper());

            expect(getAdminCheckbox(wrapper).element.checked).toBe(false);
        });

        it('opens dropdown when Admin label is clicked', async () => {
            ({ wrapper } = await createWrapper());

            await getAdminLabel(wrapper).trigger('click');

            expect(getAdminCheckbox(wrapper).element.checked).toBe(true);
        });

        it('closes dropdown when close label is clicked', async () => {
            ({ wrapper } = await createWrapper());

            await getAdminLabel(wrapper).trigger('click');

            expect(getAdminCheckbox(wrapper).element.checked).toBe(true);

            await wrapper.find('label[for="navigation-items-check-Admin"].bg-danger').trigger('click');

            expect(getAdminCheckbox(wrapper).element.checked).toBe(false);
        });

        it('renders dropdown child links', async () => {
            ({ wrapper } = await createWrapper());

            await getAdminLabel(wrapper).trigger('click');

            expect(wrapper.text()).toContain('Dashboard');
            expect(wrapper.text()).toContain('Profile');
            expect(wrapper.text()).toContain('Product');
        });
    });

    // --------------------------------------------------
    // Navigation
    // --------------------------------------------------

    describe('Navigation', () => {
        it('navigates to Login when Login link is clicked', async () => {
            ({ wrapper, router } = await createWrapper('/'));

            await getLink(wrapper, '/auth/login').trigger('click');
            await flushPromises();

            expect(router.currentRoute.value.fullPath).toBe('/auth/login');
        });

        it('navigates to Dashboard from dropdown', async () => {
            ({ wrapper, router } = await createWrapper('/'));

            await getAdminLabel(wrapper).trigger('click');

            await getLink(wrapper, '/admin/dashboard').trigger('click');

            await flushPromises();

            expect(router.currentRoute.value.fullPath).toBe('/admin/dashboard');
        });

        it('navigates to Profile from dropdown', async () => {
            ({ wrapper, router } = await createWrapper('/'));

            await getAdminLabel(wrapper).trigger('click');

            await getLink(wrapper, '/admin/profile').trigger('click');

            await flushPromises();

            expect(router.currentRoute.value.fullPath).toBe('/admin/profile');
        });

        it('navigates to Product from dropdown', async () => {
            ({ wrapper, router } = await createWrapper('/'));

            await getAdminLabel(wrapper).trigger('click');

            await getLink(wrapper, '/admin/product').trigger('click');

            await flushPromises();

            expect(router.currentRoute.value.fullPath).toBe('/admin/product');
        });
    });
});
