## src/data配下のファイル構成

| ファイル      | 内容                                 |
| ------------- | ------------------------------------ |
| `news.json`   | note投稿・楽曲配信等のお知らせデータ |
| `price.json`  | 依頼値段に関する情報                 |
| `song.json`   | 楽曲情報                             |
| `status.json` | 現在の受付状況に関する情報           |

## Queartsさんへ（編集の仕方です）

1. [こちらのリンクをクリックする](https://github.com/quearts-team/quearts-website/tree/release/src/data)
2. 編集したいファイルを選択してクリックしてください
3. 下記の項目の記入例をもとに新規データを追加してください
4. 編集画面右上にある緑色のボタン`Commit changes`をクリック
5. コミットメッセージを記入する
6. コミットを確定させる
7. サイトのUI画面を確認する
8. [githubのmainブランチにいく](https://github.com/quearts-team/quearts-website)
9. 下記の画像のようになっているのなら`Compare & pull request`ボタンをクリック
   ![alt text](pull-request-image.png)
10. プルリクエストを承諾し、mainブランチとのマージを確定

### 各ファイルの記入例

#### news.json

```json
  {
    "slug": "yasousekai", //タイトルのローマ字
    "category": "music", // (楽曲公開、note投稿、楽曲配信) -> (music, note, nodee)
    "title": "「夜想世界」を公開しました", //ニュースタイトル
    "releasedAt": "2026-11-24", //YYYY-MM-DD形式で記入
    "media": "Youtube",
    "url": "https://www.youtube.com/watch?v=Jrc2c2hKEWA"
  },
```

#### price.json

```json
  {
    "serviceId": "all-in-one", //絶対に編集しないこと
    "label": "一括制作", //依頼内容
    "description": "作曲・編曲・作詞・MIXすべてを一気通貫で担当します", //詳細
    "amount": "20000" //依頼料金
  },
```

#### song.json

```json
  {
    "slug": "sutarinoyamai", //曲名のローマ字
    "title": "廃りの病",
    "releasedAt": "2026-09-18",
    "singer": "宮舞モカ",
    "role": "音楽・映像",
    "links": {
      "youtube": "https://www.youtube.com/watch?v=IEN00uTCRBg", //youtubeリンク
      "niconico": "https://www.nicovideo.jp/watch/sm46814719", // ニコニコのリンク
      "piapro": "https://piapro.jp/t/ecXC" //ピアプロのリンク
    }
  },
```

#### status.json

```json
{
  "status": "open", //受付中 -> open, 予約済み -> closed
  "bookedUntil": "", // YYYY-MM形式で予約ずみになっている月を記入
  "note": "※ 現在、上記の受付状況になります。受付中と記載されている月は着手可能です。"
}
```
