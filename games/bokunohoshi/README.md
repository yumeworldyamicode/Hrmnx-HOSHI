# ☆ 僕の星 ☆

HOSHI の楽曲「HOSHI」をプレイする、日本語のみの４レーン・リズムゲームです。

## 難易度

- かんたん（easy）
- ふつう（normal）
- むずかしい（hard）

譜面は共有 Supabase プロジェクトの `hoshi_charts` に保存されます。譜面の作成・編集・保存は、KiKi 経由でログインした Nemawashi 従業員のみ利用できます。アクセス制御は画面表示だけでなく、データベースの RLS でも確認されます。

## ローカルで試す

`index.html` を静的 HTTP サーバーで開いてください。公式音源は Clear の OCO リリース（`e8e664ac-0f6b-445e-8e29-489309699221`）に含まれる HOSHI トラック（`1df9932f-4621-49ed-aaa2-78ec1dd6a55c`）を OCO の `oco-stream-url` Edge Function 経由で取得します。エディターでは手元の音源ファイルを読み込んで波形確認・譜面作成ができます。

## 認証

Think2Wink と同じ Hrmnx アカウント引き継ぎ方式を使用します。KiKi の `logsignin.html` から Hrmnx の Supabase セッションを受け取り、URL からトークンを消してから元のページに戻します。

## Clear の再生数

ゲーム開始時のプレイは `hoshi_game_plays` に記録されます。これはゲームプレイ数であり、Clear の公式ストリーム数とは別の指標です。Clear の OCO ストリームは Clear と同じく、実際に再生した時間を累積して30秒に達した場合にのみ記録されます（シークや一時停止だけでは加算されません）。ゲーム開始だけで公式ストリーム数を増やすことはしません。

## スコア

ログイン中のプレイヤーの難易度別ベストスコアを `hoshi_scores` に保存し、ランキングに表示します。ゲストプレイも可能ですが、ランキング保存にはログインが必要です。

## データベース

`database/001-boku-no-hoshi.sql` と `database/002-hoshi-medium-difficulty.sql` に、譜面・スコア・ゲームプレイ記録のテーブル、RLS ポリシー、３段階の難易度を設定する SQL を置いています。

## 譜面エディターの検証

譜面 JSON の読み込み・保存時に、形式、難易度、BPM、オフセット、レーン、ノーツ種別、タイミング、ホールド長を検証します。空の譜面は公開できません。オフセットはミリ秒単位で保存し、ゲーム再生時のノーツ判定と表示に適用します。


## Official HOSHI charts

The Easy, Medium, and Hard charts are authored against the 236-second HOSHI OCO master. The detected pulse is 120 BPM with a 115 ms chart offset. Note density increases by difficulty (236 / 472 / 708 notes), and all three charts cover the full track. The game continues to request the master through `oco-stream-url`; the local WAV was used only for timing analysis and is not bundled.
