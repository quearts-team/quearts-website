// note の RSS を読み、news.json にまだない「本日の初見」の記事を追加する。
// GitHub Actions（.github/workflows/update-note-news.yml）から毎日実行する。
// ローカルでも `node scripts/update-note-news.ts` で同じように動く。
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import type { News } from '#/models/news'

const RSS_URL = 'https://note.com/quearts_vocaloid/rss'
const NEWS_PATH = new URL('../src/data/news.json', import.meta.url)
const TARGET_PREFIX = '本日の初見'
const NEWS_TITLE = 'noteを投稿しました(本日の初見)'

type FeedItem = { title: string; link: string; pubDate: string }

// <tag>…</tag> の中身を取り出す（CDATA で囲まれていれば外す）
const getTag = (xml: string, tag: string): string => {
  const match = xml.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))
  if (!match) throw new Error(`RSS の item に <${tag}> がありません`)
  return match[1]
    .replace(/^\s*<!\[CDATA\[/, '')
    .replace(/\]\]>\s*$/, '')
    .trim()
}

const parseItems = (xml: string): FeedItem[] => {
  const items = xml.split('<item>').slice(1)
  if (items.length === 0) throw new Error('RSS に item が1件もありません')
  return items.map((item) => ({
    title: getTag(item, 'title'),
    link: getTag(item, 'link'),
    pubDate: getTag(item, 'pubDate'),
  }))
}

// 記事 URL の最後の部分（n291fb1e76b49）が slug
const toSlug = (link: string): string => {
  const match = link.match(/\/n\/(n[0-9a-z]+)$/)
  if (!match) throw new Error(`記事 URL の形が想定と違います: ${link}`)
  return match[1]
}

// Actions は UTC で動くので、日本時間の日付（YYYY-MM-DD）に直す
const toJstDate = (pubDate: string): string => {
  const date = new Date(pubDate)
  if (Number.isNaN(date.getTime()))
    throw new Error(`pubDate を日付として読めません: ${pubDate}`)
  return date.toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' })
}

const res = await fetch(RSS_URL)
if (!res.ok) throw new Error(`RSS を取得できませんでした: HTTP ${res.status}`)
const items = parseItems(await res.text())

const news: News[] = JSON.parse(readFileSync(NEWS_PATH, 'utf8'))
const knownSlugs = new Set(news.map((n) => n.slug))

const added: News[] = items
  .filter((item) => item.title.startsWith(TARGET_PREFIX))
  .map((item) => ({
    slug: toSlug(item.link),
    category: 'note' as const,
    title: NEWS_TITLE,
    releasedAt: toJstDate(item.pubDate),
    media: 'note' as const,
    url: item.link,
  }))
  .filter((n) => !knownSlugs.has(n.slug))
  .sort((a, b) => b.releasedAt.localeCompare(a.releasedAt))

if (added.length === 0) {
  console.log('新しい note はありません')
} else {
  writeFileSync(NEWS_PATH, `${JSON.stringify([...added, ...news], null, 2)}\n`)
  for (const n of added) console.log(`追加: ${n.releasedAt} ${n.url}`)
}

// GitHub Actions では、追加件数と記事の日付をワークフローに渡す
// （件数はコミットするかの判断、日付はコミットメッセージに使う）
const dates = [...new Set(added.map((n) => n.releasedAt))].join('、')
if (process.env.GITHUB_OUTPUT)
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    `added=${added.length}\ndates=${dates}\n`,
  )
