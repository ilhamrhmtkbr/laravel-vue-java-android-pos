import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import { defineComponent } from "vue";

import MainLayout from "./AppLayout.vue";

// Mock Sidebar
const SidebarStub = defineComponent({
    name: "Sidebar",
    props: ["navItems", "isSidebarCollapsed", "showSidebar"],
    emits: ["toggle"],
    template: `
    <button data-test="sidebar-toggle" @click="$emit('toggle')">
      Toggle Sidebar
    </button>
  `,
});

// Mock ContentHeader
const HeaderStub = defineComponent({
    name: "ContentHeader",
    emits: ["toggle-show"],
    template: `
    <button data-test="sidebar-hide" @click="$emit('toggle-show')">
      Hide Sidebar
    </button>
  `,
});

const createWrapper = () => mount(MainLayout, {
    props: {
        navItems: [],
    },
    global: {
        stubs: {
            BottomNav: true,
            ContentSection: true,
            ContentFooter: true,
            RouterView: true,
            Sidebar: SidebarStub,
            ContentHeader: HeaderStub,
        },
    },
});

describe("MainLayout", () => {
    it("sidebar harus tampil dalam kondisi expanded", () => {
        const wrapper = createWrapper();

        const sidebar = wrapper.findComponent(SidebarStub);

        expect(sidebar.props("showSidebar")).toBe(true);
        expect(sidebar.props("isSidebarCollapsed")).toBe(false);

        expect(wrapper.find("main").classes()).toContain(
            "pl-[calc(var(--width-sidebar-expanded)+var(--m)*2)]"
        );

        wrapper.unmount();
    });

    it("sidebar berubah menjadi collapsed ketika toggle diklik", async () => {
        const wrapper = createWrapper();

        await wrapper.get('[data-test="sidebar-toggle"]').trigger("click");

        const sidebar = wrapper.findComponent(SidebarStub);

        expect(sidebar.props("isSidebarCollapsed")).toBe(true);

        expect(wrapper.find("main").classes()).toContain(
            "p-[var(--m)_var(--m)_var(--m)_calc(var(--width-sidebar-collapse)+var(--m)*2)]"
        );

        wrapper.unmount();
    });

    it("sidebar disembunyikan ketika tombol hide diklik", async () => {
        const wrapper = createWrapper();

        await wrapper.get('[data-test="sidebar-hide"]').trigger("click");

        const sidebar = wrapper.findComponent(SidebarStub);

        expect(sidebar.props("showSidebar")).toBe(false);

        expect(wrapper.find("main").classes()).toContain(
            "pl-[var(--m)]"
        );

        wrapper.unmount();
    });
});
