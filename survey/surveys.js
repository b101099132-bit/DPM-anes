/* ===== 問卷定義 =====
 * 每份問卷一個物件；新增問卷只要在這個檔案加一份定義，不必改 index.html 或後端。
 *   id      問卷代碼（英文小寫）      prefix  系統編號前綴（2–4 個大寫英文）
 *   sheet   Google Sheet 工作表名稱   name    顯示名稱        short  清單上的簡稱
 *   staff   護理人員先填的區塊        patient 病人／家屬填的區塊      finish 病人填完後護理人員再填的欄位
 *   flags   追蹤條件（符合任一條，護理人員就要補填 follow.fields；同時通知主管）
 *   follow  sample = 另外隨機抽樣補填的比例（0–1），讓「要補填」不等於「有問題」
 * 欄位 type：seg 單選、number、text、textarea、time、likert（1–5 分）、multi（複選）、scale（0–10，可加 anchors 兩端說明）
 * 欄位屬性：k 鍵名、label 畫面文字、col Sheet 欄名、req 必填、num 數字欄、recheck 完成前再確認一次、
 *           choices 常用值下拉選單（固定清單）、choicesBy 依另一欄切換的下拉選單（旁邊仍可手動輸入）、
 *           now 預設帶入現在時間、na 「不適用」按鈕文字、exclusive 與其他選項互斥的選項、reqUnless 另一欄有填就不必填
 */
// 院區清單：每台平板在「設定」選一次，之後每份問卷自動帶入「院區」欄
window.SITES = ['總院', '安康'];

