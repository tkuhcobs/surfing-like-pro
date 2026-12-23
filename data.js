// 路線與技能。順序就是學習順序；等級只會往上走。
const LEVELS = ['新手', '初階', '中階', '進階', '專業'];
const ROUTES = [
  { id: 'basics', name: '共通基礎', intro: '不管之後選哪種板，都從這裡開始。', skills: [
    ['safety', '安全與離岸流', 'Safety', 0], ['etiquette', '浪權禮儀', 'Etiquette', 0],
    ['gear', '選板與裝備', 'Gear', 0], ['reading', '看浪', 'Reading waves', 0],
    ['paddling', '趴板划水', 'Paddling', 0], ['getting-out', '越浪', 'Getting out', 0],
    ['whitewater', '白浪起乘', 'Pop-up', 0], ['stance', '站姿與直線滑行', 'Stance', 0] ] },
  { id: 'shortboard', name: '短板', size: "約 5'6\" 到 6'6\"", rate: [5, 2, 2], intro: '從鑽過浪開始，一路到離開浪面。', skills: [
    ['duck-dive', '鴨潛', 'Duck dive', 1], ['green-wave', '綠浪起乘', 'Green wave', 1],
    ['trim', '沿浪壁滑行', 'Trimming', 1], ['speed', '加速', 'Pumping', 2],
    ['bottom-turn', '浪底轉向', 'Bottom turn', 2], ['top-turn', '浪頂轉向', 'Top turn', 2],
    ['cutback', 'Cutback', '切回轉向', 2], ['snap', 'Snap', '浪頂急轉', 3],
    ['floater', 'Floater', '浪頂漂滑', 3], ['barrel', '管浪', 'Barrel', 3],
    ['air', '空中動作', 'Air', 4], ['air-rotation', '空中旋轉', 'Air reverse', 4] ] },
  { id: 'midlength', name: '中尺寸', size: "約 6'6\" 到 8'", rate: [3, 4, 4], intro: '用板緣畫線，把速度留在弧線裡。', skills: [
    ['getting-out', '越浪方式', 'Getting out', 1], ['early-entry', '提早抓浪', 'Early entry', 1],
    ['trim', 'Trim', '貼浪滑行', 1], ['bottom-turn', '弧線浪底轉向', 'Bottom turn', 2],
    ['carving', 'Carving', '壓板緣轉向', 2], ['roundhouse', 'Roundhouse cutback', '大弧線切回', 3],
    ['high-low', '高低線控速', 'High and low line', 3], ['barrel', '管浪', 'Barrel', 3] ] },
  { id: 'longboard', name: '長板', size: "9' 以上", rate: [2, 5, 5], intro: '從穩穩抓浪，到把腳趾掛在板頭。', skills: [
    ['turtle-roll', '烏龜翻', 'Turtle roll', 1], ['early-entry', '提早抓浪', 'Early entry', 1],
    ['angled-takeoff', '斜向起乘', 'Angled takeoff', 1], ['trim', 'Trim', '貼浪滑行', 1],
    ['stall', '減速', 'Stall', 2], ['drop-knee', 'Drop-knee', '跪姿轉向', 3],
    ['cross-step', '交叉步', 'Cross step', 3], ['hang-five', 'Hang five', '五趾掛板頭', 3],
    ['hang-ten', 'Hang ten', '十趾掛板頭', 4], ['hang-heels', 'Hang heels', '腳跟掛板頭', 4] ] },
].map(r => ({ ...r, skills: r.skills.map(([id, zh, en, level]) => ({ id: `${r.id}-${id}`, zh, en, level })) }));
const CONTENT = new Set(ROUTES.flatMap(r => r.skills.map(s => s.id))); // 有詳細文字、影片和出處（content/<id>.json）的技巧
