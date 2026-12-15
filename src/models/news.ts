import newsData from '#/data/news.json'

// ニュースの追加は src/data/news.json に書いてください

export const CATEGORIES = ['music', 'note', 'nodee', 'notice'] as const
const MEDIAS = ['Youtube', 'niconico', 'note', 'nodee', 'notice'] as const

export type NewsCategory = (typeof CATEGORIES)[number]

export type News = {
  slug: string // 曲のニュースは曲の slug、note / nodee のニュースは記事の ID
  category: NewsCategory
  title: string
  releasedAt: string // YYYY-MM-DD
  media: (typeof MEDIAS)[number] // リンク先の表示名（一覧の右に出る）
  url: string // ニュースをクリックしたときのリンク先
}

// JSON から読むと category と media はただの string になるので、決まった値か確かめる
const oneOf = <T extends string>(
  allowed: readonly T[],
  value: string,
  field: string,
): T => {
  const found = allowed.find((a) => a === value)
  if (found === undefined)
    throw new Error(`news.json: unknown ${field} "${value}"`)
  return found
}

const news: News[] = newsData.map((item) => ({
  ...item,
  category: oneOf(CATEGORIES, item.category, 'category'),
  media: oneOf(MEDIAS, item.media, 'media'),
}))

// 新しい順に並べる
export const sortedNews = [...news].sort((a, b) =>
  b.releasedAt.localeCompare(a.releasedAt),
)

// トップページに出す最新のニュース
export const latestNews: News[] = sortedNews.slice(0, 5)
