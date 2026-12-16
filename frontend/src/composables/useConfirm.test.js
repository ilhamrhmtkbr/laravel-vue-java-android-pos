import { describe, it, expect, beforeEach } from 'vitest'
import { useConfirm } from './useConfirm'

describe('useConfirm', () => {
    beforeEach(() => {
        const { confirm } = useConfirm()

        // Reset singleton state sebelum setiap test
        confirm.value = {
            show: false,
            title: '',
            message: '',
            resolve: null,
        }
    })

    describe('Initial State', () => {
        it('should have default state', () => {
            const { confirm } = useConfirm()

            expect(confirm.value).toEqual({
                show: false,
                title: '',
                message: '',
                resolve: null,
            })
        })
    })

    describe('showConfirm', () => {
        it('should display confirmation dialog', () => {
            const { confirm, showConfirm } = useConfirm()

            showConfirm('Hapus Data', 'Yakin ingin menghapus?')

            expect(confirm.value.show).toBe(true)
            expect(confirm.value.title).toBe('Hapus Data')
            expect(confirm.value.message).toBe('Yakin ingin menghapus?')
            expect(confirm.value.resolve).toEqual(expect.any(Function))
        })

        it('should return a Promise', () => {
            const { showConfirm } = useConfirm()

            const result = showConfirm('Hapus Data', 'Yakin?')

            expect(result).toBeInstanceOf(Promise)
        })
    })

    describe('onConfirm', () => {
        it('should resolve Promise with true', async () => {
            const { confirm, showConfirm, onConfirm } = useConfirm()

            const result = showConfirm('Hapus Data', 'Yakin?')

            onConfirm()

            await expect(result).resolves.toBe(true)
            expect(confirm.value.show).toBe(false)
        })
    })

    describe('onCancel', () => {
        it('should resolve Promise with false', async () => {
            const { confirm, showConfirm, onCancel } = useConfirm()

            const result = showConfirm('Hapus Data', 'Yakin?')

            onCancel()

            await expect(result).resolves.toBe(false)
            expect(confirm.value.show).toBe(false)
        })
    })

    describe('Singleton', () => {
        it('should share state between multiple useConfirm calls', () => {
            const first = useConfirm()
            const second = useConfirm()

            first.showConfirm('Hapus', 'Yakin?')

            expect(second.confirm.value.show).toBe(true)
            expect(second.confirm.value.title).toBe('Hapus')
        })
    })
})