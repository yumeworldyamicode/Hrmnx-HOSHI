# ☆ 僕の星 ☆

HOSHI の楽曲「HOSHI」をプレイする、日本語のみの４レーン・リズムゲームです。

## 難易度

- かんたん（easy）
- ふつう（normal）
- むずかしい（hard）

譜面は共有 Supabase プロジェクトの `hoshi_charts` に保存されます。譜面の作成・編集・保存は、KiKi 経由でログインした Nemawashi 従業員のみ利用できます。アクセス制御は画面表示だけでなく、データベースの RLS でも確認されます。

## ローカルで試す

`index.html` を静的 HTTP サーバーで開いてください。公式音源は OCO の `oco-stream-url` Edge Function 経由で取得します。エディターでは手元の音源ファイルを読み込んで波形確認・譜面作成ができます。

## 認証

Think2Wink と同じ Hrmnx アカウント引き継ぎ方式を使用します。KiKi の `logsignin.html` から Hrmnx の Supabase セッションを受け取り、URL からトークンを消してから元のページに戻します。

## Clear の再生数

ゲーム開始時のプレイは `hoshi_game_plays` に記録されます。これはゲームプレイ数であり、Clear の公式ストリーム数とは別の指標です。Clear の OCO ストリームは既存の `oco-record-stream` が定める30秒の再生条件を満たした場合にのみ記録されます。ゲーム開始だけで公式ストリーム数を増やすことはしません。

## スコア

ログイン中のプレイヤーの難易度別ベストスコアを `hoshi_scores` に保存し、ランキングに表示します。ゲストプレイも可能ですが、ランキング保存にはログインが必要です。

## データベース

`database/001-boku-no-hoshi.sql` と `database/002-hoshi-medium-difficulty.sql` に、譜面・スコア・ゲームプレイ記録のテーブル、RLS ポリシー、３段階の難易度を設定する SQL を置いています。
