# 星振りペンライト

XRiftで使える、色と柄を着せ替えられるペンライトです。VRでは両手に分けて友達と1本ずつ持てます。PC・タッチでは自動で縦に振ります。

**最初の改変は、設定ファイルの2行だけ。** 白と金の「星振り」を、黒と銀の「ミッドナイト」に変えてみましょう。

[XRiftで使う](https://app.xrift.net/marketplace/5f557415-0469-4aaf-ab92-261d02789d5f) · [持ち方と受け渡し](docs/dual-wield.md) · [試着室を開く](#試着室を開く) · [自分の作品として公開する](#自分の作品として公開する)

| やりたいこと | 編集するファイル | 手順 |
| --- | --- | --- |
| 用意されたデザインや配色を選ぶ | [src/settings.ts](src/settings.ts) | [設定を2行変える](#設定を2行変える) |
| 推し色を追加する、色の順番を変える | [src/assets/palettes.ts](src/assets/palettes.ts) | [推し色を作る](#推し色を作る) |
| 持ち手、金具、筒の形を変える | [src/assets/designs.ts](src/assets/designs.ts) | [外観を作る](#外観を作る) |
| 筒や持ち手にロゴを入れる | [src/assets/](src/assets/) | [ロゴを入れる](#ロゴを入れる) |
| 縦振りの速さやステージ連動を変える | [src/settings.ts](src/settings.ts) | [動きを調整する](#動きを調整する) |

## 試着室を開く

1. [ソースをZIPでダウンロード](https://github.com/toM7x7/toMoXRift_item_penlight/archive/refs/heads/main.zip)して展開します。Gitを使う場合はこのリポジトリをクローンしても構いません。
2. [Node.js](https://nodejs.org/ja/download) を用意します。動作確認済みのバージョンは **22.18.0** です。
3. `package.json` があるフォルダでターミナルを開き、次の2行を順に実行します。Windowsではエクスプローラーでそのフォルダを開き、アドレス欄に `cmd` と入力して Enter を押すと開けます。

```sh
npm ci
npm run dev
```

ターミナルを開いたまま [試着室](http://127.0.0.1:5486/) を開きます。「ミッドナイト」→「ラグーン」を選び、「自動振り ON」を押して動きを止めると、下の画面と見比べられます。

<img src="docs/studio.png" alt="試着室。左に水色に光る黒いペンライト、右にデザイン、発光色、印刷画像を選ぶボタン" width="660">

> **試着室で選んだ内容は、ページを再読み込みすると元に戻ります。** 作品に残す設定は、以下の手順でファイルに書きます。編集中はサーバーを起動したままで大丈夫です。終了はターミナルで `Ctrl+C`、次回の起動は `npm run dev` だけです。

## 設定を2行変える

手元の [src/settings.ts](src/settings.ts) をエディターで開き、`DESIGN` と `PALETTE` の**既存の2行を置き換え**ます。先頭の `import` や、その下の `BPM` などは残してください。

```ts
export const DESIGN = 'midnight' satisfies keyof typeof designs
export const PALETTE = 'lagoon' satisfies keyof typeof palettes
```

保存して試着室を再読み込みします。**最初から黒い持ち手で、水色の光と4色のボタンが出れば成功です。** 片方だけ変えて組み合わせることもできます。

| 設定 | 元の値 | 切り替え先 |
| --- | --- | --- |
| `DESIGN` | `'star'` 白と金、星のバッジ | `'midnight'` 黒と銀、ひし形のバッジ |
| `PALETTE` | `'live'` ライブの9色 | `'lagoon'` ラグーンの4色 |

## 推し色を作る

例として、ピンクと水色を交互に切り替えるパレットを作ります。

**①** [src/assets/palettes.ts](src/assets/palettes.ts) の `export const palettes = {` のすぐ下、`live:` の前に次のブロックを追加します。最後のカンマも含めてください。

```ts
duo: {
  label: '推し色',
  colors: ['#ff419b', '#22e8ff'],
},
```

**②** [src/settings.ts](src/settings.ts) の `PALETTE` の行を置き換えます。

```ts
export const PALETTE = 'duo' satisfies keyof typeof palettes
```

**③** 再読み込みして「次の色」を2回押し、ピンク → 水色 → ピンクと戻ることを確認します。

- `duo` は設定で指定する名前、`推し色` は試着室のボタンに表示する名前です。
- `colors` の先頭が初期色です。好きな順に `'#RRGGBB'` 形式の色を並べます。1色だけでも使えます。
- 今の配色を少し変えたいだけなら、選択中のパレットの `colors` を直接編集できます。

## 外観を作る

[src/assets/designs.ts](src/assets/designs.ts) の `export const designs = {` のすぐ下、`star:` の前に追加します。次は紺の持ち手と銀の金具に、付属の星柄を合わせる例です。

```ts
nightSky: {
  label: '夜空',
  grip: '#17213f', trim: '#b9c9e8',
  badge: 'star', tubePrint: sparkle, gripPrint: null,
  tubeRadius: 18, tubeLength: 190, cap: 'flat',
},
```

[src/settings.ts](src/settings.ts) の `DESIGN` の行を置き換えると、起動時に「夜空」が選ばれます。

```ts
export const DESIGN = 'nightSky' satisfies keyof typeof designs
```

| 項目 | 変わる部分 |
| --- | --- |
| `grip` / `trim` | 持ち手の地色 / 金具の色。発光色はパレットで指定します |
| `badge` | 持ち手のマーク。`'star'`、`'diamond'`、`'none'` から選択 |
| `tubePrint` / `gripPrint` | 筒の柄 / 持ち手の柄。無地にする場合は `null` |
| `tubeRadius` / `tubeLength` | 筒の半径 / 金具より上の筒の長さ。単位は mm。半径18なら直径36 mm |
| `cap` | 先端の形。`'dome'` は丸く、`'flat'` は平ら |

## ロゴを入れる

まず試着室の「画像を選ぶ」で、筒に画像を巻いてみます。透過PNGがおすすめです。**画像の横幅が筒の1周分**です。ロゴを正面に出すには、透明な余白を左右にとって中央に置きます。左右の端が背面でつながります。

| 印刷先 | 画像サイズの目安 | 設定 |
| --- | --- | --- |
| 標準の筒（半径18 mm、長さ190 mm） | 横512 × 縦864 px | `tubePrint: logo` |
| 持ち手 | 横512 × 縦346 px | `gripPrint: logo` |

筒の寸法を変えたら、画像の横と縦の比率を「直径 × π」と「筒の長さ」に合わせます。柄の配置は [星柄](src/assets/sparkle.svg) と [軌道柄](src/assets/orbit.svg) も参考にできます。

**保存する手順**

① 画像を `logo.png` という名前で [src/assets/](src/assets/) に置きます。

② [src/assets/designs.ts](src/assets/designs.ts) の先頭に、既存の `import` を残したまま次の1行を追加します。

```ts
import logo from './logo.png?inline'
```

③ 同じファイルで使用中のデザインを探し、`tubePrint: sparkle` または `tubePrint: orbit` を `tubePrint: logo` に置き換えます。`logo` には引用符を付けません。持ち手に印刷する場合は `gripPrint` を変更します。

④ 再読み込みして、画像を選び直さなくてもロゴが出ることを確認します。試着室の「画像を選ぶ」は筒専用です。

## 動きを調整する

[src/settings.ts](src/settings.ts) の数値や設定を変更します。

- `BPM = 132` はPC・タッチの自動縦振りの速さです。1拍で上げて次の1拍で下げるので、`120` にすると1秒で1往復します。VRでは手に追従します。
- `FOLLOW_STAGE = true` でステージからの色指定を受け取ります。試着室の「ステージ 連動テスト」で色の切り替えを確認できます。手動の色だけを使う作品は `false` にします。共通の演出に参加するなら `STAGE_KEY` は既定のままにします。

## 自分の作品として公開する

### 1. 名前とサムネイルを変える

- [xrift.json](xrift.json) の `item.title` と `item.description` を自分の作品用に書き換えます。試着室の `label` はMarketplaceのタイトルには使われません。
- [サムネイルのプレビュー](http://127.0.0.1:5486/?card) で外観を確認し、[public/thumbnail.png](public/thumbnail.png) を自分の正方形の画像に差し替えます。自動撮影の手順は下の「開発者向け」にあります。
- `.xrift/item.json` は既存のアイテムを更新するためのIDを含みます。このリポジトリには含めていません。別作品として初めてアップロードするときは、元作品の管理ファイルをコピーせずに進めます。

### 2. 手元で確認する

開発サーバーを動かしたまま、同じフォルダでもう一つターミナルを開きます。次のコマンドを順に実行し、エラーが出たら公開前に直します。

```sh
npm test
npm run build
npx @xrift/cli@latest check item --build --json
```

`npm run build` は型チェック後、XRift用のファイルを `dist/` に作ります。ここまでではアップロードされません。テストでVRMを使う4件が `SKIP` になるのは、モデルを同梱していないためです。

### 3. XRiftにアップロードする

`npx @xrift/cli@latest whoami` でアカウントを確認します。未ログインなら `npx @xrift/cli@latest login` を実行します。公開する内容とアカウントを確認できたら、次を実行します。

```sh
npx @xrift/cli@latest upload item
```

アップロード後は、自分の `.xrift/item.json` を次回の更新用に保管します。操作の詳細は [XRift公式コマンドリファレンス](https://docs.xrift.net/cli/commands) を参照してください。

## うまくいかないとき

| 症状 | 確認すること |
| --- | --- |
| `package.json` が見つからない | ZIPを展開し、`src` と `package.json` が並ぶ階層でターミナルを開き直します。 |
| `Port 5486 is already in use` と出る | すでに [試着室](http://127.0.0.1:5486/) が開けるか確認します。以前起動したサーバーは、そのターミナルで `Ctrl+C` で止められます。 |
| ボタンは増えたのに、起動時に選ばれない | `settings.ts` に書くのは `label` の表示名ではなく、`duo` や `nightSky` などのキーです。大文字と小文字も合わせます。 |
| 色が飛ぶ、白しか出ない | `#fff` や色名は無効です。`'#ffffff'` のように `#` と6桁の16進数を使います。 |
| ロゴが出ない、筒が光って見えない | ファイル名、`?inline`、使用中の `DESIGN` を確認します。画像が筒を覆うときは、ロゴ以外の背景を透明にします。 |
| 古い見た目が残る | `output/penlight.html` は生成時の内容で固定されます。編集中は試着室のURLを開き、単体HTMLを更新するときは `npm run preview` を再実行します。 |

## XRiftでの操作

| 環境 | 持つ・置く | 色を変える | 2本に分ける |
| --- | --- | --- | --- |
| VR | グリップを握る・放す | その手のトリガーを短押し | 持ち手から15 cm以内でもう一方のグリップを握り、25 cm以上引き離す |
| PC | 照準を合わせて G、再度 G | クリック | 1.5秒以上押して離す |
| タッチ | 「掴む」「離す」 | 「使う」 | 「使う」を1.5秒以上押して離す |

1配置につき最大2本です（`singlePlace: true`）。VRでは放したペンを他の人も拾えます。**自分が両方を持っているとき**に15 cm以内に寄せ、0.4秒待って金色の輪が出たら片方を放すと合体します。

PC・タッチでは対応アバターの両腕と指が動き、非対応のときはペンだけが動きます。0.55秒以上1.5秒未満の長押しで自動振りを停止・再開します。2本持ち中は1.5秒以上2.6秒未満で片方を置き、2.6秒以上で合体します。詳しくは [二本持ちと受け渡し](docs/dual-wield.md) を参照してください。

## 開発者向け

<details>
<summary>試着室の単体HTML、サムネイル撮影、ブラウザテスト</summary>

- `npm run preview` で `output/penlight.html` を生成します。デザイン・配色と筒への画像の試着ができます。
- `npm run dev` では [操作確認](http://127.0.0.1:5486/?play) と [2人分の入力を模擬するテスト画面](http://127.0.0.1:5486/?pairlab) も使えます。

以下の撮影とブラウザテストには追加でPlaywrightとChromiumを使います。単独で取得した環境では、別のターミナルで次の2行を実行します。

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
```

開発サーバーの起動中に、目的に合わせて実行します。

| コマンド | 内容 |
| --- | --- |
| `npm run capture` | **`public/thumbnail.png` を上書き**し、試着室の画像を `output/playwright/` に保存。サムネイルの3本は色見本で、実際の上限は2本 |
| `npm run play` | タッチでの操作を検証し、PCのGキーの結果を記録 |
| `npm run pair` | 2人分の入力で分裂、受け渡し、合体を検証。実際の通信遅延は含まない |

</details>

<details>
<summary>ワールド側からステージの色を送る</summary>

同じインスタンスの中で、`FOLLOW_STAGE` が有効で `STAGE_KEY` が一致するペンライトに色を送れます。次はワールド側に追加するフックの例です。

```tsx
import { useInstanceState } from '@xrift/world-components'

export function usePenlightStage() {
  const [, send] = useInstanceState<{id: string, color: string} | null>('penlight:stage:v1', null)
  return {
    light: (id: string, color: string) => send({id, color}),
    clear: () => send(null),
  }
}
```

ワールドのコンポーネント内で `const stage = usePenlightStage()` を呼び、演出開始時と終了時のイベントから操作します。

1. `stage.light('show03-chorus1', '#22e8ff')` で対象を水色にする。パレット外も指定できる。
2. 演出中に短押しした人の1本だけ、保存していた色の次に進む。同じ id の指示をその1本は以後無視する。
3. 次の演出は新しい id を使う。公演をまたいでも再利用しない。id は1〜80文字。
4. 終演・中断処理で `stage.clear()` を呼ぶ。各ペンは手動色に戻る。クリアしないと途中参加者にも最後の指示が残る。

演出の切り替わりだけ送ればよく、フレーム単位の通信は不要。送信者の権限管理・演出卓・楽曲との同期は含まない。公開イベントではワールド側でも送信元と操作権限を検討すること。個別の色・所持情報には useItem().id を含むキーを使う。配色の違う派生版は必要に応じて STAGE_KEY を分ける。

</details>

<details>
<summary>機能別のソースコード一覧</summary>

| ファイル | 担当 |
| --- | --- |
| [src/Item.tsx](src/Item.tsx) | 配置プレビュー、Grabbable、掴み範囲 |
| [src/pair.ts](src/pair.ts)、[src/usePair.ts](src/usePair.ts) | 2枠の管理、分裂・合体、追従と受け渡し |
| [src/hands.ts](src/hands.ts) | VR の左右判定、手の位置と向き |
| [src/usePenlight.ts](src/usePenlight.ts) | 所持者、入力、同期、VR 判定、描画方法の切替 |
| [src/controls.ts](src/controls.ts) | パレットの循環、ステージ指示と手動色の優先順位 |
| [src/motion.ts](src/motion.ts) | 共通の縦振りの周期、ペンと手首の目標位置 |
| [src/arm.ts](src/arm.ts) | アバターの両腕・指、描画後の姿勢復元 |
| [src/Baton.tsx](src/Baton.tsx) | 持ち手と発光筒の外形。単位 mm、握り中心が原点、上が +Y、正面の印刷が +Z |
| [src/visual/](src/visual/) | 発光、画像共有と破棄、実寸から配置高・掴み範囲への変換 |

</details>

<details>
<summary>SDKのバージョンと動作確認の範囲</summary>

v2 の確認日は 2026-12-27。公式 @xrift/world-components 0.81.0（1a3daa3）と導入版を照合。0.77.4 以降の言語・ミュート対応でグラブ処理の変更なし。[公式 API](https://docs.xrift.net/world-components/components/) の Grabbable、useItem、useInstanceState、useUsers を使用。配置プレビューでは描画のみ。標準グラブの移動と解放位置はホストの共有に任せ、追加の手の姿勢はイベントで補い、使う入力は所持者だけが処理する。

PC の姿勢制御はホストがアバターを Three.js のシーンに置き、他人のアバターに `remote-player-<id>` の目印を付けるという非保証の前提を含む。src/pose-lib は lab/xrift-avatar-pose-control 由来の MIT 部品。判定できないときは理由をコンソールに出す。

ローカルで確認した範囲は VRM 2体の骨格を使った手の移動・描画後の復元、タッチ操作でのグラブ・単体振り・短押し・長押し・解放、2本の独立した色、共有色と手動優先・解除。SDK 開発環境ではポインターロック中も G が掴み処理に届かない。PhysicsPlayer がウィンドウのキャプチャ段階でキー伝播を止める実装を確認。

実ルームでの未確認事項は PC の G、VR 左右の手での握り角度とトリガー、他人からの見え方、途中参加・持ち替え、実ステージとの同期、観客が多いときの描画負荷。

</details>

<details>
<summary>元作品のXRift配信記録</summary>

2026-12-27 11:23:19 JST、toMo で [星振りペンライト v2](https://app.xrift.net/marketplace/5f557415-0469-4aaf-ab92-261d02789d5f) に更新。二本持ち、受け渡し、縦振り、singlePlace: true を反映。resolve で v2 ACTIVE、配信ハッシュ f7203df9d1d0。node scripts/verify-cdn.mjs でサムネイルを含む4ファイルの一致を確認。Quest と実ルームでの受け渡しは未確認。

2026-12-26 23:54:40 JST、toMo で [星振りペンライト v1](https://app.xrift.net/marketplace/5f557415-0469-4aaf-ab92-261d02789d5f) を初回アップロード。直後の resolve で ACTIVE、配信ハッシュ 566572e117a6。node scripts/verify-cdn.mjs でサムネイルを含む4ファイルの一致を確認。実機での配置・操作確認は未実施。更新時は .xrift/item.json の ID を引き継ぐ。

</details>

## ライセンス

[MIT](LICENSE)。アバター制御用の同梱コードの表記は [src/pose-lib/LICENSE](src/pose-lib/LICENSE) を参照。
