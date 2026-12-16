import { describe, expect, it } from "vitest";
import { capitalizeFirstOnly, removeUnderscoreAndCapitalize } from "./formatText";

describe('removeUnderscoreAndCapitalize', () => {
    it('mengubah snake_case menjadi Title Case', () => {
        expect(removeUnderscoreAndCapitalize('snake_case'))
            .toBe('Snake Case')
    })

    it('mengubah kebab-case menjadi Title Case', () => {
        expect(removeUnderscoreAndCapitalize('kebab-case'))
            .toBe('Kebab Case')
    })

    it('mengubah uppercase menjadi Title Case', () => {
        expect(removeUnderscoreAndCapitalize('TOTAL_PENJUALAN'))
            .toBe('Total Penjualan')
    })

    it('mengembalikan string kosong ketika input kosong', () => {
        expect(removeUnderscoreAndCapitalize('')).toBe('')
    })

    it('mengembalikan string kosong ketika input null', () => {
        expect(removeUnderscoreAndCapitalize(null)).toBe('')
    })

    it('mengembalikan string kosong ketika input undefined', () => {
        expect(removeUnderscoreAndCapitalize(undefined)).toBe('')
    })

    it('mengembalikan string kosong ketika input number', () => {
        expect(removeUnderscoreAndCapitalize(123)).toBe('')
    })

    it('mengembalikan string kosong ketika input boolean', () => {
        expect(removeUnderscoreAndCapitalize(false)).toBe('')
    })

    it('mempertahankan spasi berulang', () => {
        expect(removeUnderscoreAndCapitalize('total__penjualan'))
            .toBe('Total  Penjualan')
    })

    it('mempertahankan spasi awal dan akhir', () => {
        expect(removeUnderscoreAndCapitalize(' total_penjualan '))
            .toBe(' Total Penjualan ')
    })

    it('mempertahankan angka dalam teks', () => {
        expect(removeUnderscoreAndCapitalize('123_ABC'))
            .toBe('123 Abc')
    })

    it('menghasilkan spasi ketika input hanya underscore', () => {
        expect(removeUnderscoreAndCapitalize('___')).toBe('   ')
    })
})

describe('capitalizeFirstOnly', () => {
    it('mengubah snake_case menjadi kalimat dengan huruf pertama kapital', () => {
        expect(capitalizeFirstOnly('status_pembayaran'))
            .toBe('Status pembayaran')
    })

    it('mengubah kebab-case menjadi kalimat dengan huruf pertama kapital', () => {
        expect(capitalizeFirstOnly('status-pembayaran'))
            .toBe('Status pembayaran')
    })

    it('mengubah teks biasa menjadi huruf pertama kapital', () => {
        expect(capitalizeFirstOnly('hello world'))
            .toBe('Hello world')
    })

    it('mengubah uppercase menjadi lowercase kecuali huruf pertama', () => {
        expect(capitalizeFirstOnly('TOTAL PENJUALAN'))
            .toBe('Total penjualan')
    })

    it('mengembalikan string kosong ketika input kosong', () => {
        expect(capitalizeFirstOnly('')).toBe('')
    })

    it('mengembalikan string kosong ketika input null', () => {
        expect(capitalizeFirstOnly(null)).toBe('')
    })

    it('mengembalikan string kosong ketika input undefined', () => {
        expect(capitalizeFirstOnly(undefined)).toBe('')
    })

    it('menghasilkan string kosong ketika input number', () => {
        expect(capitalizeFirstOnly(123)).toBe('')
    })

    it('menghasilkan string kosong ketika input boolean false', () => {
        expect(capitalizeFirstOnly(false)).toBe('')
    })

    it('mempertahankan spasi awal dan mengkapitalisasi karakter pertama', () => {
        expect(capitalizeFirstOnly(' hello world'))
            .toBe(' hello world')
    })

    it('mengubah separator berurutan menjadi spasi berurutan', () => {
        expect(capitalizeFirstOnly('hello__world'))
            .toBe('Hello  world')
    })

    it('mengembalikan string kosong ketika input hanya separator', () => {
        expect(capitalizeFirstOnly('___')).toBe('   ')
    })
})