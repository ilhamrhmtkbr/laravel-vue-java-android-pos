import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import Sidebar from './Sidebar.vue';

const routes = [
    { path: '/', component: { template: '<div />' } },
    { path: '/auth/login', component: { template: '<div />' } },
    { path: '/admin/dashboard', component: { template: '<div />' } },
    { path: '/admin/profile', component: { template: '<div />' } },
    { path: '/admin/product', component: { template: '<div />' } },
    { path: '/admin/product/:id', component: { template: '<div />' } },
];

const navItems = [
    { type: 'link', to: '/', svg: 'home', text: 'Home' },
    { type: 'link', to: '/auth/login', svg: 'login', text: 'Login' },
    {
        type: 'sublinks',
        svg: 'admin',
        text: 'Admin',
        links: [
            { to: '/admin/dashboard', svg: 'dashboard', text: 'Dashboard' },
            { to: '/admin/profile', svg: 'profile', text: 'Profile' },
            { to: '/admin/product', svg: 'product', text: 'Product' },
        ],
    },
];

const createWrapper = async (path = '/', props = {}) => {
    const router = createRouter({
        history: createMemoryHistory(),
        routes,
    });

    await router.push(path);
    await router.isReady();

    const wrapper = mount(Sidebar, {
        props: {
            isSidebarCollapsed: true,
            showSidebar: true,
            navItems,
            ...props,
        },
        global: {
            plugins: [router],
        },
    });

    await flushPromises();

    return { wrapper, router };
};

