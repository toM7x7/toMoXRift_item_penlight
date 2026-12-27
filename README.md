# 星振りペンライト

[XRiftで使う](https://app.xrift.net/marketplace/5f557415-0469-4aaf-ab92-261d02789d5f) · [二本持ちの操作](docs/dual-wield.md) · [デザインと色の改変](#改変の手順)

![星振りペンライトのカラーバリエーション](public/thumbnail.png)

配信中の v2 は1配置あたり最初は1本、最大2本。PC・タッチは縦振りのみ。VRは実際の手の動きに追従する。設定は singlePlace: true。ホスト側での重複配置の扱いは未確認。

[二本持ちと受け渡しの操作](docs/dual-wield.md) を参照。VR は片手のグリップにもう一方の手を寄せて握り、引き離す。空中に残したペンは他の人も掴める。自分の2本を寄せて0.4秒待ち、金色の輪が出たところで片方を放すと合体する。

## まず見た目を試す

Node.js 22.18 以降で、このリポジトリを取得したフォルダから実行する。

```sh
npm ci
npm run dev
```

[試着室](http://127.0.0.1:5486/) を開く。単体の HTML が必要な場合は `npm run preview` で `output/penlight.html` を生成する。白と金の「星振り」と黒と銀の「ミッドナイト」を切り替え、9色の「ライブ」または4色の「ラグーン」を選ぶ。「画像を選ぶ」で手元の透過 PNG を筒に巻いて確認できる。変更はページ内だけで有効。プレビューからファイルを送信する処理はない。

## アイテムの操作

| 環境 | 持つ・置く | 次の色 | 振り方 |
| --- | --- | --- | --- |
| VR | グリップを握る・離す | 持っている手のトリガーを押して離す | 手で自由に振る |
| PC | 照準を合わせて G、再度 G | クリック | 持つと自動で縦振り。0.55〜1.5秒未満で停止・再開 |
| タッチ | 掴む・離す | 使う | 0.55〜1.5秒未満で縦振りを停止・再開 |

PC・タッチは1.5秒以上で分裂・2本目を置く・近くの2本目を拾い直す。2本持ち中に2.6秒以上で合体。対応アバターは左右の腕と指を描画時だけ動かす。非対応時はペン単体で同じ拍を刻む。手動色は置いてもその配置に残り、自動振りは持ち直すとオンに戻る。部屋の終了を越えた保存はしない。

## 改変の手順

1. [src/settings.ts](src/settings.ts) の DESIGN と PALETTE を選ぶ。例えば DESIGN を midnight、PALETTE を live にすると、黒いグリップで標準9色が使える。BPM は上げるのに1拍、下ろすのに1拍。
2. [src/assets/palettes.ts](src/assets/palettes.ts) の colors に #RRGGBB を並べる。先頭が初期色。新しく作る場合は palettes に次のような項目を追加し、PALETTE を duo にする。

```ts
duo: { label: '推し色', colors: ['#ff419b', '#22e8ff'] },
```

3. [src/assets/designs.ts](src/assets/designs.ts) で既存デザインを複製して固有名を付け、DESIGN をその名前にする。grip と trim は持ち手と金具の色。badge は star / diamond / none、cap は dome / flat。tubeRadius と tubeLength は mm。長さは首より上だけを指定する。
4. 印刷用の画像を src/assets/ に置き、designs.ts の冒頭で次のように読み込む。tubePrint に logo を指定すると筒、gripPrint ならグリップに印刷する。null で無地。画像はビルド時に同梱する。

```ts
import logo from './logo.png?inline'
```

画像の横幅が円周1周分。正面は画像の中央、継ぎ目は背面。縦横比は「幅 = 直径 × π、高さ = 印刷部分の長さ」で作る。標準筒の例は 512 × 864 px、持ち手は 512 × 346 px。透明な部分に発光色や地色が見える。柄を前面だけに置くなら、画像の中央寄りに描く。標準の [sparkle.svg](src/assets/sparkle.svg) と [orbit.svg](src/assets/orbit.svg) が見本。細かな画像には縮小表示でも崩れにくい太めの線を使う。

5. Node.js 22.18 以降で npm ci、npm run dev。npm run preview は単体 HTML、npm run capture は表紙、npm run build は XRift 配布用 dist/ を更新する。表紙の3色も設定したパレットに追従する。派生アイテムとして制作する場合は xrift.json のタイトル・説明とサムネイルも合わせる。ソース配布 ZIP には元のアイテム ID を含めない。

## コードの境界

| ファイル | 担当 |
| --- | --- |
| src/Item.tsx | 配置プレビュー、Grabbable、掴み範囲 |
| src/pair.ts、src/usePair.ts | 2枠の管理、分裂・合体、追従と受け渡し |
| src/hands.ts | VR の左右判定、手の位置と向き |
| src/usePenlight.ts | 所持者、入力、同期、VR 判定、描画方法の切替 |
| src/controls.ts | パレットの循環、ステージ指示と手動色の優先順位 |
| src/motion.ts | 共通の縦振りの周期、ペンと手首の目標位置 |
| src/arm.ts | アバターの両腕・指、描画後の姿勢復元 |
| src/Baton.tsx | 持ち手と発光筒の外形。単位 mm、握り中心が原点、上が +Y、正面の印刷が +Z |
| src/visual/ | 発光、画像共有と破棄、実寸から配置高・掴み範囲への変換 |

## ワールド側からの色指定

同じインスタンス内で useInstanceState のキー penlight:stage:v1 を共有する。受信は実装済み。送信側の例を以下に示す。ワールド側の演出担当コンポーネント内で使う。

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

1. 例として stage.light('show03-chorus1', '#22e8ff') で全配置を水色にする。パレット外も指定できる。
2. 演出中に短押しした人の1本だけ、保存していた色の次に進む。同じ id の指示をその1本は以後無視する。
3. 次の演出は新しい id を使う。公演をまたいでも再利用しない。id は1〜80文字。
4. 終演・中断処理で stage.clear() を呼ぶ。各ペンは手動色に戻る。クリアしないと途中参加者にも最後の指示が残る。

演出の切り替わりだけ送ればよく、フレーム単位の通信は不要。送信者の権限管理・演出卓・楽曲との同期は含まない。公開イベントではワールド側でも送信元と操作権限を検討すること。個別の色・所持情報には useItem().id を含むキーを使う。配色の違う派生版は必要に応じて STAGE_KEY を分ける。

## ローカル確認

- npm ci の後、npm run dev で http://127.0.0.1:5486/ を開く。色と振りを試すページ。?card はサムネイル、?play は SDK の2配置テスト。npm run pair は ?pairlab で同じ配置を2人で使うテスト。
- npm test でパレット・操作・骨格を検証。VRM 2体は隣接する lab のローカルファイルを使用し、存在しない環境では該当テストのみスキップ。モデル自体の配布なし。
- npm run capture と npm run play は開発サーバー起動中に実行。Playwright と Chromium を使用。単独で取得した場合は npm install --no-save --package-lock=false playwright と npx playwright install chromium で用意する。後者はタッチで操作を検証し、PC の G の結果も記録。
- npm run typecheck、npm run build、npx @xrift/cli@latest check item --build --json で配布前の検証。

## SDK と確認範囲

2026-12-27 に再確認。公式 @xrift/world-components 0.81.0（1a3daa3）と導入版を照合。0.77.4 以降の言語・ミュート対応でグラブ処理の変更なし。[公式 API](https://docs.xrift.net/world-components/components/) の Grabbable、useItem、useInstanceState、useUsers を使用。配置プレビューでは描画のみ。標準グラブの移動と解放位置はホストの共有に任せ、追加の手の姿勢はイベントで補い、使う入力は所持者だけが処理する。

PC の姿勢制御はホストがアバターを Three.js のシーンに置き、他人のアバターに remote-player-<id> の目印を付けるという非保証の前提を含む。src/pose-lib は lab/xrift-avatar-pose-control 由来の MIT 部品。判定できないときは理由をコンソールに出す。

ローカルで確認した範囲は VRM 2体の骨格を使った手の移動・描画後の復元、タッチ操作でのグラブ・単体振り・短押し・長押し・解放、2本の独立した色、共有色と手動優先・解除。SDK 開発環境ではポインターロック中も G が掴み処理に届かない。PhysicsPlayer がウィンドウのキャプチャ段階でキー伝播を止める実装を確認。

実ルームでの未確認事項は PC の G、VR 左右の手での握り角度とトリガー、他人からの見え方、途中参加・持ち替え、実ステージとの同期、観客が多いときの描画負荷。

## ライセンス

[MIT](LICENSE)。アバター制御用の同梱コードの表記は [src/pose-lib/LICENSE](src/pose-lib/LICENSE) を参照。

## XRift 配信記録

2026-12-27 11:23:19 JST、toMo で [星振りペンライト v2](https://app.xrift.net/marketplace/5f557415-0469-4aaf-ab92-261d02789d5f) に更新。二本持ち、受け渡し、縦振り、singlePlace: true を反映。resolve で v2 ACTIVE、配信ハッシュ f7203df9d1d0。node scripts/verify-cdn.mjs でサムネイルを含む4ファイルの一致を確認。Quest と実ルームでの受け渡しは未確認。

2026-12-26 23:54:40 JST、toMo で [星振りペンライト v1](https://app.xrift.net/marketplace/5f557415-0469-4aaf-ab92-261d02789d5f) を初回アップロード。直後の resolve で ACTIVE、配信ハッシュ 566572e117a6。node scripts/verify-cdn.mjs でサムネイルを含む4ファイルの一致を確認。実機での配置・操作確認は未実施。更新時は .xrift/item.json の ID を引き継ぐ。
