import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { DEFAULT_FILTER } from '../../utils/filter'
import ActiveFilterChips from './ActiveFilterChips.vue'

describe('ActiveFilterChips', () => {
  it('tidak render apa pun tanpa filter aktif', () => {
    const w = mount(ActiveFilterChips, { props: { filter: { ...DEFAULT_FILTER } } })
    expect(w.find('[data-testid=chips]').exists()).toBe(false)
  })

  it('menampilkan chip, hapus chip & reset mengemit', async () => {
    const w = mount(ActiveFilterChips, { props: { filter: { ...DEFAULT_FILTER, type: 'utang', query: 'budi' } } })
    expect(w.text()).toContain('Utang')
    expect(w.text()).toContain('"budi"')
    await w.findAll('button')[0]!.trigger('click')
    expect(w.emitted('remove')![0]).toEqual([{ query: '' }])
    await w.findAll('button').at(-1)!.trigger('click')
    expect(w.emitted('reset')).toHaveLength(1)
  })
})