describe('Sidebar.vue', () => {
    let wrapper;

    afterEach(() => {
        wrapper?.unmount();
        wrapper = null;
    });

    // ==========================================
    // RENDERING
    // ==========================================

    describe('Rendering', () => {
        it('renders sidebar element', async () => {
            ({ wrapper } = await createWrapper());

            expect(wrapper.find('aside').exists()).toBe(true);
        });

        it('renders logo and application name', async () => {
            ({ wrapper } = await createWrapper());

            expect(wrapper.find('img[alt="logo"]').exists()).toBe(true);
            expect(wrapper.text()).toContain('Iamra');
        });

        it('renders navigation links', async () => {
            ({ wrapper } = await createWrapper());

            const links = wrapper.findAll('a');

            expect(links).toHaveLength(5);
            expect(wrapper.text()).toContain('Home');
            expect(wrapper.text()).toContain('Login');
        });

        it('renders sublinks inside details element', async () => {
            ({ wrapper } = await createWrapper());

            const details = wrapper.find('details');

            expect(details.exists()).toBe(true);
            expect(details.find('summary').text()).toContain('Admin');

            expect(wrapper.text()).toContain('Dashboard');
            expect(wrapper.text()).toContain('Profile');
            expect(wrapper.text()).toContain('Product');
        });

        it('renders navigation SVG icons', async () => {
            ({ wrapper } = await createWrapper());

            expect(wrapper.find('use[href$="#home"]').exists()).toBe(true);
            expect(wrapper.find('use[href$="#login"]').exists()).toBe(true);
        });
    });

    // ==========================================
    // NAVIGATION
    // ==========================================

    describe('Navigation', () => {
        it('renders correct navigation destinations', async () => {
            ({ wrapper } = await createWrapper());

            const links = wrapper.findAll('a');

            expect(links[0].attributes('href')).toBe('/');
            expect(links[1].attributes('href')).toBe('/auth/login');
            expect(links[2].attributes('href')).toBe('/admin/dashboard');
            expect(links[3].attributes('href')).toBe('/admin/profile');
            expect(links[4].attributes('href')).toBe('/admin/product');
        });

        it('navigates to the selected route', async () => {
            const result = await createWrapper();
            wrapper = result.wrapper;

            const loginLink = wrapper.find('a[href="/auth/login"]');

            await loginLink.trigger('click');
            await flushPromises();

            expect(result.router.currentRoute.value.path).toBe('/auth/login');
        });

        it('opens sublinks when current route matches a child link', async () => {
            ({ wrapper } = await createWrapper('/admin/profile'));

            expect(wrapper.find('details').attributes('open')).toBeDefined();
        });

        it('keeps sublinks closed when current route does not match', async () => {
            ({ wrapper } = await createWrapper('/auth/login'));

            expect(wrapper.find('details').attributes('open')).toBeUndefined();
        });
    });

    // ==========================================
    // ACTIVE STATE
    // ==========================================

    describe('Active State', () => {
        it('applies active class to current navigation link', async () => {
            ({ wrapper } = await createWrapper('/auth/login'));

            const loginLink = wrapper.find('a[href="/auth/login"]');

            expect(loginLink.classes()).toContain('text-secondary');
            expect(loginLink.classes()).toContain('font-medium');
            expect(loginLink.classes()).toContain('bg-transbg');
        });

        it('does not apply active class to inactive navigation link', async () => {
            ({ wrapper } = await createWrapper('/auth/login'));

            const homeLink = wrapper.find('a[href="/"]');

            expect(homeLink.classes()).not.toContain('text-secondary');
        });

        it('applies active class to current sublink', async () => {
            ({ wrapper } = await createWrapper('/admin/profile'));

            const profileLink = wrapper.find('a[href="/admin/profile"]');

            expect(profileLink.classes()).toContain('text-secondary');
            expect(profileLink.classes()).toContain('font-medium');
        });
    });

    // ==========================================
    // PROPS & CONDITIONAL RENDERING
    // ==========================================

    describe('Props', () => {
        it('applies collapsed sidebar width', async () => {
            ({ wrapper } = await createWrapper('/', {
                isSidebarCollapsed: true,
            }));

            expect(wrapper.find('aside').classes()).toContain('w-[var(--width-sidebar-collapse)]');
        });

        it('applies expanded sidebar width', async () => {
            ({ wrapper } = await createWrapper('/', {
                isSidebarCollapsed: false,
            }));

            expect(wrapper.find('aside').classes()).toContain('w-[var(--width-sidebar-expanded)]');
        });

        it('hides navigation text when sidebar is collapsed', async () => {
            ({ wrapper } = await createWrapper('/', {
                isSidebarCollapsed: true,
            }));

            const homeText = wrapper.find('a[href="/"] span');

            expect(homeText.classes()).toContain('hidden');
        });

        it('shows navigation text when sidebar is expanded', async () => {
            ({ wrapper } = await createWrapper('/', {
                isSidebarCollapsed: false,
            }));

            const homeText = wrapper.find('a[href="/"] span');

            expect(homeText.classes()).not.toContain('hidden');
        });

        it('applies visible sidebar position', async () => {
            ({ wrapper } = await createWrapper('/', {
                showSidebar: true,
            }));

            expect(wrapper.find('aside').classes()).toContain('max-[800px]:left-[0]');
        });

        it('applies hidden sidebar position', async () => {
            ({ wrapper } = await createWrapper('/', {
                showSidebar: false,
            }));

            expect(wrapper.find('aside').classes()).toContain('max-[800px]:left-[-275px]');
        });

        it('renders empty navigation when navItems is empty', async () => {
            ({ wrapper } = await createWrapper('/', {
                navItems: [],
            }));

            expect(wrapper.findAll('a')).toHaveLength(0);
        });
    });

    // ==========================================
    // INTERACTION
    // ==========================================

    describe('Interaction', () => {
        it('emits toggle event when toggle button is clicked', async () => {
            ({ wrapper } = await createWrapper());

            const toggleButton = wrapper.find('aside > div:last-child');

            await toggleButton.trigger('click');

            expect(wrapper.emitted('toggle')).toHaveLength(1);
        });

        it('emits toggle event every time the button is clicked', async () => {
            ({ wrapper } = await createWrapper());

            const toggleButton = wrapper.find('aside > div:last-child');

            await toggleButton.trigger('click');
            await toggleButton.trigger('click');
            await toggleButton.trigger('click');

            expect(wrapper.emitted('toggle')).toHaveLength(3);
        });
    });
});
