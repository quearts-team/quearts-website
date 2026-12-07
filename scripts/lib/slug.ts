// 曲名から slug（ローマ字）を作る。
// kuromoji（形態素解析）で漢字の読みをカタカナで出し、それをローマ字にする。
// 読みは辞書で決めるので、珍しい語や独自の読みは外れることがある（そのときは song.json を手で直す）。
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import kuromoji from 'kuromoji'

const require = createRequire(import.meta.url)
const DIC_PATH = join(dirname(require.resolve('kuromoji/package.json')), 'dict')

// 2文字の組み合わせ（拗音や小さいァィゥェォ）を先に見る
const DIGRAPHS: Partial<Record<string, string>> = {
  キャ: 'kya', キュ: 'kyu', キョ: 'kyo', ギャ: 'gya', ギュ: 'gyu', ギョ: 'gyo',
  シャ: 'sha', シュ: 'shu', ショ: 'sho', シェ: 'she', ジャ: 'ja', ジュ: 'ju', ジョ: 'jo', ジェ: 'je',
  チャ: 'cha', チュ: 'chu', チョ: 'cho', チェ: 'che', ヂャ: 'ja', ヂュ: 'ju', ヂョ: 'jo',
  ニャ: 'nya', ニュ: 'nyu', ニョ: 'nyo', ヒャ: 'hya', ヒュ: 'hyu', ヒョ: 'hyo',
  ビャ: 'bya', ビュ: 'byu', ビョ: 'byo', ピャ: 'pya', ピュ: 'pyu', ピョ: 'pyo',
  ミャ: 'mya', ミュ: 'myu', ミョ: 'myo', リャ: 'rya', リュ: 'ryu', リョ: 'ryo',
  ファ: 'fa', フィ: 'fi', フェ: 'fe', フォ: 'fo', ティ: 'ti', ディ: 'di', トゥ: 'tu', ドゥ: 'du',
  ウィ: 'wi', ウェ: 'we', ウォ: 'wo', ヴァ: 'va', ヴィ: 'vi', ヴェ: 've', ヴォ: 'vo',
}

const MONOGRAPHS: Partial<Record<string, string>> = {
  ア: 'a', イ: 'i', ウ: 'u', エ: 'e', オ: 'o',
  カ: 'ka', キ: 'ki', ク: 'ku', ケ: 'ke', コ: 'ko', ガ: 'ga', ギ: 'gi', グ: 'gu', ゲ: 'ge', ゴ: 'go',
  サ: 'sa', シ: 'shi', ス: 'su', セ: 'se', ソ: 'so', ザ: 'za', ジ: 'ji', ズ: 'zu', ゼ: 'ze', ゾ: 'zo',
  タ: 'ta', チ: 'chi', ツ: 'tsu', テ: 'te', ト: 'to', ダ: 'da', ヂ: 'ji', ヅ: 'zu', デ: 'de', ド: 'do',
  ナ: 'na', ニ: 'ni', ヌ: 'nu', ネ: 'ne', ノ: 'no',
  ハ: 'ha', ヒ: 'hi', フ: 'fu', ヘ: 'he', ホ: 'ho', バ: 'ba', ビ: 'bi', ブ: 'bu', ベ: 'be', ボ: 'bo',
  パ: 'pa', ピ: 'pi', プ: 'pu', ペ: 'pe', ポ: 'po',
  マ: 'ma', ミ: 'mi', ム: 'mu', メ: 'me', モ: 'mo', ヤ: 'ya', ユ: 'yu', ヨ: 'yo',
  ラ: 'ra', リ: 'ri', ル: 'ru', レ: 're', ロ: 'ro', ワ: 'wa', ヲ: 'wo', ン: 'n', ヴ: 'vu',
  ァ: 'a', ィ: 'i', ゥ: 'u', ェ: 'e', ォ: 'o', ャ: 'ya', ュ: 'yu', ョ: 'yo', ヮ: 'wa',
}

// ひらがなをカタカナに（ひらがなとカタカナはコードが 0x60 ずれている）
const toKatakana = (s: string): string =>
  s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))

// カタカナ → ローマ字（ヘボン式。ン は n、ー は直前の母音を重ねる、ッ は次の子音を重ねる）
export const katakanaToRomaji = (kana: string): string => {
  let out = ''
  let sokuon = false
  for (let i = 0; i < kana.length; i++) {
    const c = kana[i]
    if (c === 'ッ') {
      sokuon = true
      continue
    }
    if (c === 'ー') {
      const vowel = out.match(/[aiueo]$/)?.[0]
      if (vowel) out += vowel
      continue
    }
    const pair = DIGRAPHS[kana.slice(i, i + 2)]
    // 英数字はそのまま通す
    const romaji = pair ?? MONOGRAPHS[c] ?? (/[a-z0-9]/.test(c) ? c : undefined)
    if (pair) i++
    if (!romaji) continue // カタカナ以外の記号は捨てる
    if (sokuon) {
      out += romaji[0]
      sokuon = false
    }
    out += romaji
  }
  return out
}

type Tokenizer = kuromoji.Tokenizer<kuromoji.IpadicFeatures>

const buildTokenizer = (): Promise<Tokenizer> =>
  new Promise((resolve, reject) => {
    kuromoji.builder({ dicPath: DIC_PATH }).build((err: Error | null, tokenizer) => {
      if (err) reject(err)
      else resolve(tokenizer)
    })
  })

// 1語ずつ読み（カタカナ）を決めてつなげ、最後にまとめてローマ字にする
// （語ごとにローマ字にすると「散っ|た」の ッ が次の語の子音を重ねられないため）
const titleToSlug = (tokenizer: Tokenizer, title: string): string =>
  katakanaToRomaji(
    tokenizer
      .tokenize(title.normalize('NFKC')) // 半角カナ・全角英数をそろえる
      .map((token) => {
        const surface = token.surface_form
        if (token.pos === '記号') return '' // × や 、 は読まない
        if (/^[A-Za-z0-9]+$/.test(surface)) return surface.toLowerCase()
        // 助詞の「は」「へ」は発音どおり ワ / エ にする
        if (token.pos === '助詞' && surface === 'は') return 'ワ'
        if (token.pos === '助詞' && surface === 'へ') return 'エ'
        // 辞書にない語（reading が *）は、かなならそのまま読む
        return token.reading && token.reading !== '*'
          ? token.reading
          : toKatakana(surface)
      })
      .join(''),
  )

// 既存の slug と重ならないように -2, -3… を付ける
export const createSlugger = async (existing: Iterable<string>) => {
  const tokenizer = await buildTokenizer()
  const used = new Set(existing)
  return (title: string): string => {
    const base = titleToSlug(tokenizer, title) || 'untitled'
    let slug = base
    for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`
    used.add(slug)
    return slug
  }
}
