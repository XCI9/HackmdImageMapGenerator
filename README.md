# HackMD ImageMap 產生器

一個可部署在 GitHub Pages 的純前端工具，用來把圖片熱區設定轉成 HackMD 可用的 SVG 區塊。

## 功能

- 輸入圖片 URL 後載入並置中顯示
- 表格管理多個 map 區域（第一版支援 rect）
- 每個區域可設定：
  - 邊框顏色
  - 邊框粗細
  - 底色
  - 底色透明度
  - 超連結
  - Active 狀態
- Active 區域可在圖片上拖曳調整範圍
- 一鍵產生 SVG 程式碼
- 彈窗顯示程式碼並支援複製

## 本地執行

建議使用本地 HTTP 伺服器，不要直接以 file:// 開啟。

```bash
python -m http.server 8000
```

然後開啟 http://localhost:8000

## GitHub Pages 部署

1. 建立 GitHub repository 並推送此專案
2. 進入 repository 設定頁
3. Settings -> Pages
4. Source 選擇 Deploy from a branch
5. Branch 選 main，資料夾選 /(root)
6. 儲存後等待部署完成

## 使用流程

1. 輸入 HackMD 圖片 URL 並按「載入圖片」
2. 按「新增區域」
3. 選擇要編輯的 Active 列
4. 在圖片上拖曳調整該區域範圍
5. 在表格調整顏色、粗細、透明度、連結
6. 按「產生 SVG Code」並複製

## 注意事項

- 圖片需可公開存取，否則載入失敗
- 連結支援 http(s) 與 #錨點
- 若區域連結留空，輸出只會產生 rect，不包 a 標籤
