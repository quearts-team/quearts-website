import songData from '#/data/song.json'

export type ArtWorkUrl = {
  youtube?: string;
  niconico?: string;
  piapro?: string;
}


export type Song = {
  slug: string;
  title: string;
  releasedAt: string; // YYYY-MM-DD
  singer: string;
  role?: string;
  links?: ArtWorkUrl;
  description?: string;
}

// 曲の追加は src/data/song.json に書いてください（配列の末尾に1曲ずつ追加）
//  ーーー 記入例 ーーー
// {
//   "slug": "ripuru",              -> URLで使うもの(ex: https://quearts-music.com/songs/ripuru)
//   "title": "リプル",              -> サイトに載せる名前
//   "releasedAt": "2026-09-24",    -> リリース日 (YYYY-MM-DD)
//   "singer": "宮舞モカ",           -> 歌唱
//   "role": "音楽・一部映像",        -> 担当（なければ書かない）
//   "links": {
//     "youtube": "https://www.youtube.com/watch?v=8Btgmcf-ktY",
//     "piapro": "https://piapro.jp/t/gIzw"
//   }
// }
// ※ JSON にはコメントを書けないので、"->" 以降は書かないこと
// ーーー 記入例おわり ーーー
// JSON の並び順に頼らず、公開日の新しい順に並べる
export const songs: Song[] = [...songData].sort((a, b) =>
  b.releasedAt.localeCompare(a.releasedAt),
)

// トップページに出す最新の曲
export const latestSongs: Song[] = songs.slice(0, 3)