window.SURVEYS = [
  {
    id: 'gi', prefix: 'GI', sheet: '腸胃鏡', name: '麻醉腸胃鏡滿意度問卷', short: '腸胃鏡',
    intro: '為協助本院內視鏡中心提供更好的內視鏡麻醉品質，請您協助完成以下問卷。本問卷不記名，約需 2 分鐘。',
    staff: [
      { title: '檢查資料', fields: [
        { k: 'exam', type: 'seg', label: '接受檢查種類', col: '檢查種類', options: ['麻醉胃鏡', '麻醉大腸鏡', '麻醉腸胃鏡', '麻醉內視鏡超音波(EUS)'], req: true },
        { k: 'arrive', type: 'time', label: '抵達恢復室時間', col: '抵達恢復室', now: true, recheck: true }
      ] },
      { title: '病人資料（必填）', fields: [
        { k: 'sex', type: 'seg', label: '性別', col: '性別', options: ['男', '女'], req: true },
        { k: 'age', type: 'number', label: '年齡（歲）', col: '年齡', req: true, num: true },
        { k: 'height', type: 'number', label: '身高（公分）', col: '身高(cm)', req: true, num: true },
        { k: 'weight', type: 'number', label: '體重（公斤）', col: '體重(kg)', req: true, num: true }
      ] },
      { title: '藥物劑量', hint: '劑量可以先空著，病人離開前回來補填。', fields: [
        { k: 'propofol', type: 'number', label: 'Propofol（mg）', col: 'Propofol(mg)', num: true, recheck: true,
          choices: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200, 210, 220, 230, 240, 250, 260, 270, 280, 290, 300] },
        { k: 'sedDrug', type: 'seg', label: '鎮靜藥物', col: '鎮靜藥物', options: ['Byfavo', 'Dormicum', '未使用'], recheck: true },
        { k: 'sedDose', type: 'number', label: '鎮靜藥物劑量（mg）', col: '鎮靜劑量(mg)', num: true, recheck: true,
          choicesBy: { k: 'sedDrug', empty: '請先選鎮靜藥物', map: { Byfavo: [2.5, 5, 7.5, 10, 12.5, 15, 17.5, 20], Dormicum: [0.5, 1, 1.5, 2, 2.5] } } },
        { k: 'opDrug', type: 'seg', label: '止痛藥物', col: '止痛藥物', options: ['Remifentanil', 'Fentanyl', '未使用'], recheck: true },
        { k: 'opDose', type: 'number', label: '止痛藥物劑量（mcg）', col: '止痛劑量(mcg)', num: true, recheck: true,
          choicesBy: { k: 'opDrug', empty: '請先選止痛藥物', map: { Fentanyl: [50, 75, 100, 125, 150], Remifentanil: [20, 30, 40, 50, 60, 80, 100] } } }
      ] }
    ],
    patient: [
      { title: '基本資料', fields: [
        { k: 'filler', type: 'seg', label: '填寫人', col: '填寫人', options: ['本人', '家屬'], req: true }
      ] },
      { title: '滿意度（1 分到 5 分，5 分最滿意）', numbered: true, fields: [
        { k: 'q1', type: 'likert', label: '檢查前等待時間', col: '檢查前等待', req: true, num: true },
        { k: 'q2', type: 'likert', label: '檢查後等待時間', col: '檢查後等待', req: true, num: true },
        { k: 'q3', type: 'likert', label: '麻醉解釋清楚程度', col: '麻醉解釋', req: true, num: true },
        { k: 'q4', type: 'likert', label: '整體流程滿意程度', col: '整體流程', req: true, num: true },
        { k: 'q5', type: 'likert', label: '醒來後舒適程度', col: '醒來舒適', req: true, num: true },
        { k: 'q6', type: 'likert', label: '隱私保護程度', col: '隱私保護', req: true, num: true },
        { k: 'q7', type: 'likert', label: '與之前腸胃鏡經驗相比，滿意程度', col: '與之前相比', req: true, num: true, na: '這是第一次做腸胃鏡', naValue: '第一次' }
      ] },
      { title: '推薦意願', fields: [
        { k: 'nps', type: 'scale', label: '您是否願意推薦親友來本院做麻醉腸胃鏡？（0 到 10 分）', col: '推薦親友', req: true, num: true,
          anchors: ['0 分＝完全不會推薦', '10 分＝非常願意推薦'] }
      ] },
      { title: '檢查結束後是否有任何不適？（可複選）', fields: [
        { k: 'discomfort', type: 'multi', label: '', col: '不適', req: true, reqUnless: 'discomfortOther', exclusive: '沒有不適',
          options: ['沒有不適', '頭暈', '噁心／嘔吐', '喉嚨痛', '腹脹／腹痛', '打針部位疼痛', '檢查中有記憶或感覺'] },
        { k: 'discomfortOther', type: 'text', label: '其他不適（請說明）', col: '其他不適' }
      ] },
      { title: '其他意見', fields: [
        { k: 'comment', type: 'textarea', label: '', col: '其他意見', placeholder: '任何建議都歡迎告訴我們' }
      ] }
    ],
    finish: [
      { k: 'leave', type: 'time', label: '可離開恢復室時間', col: '可離開恢復室', req: true, nowBtn: true }
    ],
    derive: function (r) { r.stay = window.minutesBetween(r.arrive, r.leave); },
    derived: [{ k: 'stay', col: '恢復室停留(分)', num: true }],
    flags: [
      { k: 'q3', lte: 2, label: '麻醉解釋 2 分以下' },
      { k: 'q4', lte: 2, label: '整體流程 2 分以下' },
      { k: 'q5', lte: 2, label: '醒來舒適 2 分以下' },
      { k: 'q6', lte: 2, label: '隱私保護 2 分以下' },
      { k: 'q7', lte: 2, label: '與之前相比 2 分以下' },
      { k: 'discomfort', has: '檢查中有記憶或感覺', label: '檢查中有記憶或感覺' }
    ],
    follow: {
      sample: 0.1,
      fields: [
        { k: 'mrn', type: 'text', label: '病歷號', col: '病歷號', req: true, sensitive: true, numeric: true },
        { k: 'followNote', type: 'text', label: '備註（病人當下狀況、已做的處置）', col: '追蹤備註' }
      ]
    }
  }
];
