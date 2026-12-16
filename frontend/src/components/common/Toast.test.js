import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import Toast from './Toast.vue'

describe('Toast.vue', () => {
    it('tidak menampilkan toast ketika show bernilai false', () => {
        const wrapper = mount(Toast, {
            props: {
                show: false
            }
        })

        expect(wrapper.find('div.fixed').exists()).toBe(false)
    })

    it('menampilkan toast ketika show bernilai true', () => {
        const wrapper = mount(Toast, {
            props: {
                show: true
            }
        })

        expect(wrapper.find('div.fixed').exists()).toBe(true)
    })

    it('menampilkan pesan sesuai props', () => {
        const wrapper = mount(Toast, {
            props: {
                show: true,
                message: 'Data Berhasil Disimpan!'
            }
        })

        expect(wrapper.text()).toContain('Data Berhasil Disimpan!')
    })

    it('menggunakan class berdasarkan type', () => {
        const wrapper = mount(Toast, {
            props: {
                show: true,
                type: 'success'
            }
        })

        expect(wrapper.find('.bg-success').exists()).toBe(true)
    })

    it('mengirim event close ketika tombol close diklik', async () => {
        const wrapper = mount(Toast, {
            props: {
                show: true
            }
        })

        await wrapper.find('.toast-button-close').trigger('click')

        expect(wrapper.emitted('close')).toHaveLength(1)
    })

    it('menampilkan default message', () => {
        const wrapper = mount(Toast, {
            props: {
                show: true
            }
        })

        expect(wrapper.find('.flex-1').text()).toContain('Default Message');
    })
})
