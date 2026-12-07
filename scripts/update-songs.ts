// YouTube / ニコニコ / piapro の最新の投稿を読み、song.json を更新する。
// - YouTube（RSS）: song.json にない本編の動画を新しい曲として追加し、news.json にも曲のニュースを追加する
// - ニコニコ（ユーザーページの HTML に埋め込まれた動画一覧）: 曲名が一致する既存の曲に links.niconico を足す
// - piapro（作品一覧ページ）: 曲名が一致する既存の曲に links.piapro を足す
// GitHub Actions（.github/workflows/update-data.yml）から毎日実行する。
// ローカルでも `node scripts/update-songs.ts` で同じように動く。
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import type { News } from '#/models/news'
import type { ArtWorkUrl, Song } from '#/models/songs'
import { createSlugger } from './lib/slug.ts'

const YOUTUBE_RSS_URL =
  'https://www.youtube.com/feeds/videos.xml?channel_id=UC_eXL9jXfUSX8LILFrCj0WA'
const NICONICO_URL = 'https://www.nicovideo.jp/user/130763443/video'
const PIAPRO_URL = 'https://piapro.jp/Quearts/content_list/all/1'
const SONGS_PATH = new URL('../src/data/song.json', import.meta.url)
const NEWS_PATH = new URL('../src/data/news.json', import.meta.url)

type Platform = 'niconico' | 'piapro'
type Post = { title: string; url: string } // ニコニコ・piapro の1件

// ---------- 共通 ----------

const fetchText = async (url: string): Promise<string> => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`取得できませんでした: HTTP ${res.status} ${url}`)
  return res.text()
}

const decodeEntities = (s: string): string =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&') // &amp; は最後に戻す（&amp;quot; を " にしないため）

// 曲名を比べるための形にそろえる（【…】、off vocal、空白の違いを無視する）
const normalizeTitle = (title: string): string =>
  title
    .normalize('NFKC')
    .replace(/【[^】]*】/g, '')
    .replace(/off\s*vocal/i, '')
    .replace(/\s+/g, ' ')
    .trim()

// 「曲名 / 歌手」を分ける。「 / 」がなければ曲の動画ではないとみなす
const splitTitle = (raw: string): { title: string; singer: string } | null => {
  const text = raw.replace(/【[^】]*】/g, '').trim()
  const at = text.lastIndexOf(' / ')
  if (at === -1) return null
  return { title: text.slice(0, at).trim(), singer: text.slice(at + 3).trim() }
}

// 日本時間の日付（YYYY-MM-DD）に直す
const toJstDate = (value: string): string => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime()))
    throw new Error(`日付として読めません: ${value}`)
  return date.toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' })
}

// ---------- YouTube ----------

type Video = {
  title: string
  singer: string
  url: string
  publishedAt: string
  role?: string
}

const getTag = (xml: string, tag: string): string => {
  const match = xml.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))
  if (!match) throw new Error(`YouTube RSS の entry に <${tag}> がありません`)
  return decodeEntities(match[1].trim())
}

// 概要欄の「作編曲・映像 / Quearts」の行から担当を取り出す
const findRole = (description: string): string | undefined =>
  description.match(/^(.+?)\s*\/\s*Quearts\b/m)?.[1].trim()

const fetchYoutubeVideos = async (): Promise<Video[]> => {
  const entries = (await fetchText(YOUTUBE_RSS_URL)).split('<entry>').slice(1)
  if (entries.length === 0) throw new Error('YouTube RSS に entry が1件もありません')
  const videos: Video[] = []
  for (const entry of entries) {
    const rawTitle = getTag(entry, 'title')
    if (rawTitle.includes('#shorts')) continue
    const parsed = splitTitle(rawTitle)
    if (!parsed) {
      console.log(`YouTube: 「曲名 / 歌手」の形ではないので飛ばします: ${rawTitle}`)
      continue
    }
    videos.push({
      ...parsed,
      url: `https://www.youtube.com/watch?v=${getTag(entry, 'yt:videoId')}`,
      publishedAt: getTag(entry, 'published'),
      role: findRole(getTag(entry, 'media:description')),
    })
  }
  return videos
}

// ---------- ニコニコ ----------

// ユーザーページの <div id="js-initial-userpage-data" data-initial-data="{…}"> に
// 動画一覧（投稿の新しい順）の JSON が埋め込まれている
type NicoInitialData = {
  nvapi: {
    path: string
    body: { data: { items: { essential: { id: string; title: string } }[] } }
  }[]
}

