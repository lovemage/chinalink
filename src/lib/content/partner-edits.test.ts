import test from 'node:test'
import assert from 'node:assert/strict'
import { applyPartnerEdits, displayPartnerUrl, normalizePartnerUrl, validatePartnerEdit } from './partner-edits'
import { defaultPartnerCases } from './supply-chain'

const edit = { name: '新名稱', englishName: '', industry: '茶', url: 'tea.example.com', summary: '新介紹', highlights: [' 一 ', '', '二', '二'] }

test('partner url accepts bare domains and rejects anything that is not a web link', () => {
  assert.equal(normalizePartnerUrl(' tea.originselect.net '), 'https://tea.originselect.net/')
  assert.equal(normalizePartnerUrl('https://originselect.net/blogs/a?b=1'), 'https://originselect.net/blogs/a?b=1')
  for (const bad of ['', 'javascript:alert(1)', 'data:text/html,x', 'localhost', 'a b.com', 'https://u:p@a.com', '//']) {
    assert.equal(normalizePartnerUrl(bad), null, bad)
  }
  assert.equal(displayPartnerUrl('https://tea.originselect.net/'), 'tea.originselect.net')
})

test('partner edit is trimmed, and required fields are enforced', () => {
  const ok = validatePartnerEdit(edit)
  assert.ok('value' in ok)
  assert.deepEqual(ok.value.highlights, ['一', '二'])
  assert.equal(ok.value.url, 'https://tea.example.com/')
  for (const bad of [null, { ...edit, name: ' ' }, { ...edit, summary: '' }, { ...edit, url: 'x' }, { ...edit, name: '長'.repeat(41) }]) {
    assert.ok('error' in validatePartnerEdit(bad))
  }
})

test('saved edits replace one brand, keep its articles, and broken data falls back', () => {
  assert.deepEqual(applyPartnerEdits(defaultPartnerCases, null), defaultPartnerCases)
  assert.deepEqual(applyPartnerEdits(defaultPartnerCases, { tea: { name: 'x' }, other: edit }), defaultPartnerCases)
  const result = applyPartnerEdits(defaultPartnerCases, { tea: edit })
  assert.equal(result[1].name, '新名稱')
  assert.deepEqual(result[1].articleSlugs, defaultPartnerCases[1].articleSlugs)
  assert.equal(result[0], defaultPartnerCases[0])
})

test('the original content passes the same checks the admin form uses', () => {
  for (const item of defaultPartnerCases) {
    const result = validatePartnerEdit(item)
    assert.ok('value' in result, item.name)
    assert.equal(result.value.url, item.url)
  }
})
