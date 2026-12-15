import { useState } from 'react'
import { formatDate } from '#/lib/format'
import type { News, NewsCategory } from '#/models/news'

type NewsListProps = {
  news: News[] // 新しい順に並んだニュース
  categories: readonly NewsCategory[] // フィルタのボタンに出すカテゴリ
  now: number // NEW の判定に使う時刻（ビルド時）。ブラウザの時刻を使うと SSR の HTML と食い違う
}

const NEW_DAYS = 7

const CATEGORY_LABELS: Record<NewsCategory, string> = {
  music: '楽曲投稿',  
  note: 'note投稿',
  nodee: '楽曲配信',
  notice: 'お知らせ'
}

export default function NewsList({ news, categories, now }: NewsListProps) {
  // ON になっているカテゴリ。最初は何も選ばれていない（＝全件表示）
  const [selected, setSelected] = useState<ReadonlySet<NewsCategory>>(
    () => new Set(),
  )

  const toggle = (category: NewsCategory) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(category)) next.delete(category)
      else next.add(category)
      return next
    })
  }

  const isNew = (iso: string) =>
    (now - new Date(iso).getTime()) / 86_400_000 <= NEW_DAYS

  // 何も選ばれていなければ全件、選ばれていればそのカテゴリだけ表示する
  const isShown = (category: NewsCategory) =>
    selected.size === 0 || selected.has(category)

  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-y-3">
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            aria-pressed={selected.has(category)}
            onClick={() => toggle(category)}
            className="mx-2 rounded-3xl border-2 px-6 py-1 tracking-[0.06em] hover:bg-white hover:text-black aria-pressed:bg-white aria-pressed:text-black"
          >
            {CATEGORY_LABELS[category]}
          </button>
        ))}
      </div>
      <hr className="rule-line mt-8" />

      <ul className="m-0 mx-auto mt-4 max-w-[880px] list-none p-0">
        {news.map((item) => (
          // 絞り込みでは要素を消さずに hidden にする。
          // 消して作り直すと、Reveal の script が監視していない新しい要素になり、表示されないまま残る
          <li key={item.slug} hidden={!isShown(item.category)}>
            {/* Reveal.astro は island の中で使えないので、同じ reveal クラスを付ける（script は Reveal.astro のものが動く） */}
            <div className="reveal border-b border-(--rule)">
              <a
                href={item.url}
                className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-6 px-2 py-6.5 text-(--ink) no-underline transition-colors hover:bg-(--paper-sub) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--ink) motion-reduce:transition-none"
              >
                <span className="min-w-0">
                  {/* 1段目: NEW、日付、カテゴリ */}
                  <span className="flex items-baseline gap-3 text-[13px] tracking-[0.06em] text-(--ink-soft) tabular-nums">
                    {isNew(item.releasedAt) && (
                      <span className="text-[11px] font-semibold tracking-[0.16em] text-(--accent)">
                        NEW
                      </span>
                    )}
                    <time dateTime={item.releasedAt}>
                      {formatDate(item.releasedAt)}
                    </time>
                    <span className="text-[11px] tracking-[0.16em] uppercase">
                      {item.category}
                    </span>
                  </span>
                  {/* 2段目: タイトル */}
                  <span className="mt-1.5 block text-[17px] leading-relaxed font-medium text-pretty decoration-1 underline-offset-[6px] group-hover:underline sm:text-xl">
                    {item.title}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="text-base text-(--ink-soft) transition-transform group-hover:translate-x-1 group-hover:text-(--ink) motion-reduce:transition-none"
                >
                  {`${item.media} →`}
                </span>
              </a>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
