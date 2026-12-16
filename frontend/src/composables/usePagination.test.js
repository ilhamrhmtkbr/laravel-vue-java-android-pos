
import { describe, it, expect, beforeEach } from 'vitest'
import { usePagination } from './usePagination'

describe('usePagination', () => {
    let pagination

    beforeEach(() => {
        pagination = usePagination()
    })

    describe('Initial State', () => {
        it('should have default state', () => {
            expect(pagination.currentPage.value).toBe(1)
            expect(pagination.perPage.value).toBe(10)
            expect(pagination.total.value).toBe(0)
            expect(pagination.totalPages.value).toBe(1)
        })

        it('should accept custom default perPage', () => {
            pagination = usePagination(25)

            expect(pagination.perPage.value).toBe(25)
        })

        it('should create independent instances', () => {
            const first = usePagination()
            const second = usePagination()

            first.currentPage.value = 5

            expect(second.currentPage.value).toBe(1)
        })
    })

    describe('setTotal', () => {
        it('should update total items', () => {
            pagination.setTotal(100)

            expect(pagination.total.value).toBe(100)
        })

        it('should recalculate totalPages', () => {
            pagination.setTotal(100)

            expect(pagination.totalPages.value).toBe(10)
        })

        it('should have at least one page when total is zero', () => {
            pagination.setTotal(0)

            expect(pagination.totalPages.value).toBe(1)
        })
    })

    describe('nextPage', () => {
        it('should increment current page', () => {
            pagination.setTotal(100)

            pagination.nextPage()

            expect(pagination.currentPage.value).toBe(2)
        })

        it('should not exceed totalPages', () => {
            pagination.setTotal(20)

            pagination.nextPage()
            pagination.nextPage()

            expect(pagination.currentPage.value).toBe(2)
        })
    })

    describe('prevPage', () => {
        it('should decrement current page', () => {
            pagination.currentPage.value = 3

            pagination.prevPage()

            expect(pagination.currentPage.value).toBe(2)
        })

        it('should not go below first page', () => {
            pagination.prevPage()

            expect(pagination.currentPage.value).toBe(1)
        })
    })

    describe('goToPage', () => {
        it('should navigate to specified page', () => {
            pagination.setTotal(100)

            pagination.goToPage(5)

            expect(pagination.currentPage.value).toBe(5)
        })
    })

    describe('reset', () => {
        it('should reset current page to first page', () => {
            pagination.currentPage.value = 5

            pagination.reset()

            expect(pagination.currentPage.value).toBe(1)
        })

        it('should not modify total or perPage', () => {
            pagination.setTotal(100)
            pagination.perPage.value = 20
            pagination.currentPage.value = 5

            pagination.reset()

            expect(pagination.currentPage.value).toBe(1)
            expect(pagination.total.value).toBe(100)
            expect(pagination.perPage.value).toBe(20)
        })
    })
})
