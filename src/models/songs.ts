import songData from '#/data/song.json'

export type ArtWorkUrl = {
  youtube?: string
  niconico?: string
  piapro?: string
}

export type Song = {
  slug: string
  title: string
  releasedAt: string // YYYY-MM-DD
  singer: string
  role?: string
  links?: ArtWorkUrl
  description?: string
}
// JSON の並び順に頼らず、公開日の新しい順に並べる
export const songs: Song[] = [...songData].sort((a, b) =>
  b.releasedAt.localeCompare(a.releasedAt),
)

// トップページに出す最新の曲
export const latestSongs: Song[] = songs.slice(0, 3)
