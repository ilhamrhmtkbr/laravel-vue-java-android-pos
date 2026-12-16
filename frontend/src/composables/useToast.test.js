
import {
    describe,
    it,
    expect,
    beforeEach,
    afterEach,
    vi,
} from 'vitest'

import { useToast } from './useToast'

describe('useToast', () => {
    beforeEach(() => {
        vi.useFakeTimers()

        const { toast, hideToast } = useToast()

        // Reset state sebelum setiap test
        hideToast()

        toast.value = {
            show: false,
            message: '',
            type: 'primary',
        }
    })

    afterEach(() => {
        // Bersihkan timer dan kembalikan timer asli
        vi.clearAllTimers()
        vi.useRealTimers()
    })

    describe('Initial State', () => {
        it('should have default state', () => {
            const { toast } = useToast()

            expect(toast.value).toEqual({
                show: false,
                message: '',
                type: 'primary',
            })
        })
    })

    describe('showToast', () => {
        it('should display toast notification', () => {
            const { toast, showToast } = useToast()

            showToast('Berhasil disimpan!', 'success')

            expect(toast.value.show).toBe(true)
            expect(toast.value.message).toBe('Berhasil disimpan!')
            expect(toast.value.type).toBe('success')
        })

        it('should use primary as default type', () => {
            const { toast, showToast } = useToast()

            showToast('Notifikasi')

            expect(toast.value.type).toBe('primary')
        })

        it('should use custom duration', () => {
            const { toast, showToast } = useToast()

            showToast('Berhasil!', 'success', 5000)

            vi.advanceTimersByTime(4999)

            expect(toast.value.show).toBe(true)

            vi.advanceTimersByTime(1)

            expect(toast.value.show).toBe(false)
        })

        it('should automatically hide after default duration', () => {
            const { toast, showToast } = useToast()

            showToast('Berhasil!')

            vi.advanceTimersByTime(2999)

            expect(toast.value.show).toBe(true)

            vi.advanceTimersByTime(1)

            expect(toast.value.show).toBe(false)
        })

        it('should replace previous toast notification', () => {
            const { toast, showToast } = useToast()

            showToast('Notifikasi pertama', 'success')
            showToast('Notifikasi kedua', 'danger')

            expect(toast.value.message).toBe('Notifikasi kedua')
            expect(toast.value.type).toBe('danger')
        })

        it('should reset timer when showing another toast', () => {
            const { toast, showToast } = useToast()

            showToast('Pertama', 'success', 3000)

            vi.advanceTimersByTime(2000)

            showToast('Kedua', 'danger', 3000)

            vi.advanceTimersByTime(2000)

            expect(toast.value.show).toBe(true)

            vi.advanceTimersByTime(1000)

            expect(toast.value.show).toBe(false)
        })
    })

    describe('hideToast', () => {
        it('should hide toast notification', () => {
            const { toast, showToast, hideToast } = useToast()

            showToast('Berhasil!')

            hideToast()

            expect(toast.value.show).toBe(false)
        })
    })

    describe('Singleton', () => {
        it('should share state between multiple useToast calls', () => {
            const first = useToast()
            const second = useToast()

            first.showToast('Berhasil!', 'success')

            expect(second.toast.value.show).toBe(true)
            expect(second.toast.value.message).toBe('Berhasil!')
        })
    })
})