const fetchNiconicoPosts = async (): Promise<Post[]> => {
  const html = await fetchText(NICONICO_URL)
  const attr = html.match(
    /id="js-initial-userpage-data"[^>]*data-initial-data="([^"]*)"/,
  )?.[1]
  if (!attr) throw new Error('ニコニコのページに動画一覧のデータがありません')
  const data: NicoInitialData = JSON.parse(decodeEntities(attr))
  const videos = data.nvapi.find((api) => api.path.endsWith('/videos'))
  if (!videos) throw new Error('ニコニコのデータに動画一覧がありません')
  return videos.body.data.items.flatMap(({ essential }) => {
    const parsed = splitTitle(essential.title)
    if (!parsed) return []
    return [
      {
        title: parsed.title,
        url: `https://www.nicovideo.jp/watch/${essential.id}`,
      },
    ]
  })
}

// ---------- piapro ----------

const fetchPiaproPosts = async (): Promise<Post[]> => {
  const html = await fetchText(PIAPRO_URL)
  const items = [
    ...html.matchAll(
      /<a href="(\/t\/[^"]+)">[\s\S]*?<p class="tmblist_list_title">([^<]*)<\/p>/g,
    ),
  ]
  if (items.length === 0) throw new Error('piapro の一覧に作品が1件もありません')
  return items.map(([, path, title]) => ({
    title: decodeEntities(title),
    url: `https://piapro.jp${path}`,
  }))
}

// ---------- 更新 ----------

const [videos, niconico, piapro] = await Promise.all([
  fetchYoutubeVideos(),
  fetchNiconicoPosts(),
  fetchPiaproPosts(),
])

const songs: Song[] = JSON.parse(readFileSync(SONGS_PATH, 'utf8'))
const news: News[] = JSON.parse(readFileSync(NEWS_PATH, 'utf8'))

// 1. YouTube: URL がまだ song.json にない動画を新しい曲にする
const knownYoutube = new Set(songs.map((s) => s.links?.youtube))
const newVideos = videos
  .filter((v) => !knownYoutube.has(v.url))
  .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))

const toSlug = await createSlugger(songs.map((s) => s.slug))
const addedSongs: Song[] = newVideos.map((v) => ({
  slug: toSlug(v.title),
  title: v.title,
  releasedAt: toJstDate(v.publishedAt),
  singer: v.singer,
  ...(v.role ? { role: v.role } : {}),
  links: { youtube: v.url },
}))
const addedNews: News[] = addedSongs.map((s) => ({
  slug: s.slug,
  category: 'music',
  title: `「${s.title}」を公開しました`,
  releasedAt: s.releasedAt,
  media: 'Youtube',
  url: s.links?.youtube ?? '',
}))
const allSongs = [...addedSongs, ...songs]

// 2. ニコニコ・piapro: 曲名が一致して、まだリンクがない曲に足す
const linkLogs: string[] = []
const addLinks = (platform: Platform, posts: Post[]) => {
  const known = new Set(allSongs.map((s) => s.links?.[platform]))
  for (const post of posts) {
    if (known.has(post.url)) continue
    const song = allSongs.find(
      (s) => normalizeTitle(s.title) === normalizeTitle(post.title),
    )
    if (!song) {
      console.log(`${platform}: 曲名が一致する曲がないので飛ばします: ${post.title}`)
      continue
    }
    if (song.links?.[platform]) continue // 別の URL がすでに入っていれば上書きしない
    // キーの順番を youtube / niconico / piapro にそろえる（undefined のキーは JSON に書かれない）
    const links: ArtWorkUrl = { ...song.links, [platform]: post.url }
    song.links = {
      youtube: links.youtube,
      niconico: links.niconico,
      piapro: links.piapro,
    }
    linkLogs.push(`${platform}: ${song.slug} ${post.url}`)
  }
}
addLinks('niconico', niconico)
addLinks('piapro', piapro)

const changed = addedSongs.length + linkLogs.length
if (changed === 0) {
  console.log('新しい曲・リンクはありません')
} else {
  writeFileSync(SONGS_PATH, `${JSON.stringify(allSongs, null, 2)}\n`)
  if (addedNews.length > 0)
    writeFileSync(NEWS_PATH, `${JSON.stringify([...addedNews, ...news], null, 2)}\n`)
  for (const s of addedSongs)
    console.log(`曲を追加: ${s.releasedAt} ${s.slug} ${s.title} / ${s.singer}`)
  for (const log of linkLogs) console.log(`リンクを追加: ${log}`)
}

// GitHub Actions では、件数をワークフローに渡す（コミットするかの判断とメッセージに使う）
if (process.env.GITHUB_OUTPUT)
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    `songs=${addedSongs.length}\nlinks=${linkLogs.length}\n`,
  )
