import type { ArtWorkUrl } from "./songs"
import newsData from "#/data/news.json"

// ニュースの追加は src/data/news.json に書いてください

export type News = {
  slug: string // 曲の slug と同じにする
  category: 'music' | 'info'
  title: string
  releasedAt: string // YYYY-MM-DD
  links?: ArtWorkUrl
}

// JSON から読むと category はただの string になるので、決まった値か確かめる
const toCategory = (value: string): News['category'] => {
  if (value === 'music' || value === 'info') return value
  throw new Error(`news.json: unknown category "${value}"`)
}

const news: News[] = newsData.map((item) => ({
  ...item,
  category: toCategory(item.category),
}))

// 新しい順に並べる
export const sortedNews = [...news].sort((a, b) =>
  b.releasedAt.localeCompare(a.releasedAt),
)
