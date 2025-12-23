// 先暴露一个全局标记，用于调试
window._gameLoading = true;
window._gameReady = false;

// ============================================
// 自定义弹窗函数（替代 confirm 和 alert）
// ============================================

// 自定义确认弹窗（带确认和取消按钮）
window.showConfirm = function(message, onConfirm, onCancel) {
    var dialog = document.getElementById('custom-dialog');
    var msgEl = document.getElementById('dialog-message');
    var confirmBtn = document.getElementById('dialog-confirm');
    var cancelBtn = document.getElementById('dialog-cancel');
    
    if (!dialog || !msgEl) {
        // 如果弹窗元素不存在，降级使用原生 confirm
        if (confirm(message)) {
            onConfirm && onConfirm();
        } else {
            onCancel && onCancel();
        }
        return;
    }
    
    msgEl.textContent = message;
    dialog.classList.add('show');
    
    // 移除旧的事件监听器
    var newConfirmBtn = confirmBtn.cloneNode(true);
    var newCancelBtn = cancelBtn.cloneNode(true);
    confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);
    cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
    
    newConfirmBtn.addEventListener('click', function() {
        dialog.classList.remove('show');
        onConfirm && onConfirm();
    });
    
    newCancelBtn.addEventListener('click', function() {
        dialog.classList.remove('show');
        onCancel && onCancel();
    });
};

// 自定义提示弹窗（只有确认按钮）
window.showAlert = function(message, onConfirm) {
    var dialog = document.getElementById('custom-alert');
    var msgEl = document.getElementById('alert-message');
    var confirmBtn = document.getElementById('alert-confirm');
    
    if (!dialog || !msgEl) {
        // 如果弹窗元素不存在，降级使用原生 alert
        alert(message);
        onConfirm && onConfirm();
        return;
    }
    
    msgEl.textContent = message;
    dialog.classList.add('show');
    
    // 移除旧的事件监听器
    var newConfirmBtn = confirmBtn.cloneNode(true);
    confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);
    
    newConfirmBtn.addEventListener('click', function() {
        dialog.classList.remove('show');
        onConfirm && onConfirm();
    });
};

// 自定义输入弹窗（用于存档命名）
window.showPrompt = function(message, defaultValue, onConfirm, onCancel) {
    var dialog = document.getElementById('custom-prompt');
    var msgEl = document.getElementById('prompt-message');
    var inputEl = document.getElementById('prompt-input');
    var confirmBtn = document.getElementById('prompt-confirm');
    var cancelBtn = document.getElementById('prompt-cancel');
    
    if (!dialog || !msgEl || !inputEl) {
        // 如果弹窗元素不存在，降级使用原生 prompt
        var result = prompt(message, defaultValue || '');
        if (result !== null) {
            onConfirm && onConfirm(result);
        } else {
            onCancel && onCancel();
        }
        return;
    }
    
    msgEl.textContent = message;
    inputEl.value = defaultValue || '';
    dialog.classList.add('show');
    
    // 聚焦输入框
    setTimeout(function() {
        inputEl.focus();
    }, 100);
    
    // 移除旧的事件监听器
    var newConfirmBtn = confirmBtn.cloneNode(true);
    var newCancelBtn = cancelBtn.cloneNode(true);
    confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);
    cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
    
    newConfirmBtn.addEventListener('click', function() {
        dialog.classList.remove('show');
        onConfirm && onConfirm(inputEl.value);
    });
    
    newCancelBtn.addEventListener('click', function() {
        dialog.classList.remove('show');
        onCancel && onCancel();
    });
    
    // 回车确认
    inputEl.onkeydown = function(e) {
        if (e.key === 'Enter') {
            dialog.classList.remove('show');
            onConfirm && onConfirm(inputEl.value);
        }
    };
};

// 预先定义全局函数（稍后会被实际函数替换）
window.startNewGame = function() {
    if (window._actualStartNewGame) {
        window._actualStartNewGame();
    } else {
        showAlert('游戏正在加载中，请稍候...');
    }
};

window.continueFromSave = function() {
    if (window._actualContinueFromSave) {
        window._actualContinueFromSave();
    } else {
        showAlert('游戏正在加载中，请稍候...');
    }
};

window.openChapterModal = function() {
    if (window._actualOpenChapterModal) {
        window._actualOpenChapterModal();
    } else {
        showAlert('游戏正在加载中，请稍候...');
    }
};

window.openSettingsModal = function() {
    if (window._actualOpenSettingsModal) {
        window._actualOpenSettingsModal();
    } else {
        showAlert('游戏正在加载中，请稍候...');
    }
};

(function(storyContent) {
    try {
    // Create ink story from the content using inkjs
    var story;
    try {
        story = new inkjs.Story(storyContent);
        console.log('Ink story created successfully');
    } catch(e) {
        console.error('Ink story creation failed:', e);
        showAlert('故事加载失败，请检查 krss.js 文件是否正确导出。\n\n错误信息: ' + e.message);
        window._gameLoading = false;
        window._gameError = e.message;
        return;
    }

    var savePoint = "";
    var MAX_SAVE_SLOTS = 20;
    var AUTO_SAVE_SLOT = 'auto'; // 自动存档专用槽位

    let savedTheme;
    let globalTagTheme;

    // 自动存档指示器
    function showAutoSaveIndicator() {
        // 移除已存在的指示器
        var existing = document.querySelector('.auto-save-indicator');
        if (existing) existing.remove();

        var indicator = document.createElement('div');
        indicator.className = 'auto-save-indicator';
        indicator.innerHTML = '<div class="auto-save-spinner"></div><span>' + (i18n[currentLang].autoSaving || '自动存档中...') + '</span>';
        
        // 添加到顶部信息栏右侧，和location bar齐平
        var topInfoBar = document.querySelector('.top-info-bar');
        if (topInfoBar) {
            topInfoBar.appendChild(indicator);
        } else {
            document.body.appendChild(indicator);
        }

        // 显示动画
        setTimeout(function() {
            indicator.classList.add('show');
        }, 10);

        // 2秒后隐藏并移除
        setTimeout(function() {
            indicator.classList.remove('show');
            indicator.classList.add('hide');
            setTimeout(function() {
                indicator.remove();
            }, 500);
        }, 1500);
    }

    // 自动存档函数
    function autoSave() {
        try {
            var saves = getAllSaves();
            saves[AUTO_SAVE_SLOT] = {
                state: savePoint,
                date: new Date().toLocaleString('zh-CN'),
                timestamp: Date.now(),
                knot: currentKnot,
                variables: getAllVariables(),
                location: document.getElementById('location-text') ? 
                          document.getElementById('location-text').textContent : '',
                isAutoSave: true
            };
            window.localStorage.setItem('save-slots', JSON.stringify(saves));
            showAutoSaveIndicator();
            console.log('Auto-saved at:', currentKnot || 'unknown location');
            return true;
        } catch(e) {
            console.error('Auto-save failed:', e);
            return false;
        }
    }

    // -----------------------------------
    // 跨周目选择历史记录
    // -----------------------------------
    var CHOICE_HISTORY_KEY = 'choice-history';
    
    // 获取所有选择历史
    function getChoiceHistory() {
        try {
            var history = window.localStorage.getItem(CHOICE_HISTORY_KEY);
            return history ? JSON.parse(history) : {};
        } catch(e) {
            console.error('Failed to load choice history:', e);
            return {};
        }
    }
    
    // 记录选择（基于当前章节 + 选项文本生成唯一标识）
    function recordChoice(choiceText) {
        try {
            var history = getChoiceHistory();
            // 使用当前章节（knot）+ 选项文本作为唯一标识
            var choiceKey = (currentKnot || 'unknown') + '|' + choiceText;
            history[choiceKey] = {
                text: choiceText,
                knot: currentKnot,
                timestamp: Date.now(),
                count: (history[choiceKey] ? history[choiceKey].count : 0) + 1
            };
            window.localStorage.setItem(CHOICE_HISTORY_KEY, JSON.stringify(history));
            console.log('Recorded choice:', choiceKey);
        } catch(e) {
            console.error('Failed to record choice:', e);
        }
    }
    
    // 检查选项是否被选过
    function wasChoiceSelected(choiceText) {
        var history = getChoiceHistory();
        var choiceKey = (currentKnot || 'unknown') + '|' + choiceText;
        return !!history[choiceKey];
    }
    
    // 清除选择历史（可选功能）
    function clearChoiceHistory() {
        window.localStorage.removeItem(CHOICE_HISTORY_KEY);
        console.log('Choice history cleared');
    }

    // 多语言配置（必须在 setupModals 之前定义）
    var currentLang = 'zh';
    var i18n = {
        zh: {
            startGame: '开始游戏',
            continueGame: '继续游戏',
            chapterSelect: '章节选择',
            back: '返回',
            history: '历史',
            settings: '设置',
            sound: '音量',
            on: '开',
            off: '关',
            volume: '音量大小',
            theme: '主题',
            language: '语言',
            credits: '制作信息',
            langNote: '※ 目前只有中文，故事内容暂时不能显示其他语言，请等待更新',
            clearCache: '清除缓存',
            clearCacheBtn: '清除',
            clearCacheHint: '清除所有存档和设置数据',
            clearCacheNote: '※ 如果页面不显示文本，请点击清除缓存',
            restart: '重开',
            chapter: '章节',
            save: '存档',
            items: '物品',
            relations: '关系',
            endings: '结局',
            guide: '攻略',
            tabSave: '存档',
            tabLoad: '读档',
            tabItems: '物品',
            tabMainEvidence: '主要证据',
            tabOtherEvidence: '其他证据',
            tabMainChars: '主要角色',
            tabSideChars: '次要角色',
            tabMainEndings: '主线',
            tabWilson: 'Wilson',
            tabVezalius: 'Vezalius',
            tabClaude: 'Claude',
            tabKrisis: 'Krisis',
            tabKrisisis: 'Krisisis',
            cancel: '取消',
            confirm: '确认',
            autoSaving: '自动存档中...'
        },
        en: {
            startGame: 'New Game',
            continueGame: 'Continue',
            chapterSelect: 'Chapters',
            back: 'Back',
            history: 'History',
            settings: 'Settings',
            sound: 'Sound',
            on: 'ON',
            off: 'OFF',
            volume: 'Volume',
            theme: 'Theme',
            language: 'Language',
            credits: 'Credits',
            langNote: '※ Currently only Chinese is available.',
            clearCache: 'Clear Cache',
            clearCacheBtn: 'Clear',
            clearCacheHint: 'Clear all save data and settings',
            clearCacheNote: '※ If the page does not display text, please click Clear Cache',
            restart: 'Restart',
            chapter: 'Chapter',
            save: 'Save',
            items: 'Items',
            relations: 'Relations',
            endings: 'Endings',
            guide: 'Guide',
            tabSave: 'Save',
            tabLoad: 'Load',
            tabItems: 'Items',
            tabMainEvidence: 'Key Evidence',
            tabOtherEvidence: 'Other Evidence',
            tabMainChars: 'Main',
            tabSideChars: 'Side',
            tabMainEndings: 'Main',
            tabWilson: 'Wilson',
            tabVezalius: 'Vezalius',
            tabClaude: 'Claude',
            tabKrisis: 'Krisis',
            tabKrisisis: 'Krisisis',
            cancel: 'Cancel',
            confirm: 'Confirm',
            autoSaving: 'Auto-saving...'
        },
        ja: {
            startGame: 'ゲーム開始',
            continueGame: 'つづきから',
            chapterSelect: '章選択',
            back: '戻る',
            history: '履歴',
            settings: '設定',
            sound: '音声',
            on: '入',
            off: '切',
            volume: '音量調整',
            theme: '画面色',
            language: '言語',
            credits: '制作情報',
            langNote: '※ 現在は中国語のみ対応。',
            clearCache: '削除',
            clearCacheBtn: '削除',
            clearCacheHint: '全保存資料と設定を削除',
            clearCacheNote: '※ ページにテキストが表示されない場合は、削除をクリックしてください',
            restart: '重置',
            chapter: '章節',
            save: '儲存',
            items: 'アイテム',
            relations: 'キャラ',
            endings: 'エンド',
            guide: '攻略',
            tabSave: '儲存',
            tabLoad: '讀取',
            tabItems: 'アイテム',
            tabMainEvidence: '重要証拠',
            tabOtherEvidence: '其他証拠',
            tabMainChars: '可攻略',
            tabSideChars: '不可攻略',
            tabMainEndings: '主線',
            tabWilson: 'ウィルソン',
            tabVezalius: 'ヴェザリウス',
            tabClaude: 'クロード',
            tabKrisis: 'Krisis',
            tabKrisisis: 'Krisisis',
            cancel: 'キャンセル',
            confirm: '確認',
            autoSaving: '自動保存中...'
        }
    };

    // ============================================
    // 人物配置 - 在这里修改人物信息
    // ============================================
    
    // 主要角色（有好感度/信任度）
    var mainCharacters = [
        {
            name: 'Wilson',
            desc: '刑警，你可靠的狐狸搭档',
            unlockVar: 'WILSON_UNLOCKED',
            loveVar: 'WILSON_LOVE',
            trustVar: 'WILSON_TRUST',
            hasLove: true,
            hasTrust: true
        },
        {
            name: 'Vezalius',
            desc: '待填写简介',
            unlockVar: 'VEZALIUS_UNLOCKED',
            loveVar: 'VEZALIUS_LOVE',
            trustVar: 'VEZALIUS_TRUST',
            hasLove: true,
            hasTrust: true
        },
        {
            name: 'Claude',
            desc: '待填写简介',
            unlockVar: 'CLAUDE_UNLOCKED',
            loveVar: 'CLAUDE_LOVE',
            trustVar: 'CLAUDE_TRUST',
            hasLove: true,
            hasTrust: true
        },
        {
            name: 'Lia',
            desc: '待填写简介',
            unlockVar: 'LIA_UNLOCKED',
            loveVar: 'LIA_LOVE',
            trustVar: null,
            hasLove: true,
            hasTrust: false  // Lia只有好感度，没有信任度
        }
    ];

    // 次要角色（只有简介，没有好感度）
    var sideCharacters = [
        { name: 'Elira', desc: '酒吧老板，非常漂亮的龙族', unlockVar: 'ELIRA_UNLOCKED' },
        { name: 'Enna', desc: '待填写简介', unlockVar: 'ENNA_UNLOCKED' },
        { name: 'Petra', desc: '待填写简介', unlockVar: 'PETRA_UNLOCKED' },
        { name: 'Millie', desc: '待填写简介', unlockVar: 'MILLIE_UNLOCKED' },
        { name: 'Shu', desc: '待填写简介', unlockVar: 'SHU_UNLOCKED' },
        { name: 'Luca', desc: '待填写简介', unlockVar: 'LUCA_UNLOCKED' },
        { name: 'Vox', desc: '待填写简介', unlockVar: 'VOX_UNLOCKED' },
        { name: 'Uki', desc: '待填写简介', unlockVar: 'UKI_UNLOCKED' },
        { name: 'Sonny', desc: '待填写简介', unlockVar: 'SONNY_UNLOCKED' },
        { name: 'Alban', desc: '待填写简介', unlockVar: 'ALBAN_UNLOCKED' },
        { name: 'Kaelix', desc: '待填写简介', unlockVar: 'KAELIX_UNLOCKED' },
        { name: 'Zeal', desc: '待填写简介', unlockVar: 'ZEAL_UNLOCKED' },
        { name: 'Freodore', desc: '待填写简介', unlockVar: 'FREODORE_UNLOCKED' },
        { name: 'Seible', desc: '待填写简介', unlockVar: 'SEIBLE_UNLOCKED' }
    ];

    // ============================================
    // 物品配置
    // ============================================
    var items = [
        { name: '雇佣兵狗牌', desc: 'Wilson在当雇佣兵时的身份证明，现在他给了你', unlockVar: 'ITEM_DOGTAG' },
        { name: '物品2', desc: '物品2的描述', unlockVar: 'ITEM_2' },
        { name: '物品3', desc: '物品3的描述', unlockVar: 'ITEM_3' },
        { name: '物品4', desc: '物品4的描述', unlockVar: 'ITEM_4' },
        { name: '物品5', desc: '物品5的描述', unlockVar: 'ITEM_5' },
        { name: '物品6', desc: '物品6的描述', unlockVar: 'ITEM_6' },
        { name: '物品7', desc: '物品7的描述', unlockVar: 'ITEM_7' },
        { name: '物品8', desc: '物品8的描述', unlockVar: 'ITEM_8' }
    ];

    // ============================================
    // 证据配置
    // ============================================
    var mainEvidence = [
        { name: '主要证据1', desc: '主要证据1的描述', unlockVar: 'EVIDENCE_MAIN_1' },
        { name: '主要证据2', desc: '主要证据2的描述', unlockVar: 'EVIDENCE_MAIN_2' },
        { name: '主要证据3', desc: '主要证据3的描述', unlockVar: 'EVIDENCE_MAIN_3' },
        { name: '主要证据4', desc: '主要证据4的描述', unlockVar: 'EVIDENCE_MAIN_4' }
    ];

    var otherEvidence = [
        { name: '其他证据1', desc: '其他证据1的描述', unlockVar: 'EVIDENCE_OTHER_1' },
        { name: '其他证据2', desc: '其他证据2的描述', unlockVar: 'EVIDENCE_OTHER_2' },
        { name: '其他证据3', desc: '其他证据3的描述', unlockVar: 'EVIDENCE_OTHER_3' },
        { name: '其他证据4', desc: '其他证据4的描述', unlockVar: 'EVIDENCE_OTHER_4' },
        { name: '其他证据5', desc: '其他证据5的描述', unlockVar: 'EVIDENCE_OTHER_5' },
        { name: '其他证据6', desc: '其他证据6的描述', unlockVar: 'EVIDENCE_OTHER_6' }
    ];

    // ============================================
    // 结局配置
    // ============================================
    
    // 主线剧情结局
    var mainEndings = [
        { name: '好结局', unlockVar: 'END_MAIN_GOOD', type: 'good', summary: '这里填写好结局的梗概...' },
        { name: '普通结局', unlockVar: 'END_MAIN_NORMAL', type: 'normal', summary: '这里填写普通结局的梗概...' },
        { name: '坏结局', unlockVar: 'END_MAIN_BAD', type: 'bad', summary: '这里填写坏结局的梗概...' }
    ];

    // Wilson线结局
    var wilsonEndings = [
        { name: '恋爱结局', unlockVar: 'END_WILSON_LOVE', type: 'love', summary: '这里填写Wilson恋爱结局的梗概...' },
        { name: '友情结局', unlockVar: 'END_WILSON_FRIEND', type: 'friend', summary: '这里填写Wilson友情结局的梗概...' },
        { name: '普通结局', unlockVar: 'END_WILSON_NORMAL', type: 'normal', summary: '这里填写Wilson普通结局的梗概...' },
        { name: '坏结局', unlockVar: 'END_WILSON_BAD', type: 'bad', summary: '这里填写Wilson坏结局的梗概...' }
    ];

    // Claude线结局
    var claudeEndings = [
        { name: '恋爱结局', unlockVar: 'END_CLAUDE_LOVE', type: 'love', summary: '这里填写Claude恋爱结局的梗概...' },
        { name: '友情结局', unlockVar: 'END_CLAUDE_FRIEND', type: 'friend', summary: '这里填写Claude友情结局的梗概...' },
        { name: '普通结局', unlockVar: 'END_CLAUDE_NORMAL', type: 'normal', summary: '这里填写Claude普通结局的梗概...' },
        { name: '坏结局', unlockVar: 'END_CLAUDE_BAD', type: 'bad', summary: '这里填写Claude坏结局的梗概...' }
    ];

    // Vezalius线结局
    var vezaliusEndings = [
        { name: '恋爱结局', unlockVar: 'END_VEZALIUS_LOVE', type: 'love', summary: '这里填写Vezalius恋爱结局的梗概...' },
        { name: '友情结局', unlockVar: 'END_VEZALIUS_FRIEND', type: 'friend', summary: '这里填写Vezalius友情结局的梗概...' },
        { name: '普通结局', unlockVar: 'END_VEZALIUS_NORMAL', type: 'normal', summary: '这里填写Vezalius普通结局的梗概...' },
        { name: '坏结局', unlockVar: 'END_VEZALIUS_BAD', type: 'bad', summary: '这里填写Vezalius坏结局的梗概...' }
    ];

    // Krisis线结局
    var krisisEndings = [
        { name: '恋爱结局', unlockVar: 'END_KRISIS_LOVE', type: 'love', summary: '这里填写Krisis恋爱结局的梗概...' },
        { name: '友情结局', unlockVar: 'END_KRISIS_FRIEND', type: 'friend', summary: '这里填写Krisis友情结局的梗概...' },
        { name: '坏结局', unlockVar: 'END_KRISIS_BAD', type: 'bad', summary: '这里填写Krisis坏结局的梗概...' }
    ];

    // Krisisis线结局
    var krisisisEndings = [
        { name: '恋爱结局', unlockVar: 'END_KRISISIS_LOVE', type: 'love', summary: '这里填写Krisisis恋爱结局的梗概...' },
        { name: '友情结局', unlockVar: 'END_KRISISIS_FRIEND', type: 'friend', summary: '这里填写Krisisis友情结局的梗概...' },
        { name: '坏结局', unlockVar: 'END_KRISISIS_BAD', type: 'bad', summary: '这里填写Krisisis坏结局的梗概...' }
    ];

    // ============================================
    // 章节配置
    // ============================================
    var chapters = [
        { name: '序章', knot: 'PROLOGUE', icon: '📖' },
        { name: '第一章', knot: 'CHAPTER_1', icon: '1️⃣' },
        { name: '第二章', knot: 'CHAPTER_2', icon: '2️⃣' },
        { name: '第三章', knot: 'CHAPTER_3', icon: '3️⃣' },
        { name: '第四章', knot: 'CHAPTER_4', icon: '4️⃣' },
        { name: '第五章', knot: 'CHAPTER_5', icon: '5️⃣' },
        { name: '第六章', knot: 'CHAPTER_6', icon: '6️⃣' },
        { name: '终章', knot: 'FINAL_CHAPTER', icon: '🏁' }
    ];

    // ============================================

    // Global tags
    var globalTags = story.globalTags;
    if( globalTags ) {
        for(var i=0; i<story.globalTags.length; i++) {
            var globalTag = story.globalTags[i];
            var splitTag = splitPropertyTag(globalTag);

            if( splitTag && splitTag.property == "theme" ) {
                globalTagTheme = splitTag.val;
            }
            else if( splitTag && splitTag.property == "author" ) {
                var byline = document.querySelector('.byline');
                byline.innerHTML = "by "+splitTag.val;
            }
        }
    }

    var storyContainer = document.querySelector('#story');
    var choicesContainer = document.querySelector('#choices-area');
    var storyArea = document.querySelector('#story-area');
    var outerScrollContainer = document.querySelector('.outerContainer') || storyArea;

    // 检查关键元素是否存在
    if (!storyContainer) {
        showAlert('错误：找不到 #story 元素！');
        return;
    }

    // =========== 初始化函数定义（必须在调用前定义） ===========
    
    // 清除所有缓存数据
    function clearAllCache() {
        try {
            localStorage.clear();
            console.log('Cache cleared');
        } catch(e) {
            console.error('Failed to clear cache:', e);
        }
    }
    
    // 验证存档数据，如果损坏则清除
    function validateSavedData() {
        try {
            var saves = localStorage.getItem('save-slots');
            if (saves) {
                var parsed = JSON.parse(saves);
                for (var key in parsed) {
                    if (parsed[key] && parsed[key].state) {
                        JSON.parse(parsed[key].state);
                    }
                }
            }
        } catch(e) {
            console.warn('Corrupted save data detected, clearing:', e);
            clearAllCache();
            return false;
        }
        return true;
    }

    // =========== 初始化顺序很重要 ===========
    
    // 0. 验证并清理可能损坏的存档数据
    validateSavedData();
    
    // 1. 初始化主题（默认浅色）
    initTheme();
    
    // 2. 设置按钮事件
    setupButtons();
    
    // 3. 设置弹窗事件
    setupModals();

    // 4. 保存初始状态
    savePoint = story.state.toJson();

    // 5. 不再自动调用 continueStory，等待用户从开始页面点击
    // 开始页面会在脚本末尾通过 initTitleScreen() 初始化并显示

    // 初始化主题函数
    function initTheme() {
        // 首先移除 dark 类（确保默认浅色）
        document.body.classList.remove('dark');
        
        // 然后检查是否有保存的深色主题设置
        try { 
            var savedTheme = localStorage.getItem('theme'); 
            if (savedTheme === 'dark') {
                document.body.classList.add('dark');
            }
        } catch (e) {
            // localStorage 不可用，使用默认浅色
        }
    }

    // 标记是否跳过预警页面（从预警页面点击开始后使用）
    var skipWarningPage = false;

    // Main story processing function
    function continueStory(firstTime) {
        // 确保 storyContainer 存在
        if (!storyContainer) {
            storyContainer = document.querySelector('#story');
        }
        
        if (!storyContainer) {
            console.error('Error: storyContainer not found!');
            return;
        }

        // 检查是否是序章开始
        if (firstTime && !skipWarningPage) {
            // 临时读取故事内容，检查是否有"已了解"选项
            var tempState = story.state.toJson();
            while(story.canContinue) {
                story.Continue();
            }
            var hasStartChoice = story.currentChoices.some(function(c) {
                return c.text.trim() === '已了解';
            });
            
            if (hasStartChoice) {
                // 如果是新游戏，显示美化的游戏须知页面
                if (isNewGame) {
                    // 恢复状态
                    story.state.LoadJson(tempState);
                    isNewGame = false;
                    // 显示美化的游戏须知
                    renderGameNotice();
                    return;
                } else {
                    // 继续游戏或读档，直接跳过前言
                    var startChoice = story.currentChoices.find(function(c) {
                        return c.text.trim() === '已了解';
                    });
                    story.ChooseChoiceIndex(startChoice.index);
                    savePoint = story.state.toJson();
                    skipWarningPage = true;
                }
            } else {
                // 恢复状态
                story.state.LoadJson(tempState);
            }
        }
        
        // 重置标志
        skipWarningPage = false;

        var paragraphIndex = 0;
        var delay = 0.0;
        var previousBottomEdge = firstTime ? 0 : contentBottomEdgeY();

        while(story.canContinue) {
            var paragraphText = story.Continue();
            var tags = story.currentTags;

            var customClasses = [];
            for(var i=0; i<tags.length; i++) {
                var tag = tags[i];
                var splitTag = splitPropertyTag(tag);
                
                // 转换 property 为大写（如果存在）
                if (splitTag && splitTag.property) {
                    splitTag.property = splitTag.property.toUpperCase();
                }

                // 先检测手机消息标签（优先处理）
                var phoneResult = parsePhoneTag(tag);
                if (phoneResult) {
                    // 内嵌模式结束，添加手机界面到故事容器
                    if (phoneResult.type === 'phone_inline_end' && phoneResult.screen) {
                        storyContainer.appendChild(phoneResult.screen);
                        showAfter(delay, phoneResult.screen);
                        delay += 500;
                    }
                    // 带按钮的手机界面 - 显示按钮后暂停，等关闭手机后再继续
                    else if (phoneResult.type === 'phone_with_button' && phoneResult.screen) {
                        var phoneBtn = createPhoneButton(phoneResult.buttonText, phoneResult.screen, phoneResult.isInline);
                        storyContainer.appendChild(phoneBtn);
                        showAfter(delay, phoneBtn);
                        // 暂停故事，等待手机关闭后再继续
                        return;
                    }
                    // 内嵌模式开始（无按钮），直接显示
                    else if ((phoneResult.type === 'phone_inline' || phoneResult.type === 'group_inline') && phoneResult.screen) {
                        storyContainer.appendChild(phoneResult.screen);
                        showAfter(delay, phoneResult.screen);
                        delay += 500;
                    }
                    continue; // 手机标签已处理，跳过后续
                }

                // 如果不是带冒号的标签，检查特殊标签
                if (!splitTag || !splitTag.property) {
                    // 检查 CLEAR 和 RESTART
                    if( tag.toUpperCase() == "CLEAR" || tag.toUpperCase() == "RESTART" ) {
                        removeAll("p");
                        removeAll("img");
                        setVisible(".header", false);
                        if( tag.toUpperCase() == "RESTART" ) {
                            restart();
                            return;
                        }
                    }
                    // 隐藏时间地点栏: # HIDE_LOCATION
                    else if( tag.toUpperCase() === "HIDE_LOCATION" ) {
                        hideLocationBar();
                    }
                    // 显示时间地点栏: # SHOW_LOCATION
                    else if( tag.toUpperCase() === "SHOW_LOCATION" ) {
                        showLocationBar();
                    }
                    // 停止 BGM: # STOP_BGM
                    else if( tag.toUpperCase() === "STOP_BGM" ) {
                        stopBGM();
                    }
                    // 暂停 BGM: # PAUSE_BGM
                    else if( tag.toUpperCase() === "PAUSE_BGM" ) {
                        pauseBGM();
                    }
                    // 恢复 BGM: # RESUME_BGM
                    else if( tag.toUpperCase() === "RESUME_BGM" ) {
                        resumeBGM();
                    }
                    continue; // 跳过后续处理
                }

                if( splitTag && splitTag.property == "AUDIO" ) {
                  if('audio' in this) {
                    this.audio.pause();
                    this.audio.removeAttribute('src');
                    this.audio.load();
                  }
                  this.audio = new Audio(splitTag.val);
                  this.audio.play();
                }
                else if( splitTag && splitTag.property == "AUDIOLOOP" ) {
                  if('audioLoop' in this) {
                    this.audioLoop.pause();
                    this.audioLoop.removeAttribute('src');
                    this.audioLoop.load();
                  }
                  this.audioLoop = new Audio(splitTag.val);
                  this.audioLoop.play();
                  this.audioLoop.loop = true;
                }

                if( splitTag && splitTag.property == "IMAGE" ) {
                    var imageElement = document.createElement('img');
                    imageElement.src = splitTag.val;
                    storyContainer.appendChild(imageElement);
                    imageElement.onload = () => { scrollDown(previousBottomEdge) }
                    showAfter(delay, imageElement);
                    delay += 200.0;
                }
                else if( splitTag && splitTag.property == "LINK" ) {
                    window.location.href = splitTag.val;
                }
                else if( splitTag && splitTag.property == "LINKOPEN" ) {
                    window.open(splitTag.val);
                }
                else if( splitTag && splitTag.property == "BACKGROUND" ) {
                    outerScrollContainer.style.backgroundImage = 'url('+splitTag.val+')';
                }
                else if( splitTag && splitTag.property == "CLASS" ) {
                    customClasses.push(splitTag.val);
                }
                // 检测数值变化标签
                else if( splitTag && splitTag.property == "STAT" ) {
                    parseStatTag(tag);
                }
                // 检测时间地点标签: # LOCATION: DAY1 周四 公寓 早上7:17
                else if( splitTag && splitTag.property == "LOCATION" ) {
                    updateLocationBar(splitTag.val);
                }
                // 章节标记（用于智能存档）: # KNOT: VANTA_ROOM
                // 遇到此标签时自动存档
                else if( splitTag && splitTag.property == "KNOT" ) {
                    currentKnot = splitTag.val.trim();
                    console.log('Current knot:', currentKnot);
                    // 延迟一点执行自动存档，确保状态已更新
                    setTimeout(function() {
                        savePoint = story.state.toJson();
                        autoSave();
                    }, 100);
                }
                // BGM 控制: # BGM: music.mp3
                else if( splitTag && splitTag.property == "BGM" ) {
                    playBGM(splitTag.val);
                }
                // 章节标题动画: # CHAPTER: 序章（黑犬） 或 # CHAPTER: 序章|黑犬
                // 动画播放完后再处理其他标签
                else if( splitTag && splitTag.property == "CHAPTER" ) {
                    var chapterVal = splitTag.val.trim();
                    var chapterTitle = chapterVal;
                    var chapterSubtitle = '';
                    
                    // 支持两种格式：竖线分隔 或 括号包裹副标题
                    // 格式1: 序章|黑犬
                    // 格式2: 序章（黑犬） 或 序章(黑犬)
                    if (chapterVal.indexOf('|') !== -1) {
                        var parts = chapterVal.split('|');
                        chapterTitle = parts[0].trim();
                        chapterSubtitle = parts[1] ? parts[1].trim() : '';
                    } else {
                        // 匹配中文括号或英文括号
                        var bracketMatch = chapterVal.match(/^(.+?)[\(（](.+?)[\)）]$/);
                        if (bracketMatch) {
                            chapterTitle = bracketMatch[1].trim();
                            chapterSubtitle = bracketMatch[2].trim();
                        }
                    }
                    
                    // 收集同一批的其他标签，稍后在动画结束后处理
                    var pendingTags = [];
                    for (var j = i + 1; j < tags.length; j++) {
                        pendingTags.push(tags[j]);
                    }
                    
                    // 保存当前段落文字（如果有的话）
                    var savedParagraphText = paragraphText.trim();
                    var savedCustomClasses = customClasses.slice();
                    
                    // 动画播放完后处理其他标签并继续故事
                    showChapterTitle(chapterTitle, function() {
                        // 动画结束后处理同一批的其他标签（LOCATION, BGM, KNOT 等）
                        for (var k = 0; k < pendingTags.length; k++) {
                            var otherTag = pendingTags[k];
                            var otherSplitTag = splitPropertyTag(otherTag);
                            if (otherSplitTag && otherSplitTag.property) {
                                otherSplitTag.property = otherSplitTag.property.toUpperCase();
                                if (otherSplitTag.property == "LOCATION") {
                                    updateLocationBar(otherSplitTag.val);
                                } else if (otherSplitTag.property == "BGM") {
                                    playBGM(otherSplitTag.val);
                                } else if (otherSplitTag.property == "KNOT") {
                                    currentKnot = otherSplitTag.val.trim();
                                    console.log('Current knot:', currentKnot);
                                    // 触发自动存档
                                    setTimeout(function() {
                                        savePoint = story.state.toJson();
                                        autoSave();
                                    }, 100);
                                }
                            }
                        }
                        
                        // 如果当前段落有文字，先显示它
                        if (savedParagraphText.length > 0) {
                            var paragraphElement = document.createElement('p');
                            paragraphElement.innerHTML = savedParagraphText;
                            for (var c = 0; c < savedCustomClasses.length; c++) {
                                paragraphElement.classList.add(savedCustomClasses[c]);
                            }
                            storyContainer.appendChild(paragraphElement);
                        }
                        
                        continueStory(false);
                    }, chapterSubtitle);
                    // 暂停当前处理，等动画播放完
                    return;
                }
                // 对话气泡: # SAY: 角色名
                else if( splitTag && splitTag.property == "SAY" ) {
                    var speakerName = splitTag.val.trim();
                    // 标记下一段文字为对话
                    customClasses.push('dialogue-bubble');
                    customClasses.push('speaker-' + speakerName.toLowerCase());
                    // 如果是 Vanta，放右边
                    if (speakerName.toLowerCase() === 'vanta') {
                        customClasses.push('dialogue-right');
                    } else {
                        customClasses.push('dialogue-left');
                    }
                    // 保存说话者名字
                    customClasses.push('data-speaker:' + speakerName);
                }
            }
		
            if (paragraphText.trim().length == 0) continue;

            // 检查是否是对话气泡
            var isDialogue = customClasses.some(function(c) { return c === 'dialogue-bubble'; });
            var speakerName = '';
            customClasses = customClasses.filter(function(c) {
                if (c.startsWith('data-speaker:')) {
                    speakerName = c.replace('data-speaker:', '');
                    return false;
                }
                return true;
            });

            var paragraphElement;
            if (isDialogue && speakerName) {
                // 创建对话气泡
                paragraphElement = createDialogueBubble(speakerName, paragraphText, customClasses);
                // 添加到历史记录
                if (typeof addToHistory === 'function') {
                    addToHistory(paragraphText, 'dialogue', speakerName);
                }
            } else {
                // 普通段落
                paragraphElement = document.createElement('p');
                paragraphElement.innerHTML = paragraphText;
                // 添加到历史记录
                if (typeof addToHistory === 'function' && paragraphText.trim()) {
                    addToHistory(paragraphText, 'text');
                }
            }
            
            storyContainer.appendChild(paragraphElement);

            for(var i=0; i<customClasses.length; i++) {
                if (!customClasses[i].startsWith('data-')) {
                    paragraphElement.classList.add(customClasses[i]);
                }
            }

            showAfter(delay, paragraphElement);
            delay += 200.0;
        }

        // 检查是否在手机全屏模式且有等待的手机界面
        var isPhoneWaitMode = pendingPhoneScreen && isPhoneFullscreen;

        // 选项延迟显示 - 等所有文字显示完毕后再显示
        // delay 是当前累计的文字显示时间
        // 进入剧情后：文字显示完后60秒（60000毫秒）
        var choiceBaseDelay = delay + 60000;
        
        // 如果是手机全屏模式，选项显示在手机下方
        if (isPhoneWaitMode && story.currentChoices.length > 0) {
            var phoneChoices = story.currentChoices.map(function(choice, idx) {
                return {
                    text: choice.text,
                    index: choice.index,
                    callback: function() {
                        // 发送消息到手机
                        var sendMatch = choice.text.match(/^(.+?)(?:\s*@(.+))?$/);
                        if (sendMatch) {
                            var msgText = sendMatch[1].trim();
                            var msgTime = sendMatch[2] ? sendMatch[2].trim() : '';
                            addMessageToFullscreenPhone(msgText, 'sent', msgTime, 'Vanta');
                        }
                        
                        // 选择这个选项
                        story.ChooseChoiceIndex(choice.index);
                        savePoint = story.state.toJson();
                        
                        // 继续故事
                        setTimeout(function() {
                            continueStory(true);
                        }, 300);
                    }
                };
            });
            
            // 在手机界面下方显示选项
            showPhoneChoices(phoneChoices);
            return; // 不在主界面显示选项
        }
        
        story.currentChoices.forEach(function(choice, choiceIndex) {
            var choiceTags = choice.tags;
            var customClasses = [];
            var isClickable = true;
            
            for(var i=0; i<choiceTags.length; i++) {
                var choiceTag = choiceTags[i];
                var splitTag = splitPropertyTag(choiceTag);

                if (splitTag && splitTag.property) {
                    splitTag.property = splitTag.property.toUpperCase();
                }

                if(choiceTag.toUpperCase() == "UNCLICKABLE") isClickable = false;
                if( splitTag && splitTag.property == "CLASS" ) customClasses.push(splitTag.val);
                }
            
            var choiceParagraphElement = document.createElement('p');
            choiceParagraphElement.classList.add("choice");
            
            // 检查是否是之前选过的选项（只有完成一周目后才显示）
            var gameCompleted = false;
            try { gameCompleted = story.variablesState.GAME_COMPLETED === 1; } catch(e) {}
            
            if (gameCompleted) {
                var choiceWasSelected = wasChoiceSelected(choice.text);
                if (choiceWasSelected) {
                    choiceParagraphElement.classList.add("previously-selected");
                }
            }

            for(var i=0; i<customClasses.length; i++)
                choiceParagraphElement.classList.add(customClasses[i]);

            if(isClickable){
                // 选项文本（不再添加后面的菱形标记，因为前面已经通过CSS显示了）
                choiceParagraphElement.innerHTML = `<a href='#'>${choice.text}</a>`
            }else{
                choiceParagraphElement.innerHTML = `<span class='unclickable'>${choice.text}</span>`
            }
            
            // 所有选项都在故事区域内（文字下方）
            storyContainer.appendChild(choiceParagraphElement);

            // 选项延迟显示
            var choiceDelay = choiceBaseDelay + (choiceIndex * 200); // 每个选项间隔200ms出现
            showAfter(choiceDelay, choiceParagraphElement);
            
            // 选项出现后不再自动滚动，让用户自己控制
            // setTimeout(function() {
            //     if (storyArea && choiceParagraphElement.offsetTop) {
            //         storyArea.scrollTop = storyArea.scrollHeight;
            //     }
            // }, choiceDelay + 100);

            if(isClickable){
                var choiceAnchorEl = choiceParagraphElement.querySelectorAll("a")[0];
                choiceAnchorEl.addEventListener("click", function(event) {
                    event.preventDefault();
                    storyContainer.style.height = contentBottomEdgeY()+"px";

                    // 获取选项文本
                    var choiceText = this.textContent.trim();
                    
                    // 记录选择（跨周目持久化）
                    recordChoice(choiceText);
                    
                    // 添加到历史记录
                    if (typeof addToHistory === 'function') {
                        addToHistory(choiceText, 'choice');
                    }
                    
                    // 当前选中的选项
                    var clickedChoice = choiceParagraphElement;
                    
                    // 给所有选项添加动画类
                    var allChoices = storyContainer.querySelectorAll('.choice');
                    allChoices.forEach(function(c) {
                        if (c === clickedChoice) {
                            c.classList.add('selected');
                        } else {
                            c.classList.add('not-selected');
                        }
                    });

                    // 检查是否需要显示章节动画
                    var chapterTriggers = {
                        '已了解': { title: '序章', subtitle: '黑犬' },
                        '开始': { title: '序章', subtitle: '黑犬' },
                        // 如果需要其他选项触发章节动画，在这里添加
                        // '进入第一章': { title: '第一章', subtitle: '' },
                    };

                    // 等待动画完成后再继续
                    setTimeout(function() {
                        // 清除所有内容
                        clearAllContent();
                        
                        // 重置滚动位置
                        if (storyArea) {
                            storyArea.scrollTop = 0;
                        }
		storyContainer.style.height = "";

                        if (chapterTriggers[choiceText]) {
                            var chapter = chapterTriggers[choiceText];
                            showChapterTitle(chapter.title, function() {
                                story.ChooseChoiceIndex(choice.index);
                                savePoint = story.state.toJson();
                                continueStory(true);
                            }, chapter.subtitle);
                        } else {
                            story.ChooseChoiceIndex(choice.index);
                            savePoint = story.state.toJson();
                            continueStory(true);
                        }
                    }, 400); // 等待动画完成
                });
            }
        });

		storyContainer.style.height = "";
        // 不再自动滚动，让用户控制阅读节奏
        // if( !firstTime ) scrollDown(previousBottomEdge);
    }

    function restart() {
        story.ResetState();
        setVisible(".header", true);
        // 清除所有内容
        clearAllContent();
        // 隐藏顶部信息栏
        hideTopInfoBar();
        hideLocationBar();
        savePoint = story.state.toJson();
        continueStory(true);
        // 滚动到顶部
        if (storyArea) {
            storyArea.scrollTo(0, 0);
        }
    }

    // -----------------------------------
    // Helper functions
    // -----------------------------------

    function isAnimationEnabled() {
        return window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
    }

    function showAfter(delay, el) {
        if( isAnimationEnabled() ) {
            el.classList.add("hide");
            setTimeout(function() { el.classList.remove("hide") }, delay);
        } else {
            el.classList.remove("hide");
        }
    }

    function scrollDown(previousBottomEdge) {
        if ( !isAnimationEnabled() ) return;

        // 使用故事区域进行滚动
        var scrollContainer = storyArea || outerScrollContainer;

        var target = previousBottomEdge;
        var limit = scrollContainer.scrollHeight - scrollContainer.clientHeight;
        if( target > limit ) target = limit;

        var start = scrollContainer.scrollTop;
        var dist = target - start;
        var duration = 300 + 300*dist/100;
        var startTime = null;
        
        function step(time) {
            if( startTime == null ) startTime = time;
            var t = (time-startTime) / duration;
            var lerp = 3*t*t - 2*t*t*t;
            scrollContainer.scrollTo(0, (1.0-lerp)*start + lerp*target);
            if( t < 1 ) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }

    function scrollToBottom() {
        if (storyArea) {
            storyArea.scrollTop = storyArea.scrollHeight;
        }
    }

    function contentBottomEdgeY() {
        var bottomElement = storyContainer.lastElementChild;
        return bottomElement ? bottomElement.offsetTop + bottomElement.offsetHeight : 0;
    }

    function removeAll(selector) {
        // 清除故事区域的元素
        var allElements = storyContainer.querySelectorAll(selector);
        for(var i=0; i<allElements.length; i++) {
            var el = allElements[i];
            el.parentNode.removeChild(el);
        }
        // 如果是清除选项，也清除选项区域
        if ((selector === '.choice' || selector === 'p.choice') && choicesContainer) {
            choicesContainer.innerHTML = '';
        }
    }
    
    function clearChoices() {
        // 清除固定选项区域
        if (choicesContainer) {
            choicesContainer.innerHTML = '';
        }
        // 也清除故事区域内的选项（开始选项）
        var storyChoices = storyContainer.querySelectorAll('.choice');
        storyChoices.forEach(function(el) {
            el.parentNode.removeChild(el);
        });
    }
    
    function clearAllContent() {
        // 清除选项
        clearChoices();
        // 清除段落
        removeAll("p");
        // 清除图片
        removeAll("img");
        // 清除手机界面
        removeAll(".phone-screen");
        // 清除游戏须知页面
        removeAll(".game-notice-page");
        // 重置手机消息状态
        currentPhoneScreen = null;
        phoneMessageDelay = 0;
    }

    function setVisible(selector, visible) {
        var allElements = storyContainer.querySelectorAll(selector);
        for(var i=0; i<allElements.length; i++) {
            var el = allElements[i];
            if( !visible ) el.classList.add("invisible");
            else el.classList.remove("invisible");
        }
    }

    function splitPropertyTag(tag) {
        var propertySplitIdx = tag.indexOf(":");
        if( propertySplitIdx != null ) {
            var property = tag.substr(0, propertySplitIdx).trim();
            var val = tag.substr(propertySplitIdx+1).trim();
            return { property: property, val: val };
        }
        return null;
    }

    function showToast(message) {
        var toast = document.getElementById('toast');
        toast.textContent = message;
        toast.classList.add('show');
        setTimeout(function() { toast.classList.remove('show'); }, 1500);
    }

    // 检查角色是否解锁
    function isCharacterUnlocked(unlockVar) {
        try {
            var value = story.variablesState[unlockVar];
            return value === 1 || value === true;
        } catch(e) {
            return false;
        }
    }

    // -----------------------------------
    // 存档系统
    // -----------------------------------

    function getAllSaves() {
        try {
            var saves = window.localStorage.getItem('save-slots');
            return saves ? JSON.parse(saves) : {};
        } catch(e) { return {}; }
    }

    // 获取当前所有变量值（用于智能存档恢复）
    function getAllVariables() {
        var vars = {};
        // 保存所有已知变量
        var varNames = [
            'LANG', 'GAME_COMPLETED',
            'WILSON_LOVE', 'WILSON_TRUST', 'VEZALIUS_LOVE', 'VEZALIUS_TRUST',
            'CLAUDE_LOVE', 'CLAUDE_TRUST', 'LIA_LOVE',
            'WILSON_UNLOCKED', 'VEZALIUS_UNLOCKED', 'CLAUDE_UNLOCKED', 'LIA_UNLOCKED',
            'ELIRA_UNLOCKED', 'ENNA_UNLOCKED', 'PETRA_UNLOCKED', 'MILLIE_UNLOCKED',
            'SHU_UNLOCKED', 'LUCA_UNLOCKED', 'VOX_UNLOCKED', 'UKI_UNLOCKED',
            'SONNY_UNLOCKED', 'ALBAN_UNLOCKED', 'KAELIX_UNLOCKED', 'ZEAL_UNLOCKED',
            'FREODORE_UNLOCKED', 'SEIBLE_UNLOCKED',
            'ITEM_DOGTAG', 'ITEM_2', 'ITEM_3', 'ITEM_4', 'ITEM_5', 'ITEM_6', 'ITEM_7', 'ITEM_8',
            'EVIDENCE_MAIN_1', 'EVIDENCE_MAIN_2', 'EVIDENCE_MAIN_3', 'EVIDENCE_MAIN_4',
            'EVIDENCE_OTHER_1', 'EVIDENCE_OTHER_2', 'EVIDENCE_OTHER_3', 'EVIDENCE_OTHER_4',
            'EVIDENCE_OTHER_5', 'EVIDENCE_OTHER_6',
            'END_MAIN_GOOD', 'END_MAIN_NORMAL', 'END_MAIN_BAD',
            'END_WILSON_LOVE', 'END_WILSON_FRIEND', 'END_WILSON_NORMAL', 'END_WILSON_BAD',
            'END_CLAUDE_LOVE', 'END_CLAUDE_FRIEND', 'END_CLAUDE_NORMAL', 'END_CLAUDE_BAD',
            'END_VEZALIUS_LOVE', 'END_VEZALIUS_FRIEND', 'END_VEZALIUS_NORMAL', 'END_VEZALIUS_BAD',
            'END_KRISIS_LOVE', 'END_KRISIS_FRIEND', 'END_KRISIS_BAD',
            'END_KRISISIS_LOVE', 'END_KRISISIS_FRIEND', 'END_KRISISIS_BAD'
        ];
        for (var i = 0; i < varNames.length; i++) {
            try {
                vars[varNames[i]] = story.variablesState[varNames[i]];
            } catch(e) {}
        }
        return vars;
    }

    // 恢复所有变量
    function restoreAllVariables(vars) {
        if (!vars) return;
        for (var key in vars) {
            try {
                story.variablesState[key] = vars[key];
            } catch(e) {}
        }
    }

    // 获取当前章节名（从 LOCATION 标签或路径推断）
    var currentKnot = '';
    
    function saveToSlot(slotIndex, customName) {
        try {
            var saves = getAllSaves();
            saves[slotIndex] = {
                state: savePoint,
                date: new Date().toLocaleString('zh-CN'),
                timestamp: Date.now(),
                // 智能存档：额外保存章节和变量
                knot: currentKnot,
                variables: getAllVariables(),
                location: document.getElementById('location-text') ? 
                          document.getElementById('location-text').textContent : '',
                // 自定义名字
                customName: customName || ''
            };
            window.localStorage.setItem('save-slots', JSON.stringify(saves));
            window.localStorage.setItem('theme', document.body.classList.contains("dark") ? "dark" : "");
            showToast("存档 " + (slotIndex + 1) + " 保存成功");
            return true;
        } catch(e) {
            showToast("存档失败");
            return false;
        }
    }
    
    // 带命名提示的存档
    function saveToSlotWithPrompt(slotIndex, containerId, mode) {
        var saves = getAllSaves();
        var existingSave = saves[slotIndex];
        var defaultName = existingSave && existingSave.customName ? existingSave.customName : '';
        
        showPrompt('请输入存档名称（可留空）', defaultName, function(name) {
            saveToSlot(slotIndex, name);
            renderSaveSlots(containerId, mode);
        });
    }

    function loadFromSlot(slotIndex) {
        try {
            var saves = getAllSaves();
            if (saves[slotIndex] && saves[slotIndex].state) {
                // 先尝试正常读档
                try {
                    story.state.LoadJson(saves[slotIndex].state);
                    
                    // 清除所有内容（包括选项）
                    clearAllContent();
                    
                    // 跳过预警页面
                    skipWarningPage = true;
                    
                    continueStory(true);
                    showToast("读档成功");
                    return true;
                } catch(loadError) {
                    // 正常读档失败，尝试智能恢复
                    console.warn('Normal load failed, trying smart recovery:', loadError);
                    
                    var saveData = saves[slotIndex];
                    if (saveData.knot || saveData.variables) {
                        // 重置故事
                        story.ResetState();
                        
                        // 恢复变量
                        if (saveData.variables) {
                            restoreAllVariables(saveData.variables);
                        }
                        
                        // 尝试跳转到保存的章节
                        if (saveData.knot) {
                            try {
                                story.ChoosePathString(saveData.knot);
                                console.log('Smart recovery: jumped to knot', saveData.knot);
                            } catch(e) {
                                console.warn('Could not jump to knot:', saveData.knot);
                            }
                        }
                        
                        // 清除所有内容（包括选项）
                        clearAllContent();
                        
                        // 跳过预警页面
                        skipWarningPage = true;
                        
                        continueStory(true);
                        showToast("已智能恢复到章节：" + (saveData.knot || '起点') + "（变量已恢复）");
                        return true;
                    }
                    throw loadError; // 无法智能恢复
                }
            }
        } catch(e) { 
            console.error('Load failed:', e);
            // 存档损坏，删除这个存档
            deleteSlot(slotIndex);
            showToast("存档已损坏，已自动删除"); 
        }
        return false;
    }

    function deleteSlot(slotIndex) {
        try {
            var saves = getAllSaves();
            delete saves[slotIndex];
            window.localStorage.setItem('save-slots', JSON.stringify(saves));
            showToast("存档已删除");
            return true;
        } catch(e) { return false; }
    }

    function renderSaveSlots(containerId, mode) {
        var container = document.getElementById(containerId);
        var saves = getAllSaves();
        var html = '';

        // 首先渲染自动存档槽位（两个模式都显示）
        var autoSave = saves[AUTO_SAVE_SLOT];
        if (autoSave) {
            // 读档模式下可点击，存档模式下仅显示
            if (mode === 'load') {
                html += `
                    <div class="save-slot auto-save" data-slot="${AUTO_SAVE_SLOT}" data-mode="${mode}">
                        <div class="save-slot-header">
                            <span class="save-slot-title">🔄 自动存档</span>
                        </div>
                        <div class="save-slot-info">${autoSave.date}${autoSave.location ? ' · ' + autoSave.location : ''}</div>
                    </div>
                `;
            } else {
                // 存档模式下自动存档不可覆盖
                html += `
                    <div class="save-slot auto-save" style="cursor: not-allowed; opacity: 0.7;">
                        <div class="save-slot-header">
                            <span class="save-slot-title">🔄 自动存档</span>
                        </div>
                        <div class="save-slot-info">${autoSave.date}${autoSave.location ? ' · ' + autoSave.location : ''}</div>
                        <div class="save-slot-hint" style="font-size: 0.7rem; color: #868e96; margin-top: 4px;">（自动存档不可覆盖）</div>
                    </div>
                `;
            }
        } else {
            // 没有自动存档时显示空槽位
            html += `
                <div class="save-slot auto-save empty" style="cursor: not-allowed; opacity: 0.4;">
                    <div class="save-slot-header">
                        <span class="save-slot-title">🔄 自动存档</span>
                    </div>
                    <div class="save-slot-empty-text">暂无自动存档</div>
                </div>
            `;
        }

        for (var i = 0; i < MAX_SAVE_SLOTS; i++) {
            var save = saves[i];
            var isEmpty = !save;

            if (isEmpty) {
                if (mode === 'save') {
                    html += `
                        <div class="save-slot empty" data-slot="${i}" data-mode="${mode}">
                            <div class="save-slot-header">
                                <span class="save-slot-title">存档 ${i + 1}</span>
                            </div>
                            <div class="save-slot-empty-text">空存档位 - 点击保存</div>
                        </div>
                    `;
                } else {
                    html += `
                        <div class="save-slot empty" style="cursor: not-allowed; opacity: 0.4;">
                            <div class="save-slot-header">
                                <span class="save-slot-title">存档 ${i + 1}</span>
                            </div>
                            <div class="save-slot-empty-text">空存档位</div>
                        </div>
                    `;
                }
            } else {
                // 显示自定义名字或默认名字
                var displayName = save.customName ? save.customName : '存档 ' + (i + 1);
                html += `
                    <div class="save-slot" data-slot="${i}" data-mode="${mode}">
                        <div class="save-slot-header">
                            <span class="save-slot-title">${displayName}</span>
                            <div class="save-slot-actions">
                                <button class="save-slot-edit" data-slot="${i}" title="编辑名称">✏️</button>
                                <button class="save-slot-delete" data-slot="${i}" title="删除存档">×</button>
                            </div>
                        </div>
                        <div class="save-slot-info">${save.date}${save.location ? ' · ' + save.location : ''}</div>
                    </div>
                `;
            }
        }

        container.innerHTML = html;

        var slots = container.querySelectorAll('.save-slot[data-slot]');
        slots.forEach(function(slot) {
            slot.addEventListener('click', function(e) {
                if (e.target.classList.contains('save-slot-delete')) return;
                
                var slotIndexRaw = this.getAttribute('data-slot');
                var slotIndex = slotIndexRaw === AUTO_SAVE_SLOT ? AUTO_SAVE_SLOT : parseInt(slotIndexRaw);
                var slotMode = this.getAttribute('data-mode');

                if (slotMode === 'save') {
                    // 直接保存（保留原有的自定义名字）
                    var saves = getAllSaves();
                    var existingName = saves[slotIndex] && saves[slotIndex].customName ? saves[slotIndex].customName : '';
                    saveToSlot(slotIndex, existingName);
                    renderSaveSlots(containerId, mode);
                } else if (slotMode === 'load') {
                    var saves = getAllSaves();
                    if (saves[slotIndex]) {
                        loadFromSlot(slotIndex);
                        document.getElementById('modal-load').classList.remove('show');
                    }
                }
            });
        });

        var deleteButtons = container.querySelectorAll('.save-slot-delete');
        deleteButtons.forEach(function(btn) {
            btn.addEventListener('click', function(e) {
                e.stopPropagation();
                var slotIndex = parseInt(this.getAttribute('data-slot'));
                showConfirm('确定要删除存档 ' + (slotIndex + 1) + ' 吗？', function() {
                    deleteSlot(slotIndex);
                    renderSaveSlots(containerId, mode);
                });
            });
        });
        
        // 编辑名称按钮
        var editButtons = container.querySelectorAll('.save-slot-edit');
        editButtons.forEach(function(btn) {
            btn.addEventListener('click', function(e) {
                e.stopPropagation();
                var slotIndex = parseInt(this.getAttribute('data-slot'));
                var saves = getAllSaves();
                var currentName = saves[slotIndex] && saves[slotIndex].customName ? saves[slotIndex].customName : '';
                
                showPrompt('请输入存档名称', currentName, function(newName) {
                    if (saves[slotIndex]) {
                        saves[slotIndex].customName = newName;
                        window.localStorage.setItem('save-slots', JSON.stringify(saves));
                        renderSaveSlots(containerId, mode);
                        showToast('存档名称已更新');
                    }
                });
            });
        });
    }

    // -----------------------------------
    // 按钮设置
    // -----------------------------------

    function setupButtons() {
        var rewindEl = document.getElementById("rewind");
        if (rewindEl) {
            rewindEl.addEventListener("click", function() {
                showConfirm('确定要重新开始吗？\n当前进度将丢失。', function() {
                    removeAll("p");
                    removeAll("img");
                    setVisible(".header", true);
                    restart();
                    showToast("已重新开始");
                });
            });
        }

        // 存读档合并按钮
        var saveloadEl = document.getElementById("btn-saveload");
        var modalSaveload = document.getElementById("modal-saveload");
        var closeSaveload = document.getElementById("close-saveload");

        if (saveloadEl) {
            saveloadEl.addEventListener("click", function() {
                renderSaveSlots('save-slots', 'save');
                renderSaveSlots('load-slots', 'load');
                modalSaveload.classList.add('show');
            });
        }
        if (closeSaveload) {
            closeSaveload.addEventListener("click", function() {
                modalSaveload.classList.remove('show');
            });
        }
        if (modalSaveload) {
            modalSaveload.addEventListener("click", function(e) {
                if (e.target === modalSaveload) modalSaveload.classList.remove('show');
            });
            
            // 标签页切换
            var tabBtns = modalSaveload.querySelectorAll('.tab-btn');
            tabBtns.forEach(function(btn) {
                btn.addEventListener('click', function() {
                    var tabName = this.getAttribute('data-tab');
                    
                    // 切换按钮状态
                    tabBtns.forEach(function(b) { b.classList.remove('active'); });
                    this.classList.add('active');
                    
                    // 切换内容
                    var tabContents = modalSaveload.querySelectorAll('.tab-content');
                    tabContents.forEach(function(content) {
                        content.classList.remove('active');
                    });
                    document.getElementById('tab-' + tabName).classList.add('active');
                    
                    // 刷新对应的存档列表
                    if (tabName === 'save') {
                        renderSaveSlots('save-slots', 'save');
                    } else {
                        renderSaveSlots('load-slots', 'load');
                    }
                });
            });
        }
    }

    // -----------------------------------
    // 弹窗设置
    // -----------------------------------

    function setupModals() {
        setupModal('btn-relations', 'modal-relations', 'close-relations', function() {
            updateRelationsContent();
        });
        setupModal('btn-items', 'modal-items', 'close-items', function() {
            updateItemsContent();
        });
        setupModal('btn-endings', 'modal-endings', 'close-endings', function() {
            updateEndingsContent();
        });
        setupModal('btn-guide', 'modal-guide', 'close-guide', function() {
            updateGuideContent();
        });
        
        // 章节选择弹窗
        setupModal('btn-chapter', 'modal-chapter', 'close-chapter', function() {
            updateChapterContent();
        });
        
        // 历史记录弹窗
        setupModal('btn-history', 'modal-history', 'close-history', function() {
            updateHistoryContent();
        });
        
        // 主菜单按钮
        var btnMenu = document.getElementById('btn-menu');
        if (btnMenu) {
            btnMenu.addEventListener('click', function() {
                showMainMenu();
            });
        }
        
        // 设置弹窗
        setupModal('btn-settings', 'modal-settings', 'close-settings', function() {
            try {
                initSettingsPanel();
            } catch(e) {
                console.error('Error in initSettingsPanel:', e);
            }
        });
        
        // 结局详情弹窗关闭
        var closeEndingDetail = document.getElementById('close-ending-detail');
        var modalEndingDetail = document.getElementById('modal-ending-detail');
        
        if (closeEndingDetail) {
            closeEndingDetail.addEventListener('click', function() {
                modalEndingDetail.classList.remove('show');
            });
        }
        if (modalEndingDetail) {
            modalEndingDetail.addEventListener('click', function(e) {
                if (e.target === modalEndingDetail) {
                    modalEndingDetail.classList.remove('show');
                }
            });
        }
        
        // 设置所有弹窗的标签页切换
        setupAllModalTabs();
        
        // 初始化设置面板控件
        setupSettingsControls();
    }

    // 通用标签页切换逻辑
    function setupAllModalTabs() {
        var allModals = document.querySelectorAll('.modal-overlay');
        allModals.forEach(function(modal) {
            var tabBtns = modal.querySelectorAll('.tab-btn');
            tabBtns.forEach(function(btn) {
                btn.addEventListener('click', function() {
                    var tabId = this.getAttribute('data-tab');
                    
                    // 切换按钮激活状态
                    tabBtns.forEach(function(b) { b.classList.remove('active'); });
                    this.classList.add('active');
                    
                    // 切换内容显示
                    var tabContents = modal.querySelectorAll('.tab-content');
                    tabContents.forEach(function(content) {
                        content.classList.remove('active');
                    });
                    var targetTab = document.getElementById('tab-' + tabId);
                    if (targetTab) {
                        targetTab.classList.add('active');
                    }
                });
            });
        });
    }

    // -----------------------------------
    // 设置面板
    // -----------------------------------

    // 制作信息配置 - 多语言支持
    var creditsConfig = {
        zh: [
            { type: 'text', content: '作者：林' },
            { type: 'text', content: '美术：林' },
            { type: 'link', text: 'Twitter / X', url: 'https://x.com/HAYASH_NGC6543' },
            { type: 'link', text: 'Bilibili', url: 'https://space.bilibili.com/13480789' },
            { type: 'text', content: '感谢游玩！' }
        ],
        en: [
            { type: 'text', content: 'Author: HAYASH' },
            { type: 'text', content: 'Art: HAYASH' },
            { type: 'link', text: 'Twitter / X', url: 'https://x.com/HAYASH_NGC6543' },
            { type: 'link', text: 'Bilibili', url: 'https://space.bilibili.com/13480789' },
            { type: 'text', content: 'Thanks for playing!' }
        ],
        ja: [
            { type: 'text', content: '作者：林' },
            { type: 'text', content: '美術：林' },
            { type: 'link', text: 'Twitter / X', url: 'https://x.com/HAYASH_NGC6543' },
            { type: 'link', text: 'Bilibili', url: 'https://space.bilibili.com/13480789' },
            { type: 'text', content: 'プレイありがとう！' }
        ]
    };

    // 初始化设置面板（每次打开时调用）
    // 注意：i18n 和 currentLang 已在文件开头定义
    function initSettingsPanel() {
        // 更新音量滑块值
        var volumeSlider = document.getElementById('volume-slider');
        var volumeValue = document.getElementById('volume-value');
        var savedVolume = localStorage.getItem('gameVolume');
        if (volumeSlider && savedVolume !== null) {
            volumeSlider.value = savedVolume;
            if (volumeValue) volumeValue.textContent = savedVolume + '%';
        }

        // 更新音量开关状态（checkbox）
        var soundToggle = document.getElementById('sound-toggle');
        var soundEnabled = localStorage.getItem('soundEnabled') !== 'false';
        if (soundToggle) {
            soundToggle.checked = soundEnabled;
        }

        // 更新主题开关状态（checkbox）
        var themeToggle = document.getElementById('theme-toggle');
        var isDark = document.body.classList.contains('dark');
        if (themeToggle) {
            themeToggle.checked = isDark;
        }

        // 更新语言选择器
        updateLangSelector();

        // 渲染制作信息
        renderCredits();
        
        // 检查是否解锁数值调整（一周目通关后）
        updateStatAdjustVisibility();
    }
    
    // 检查并更新数值调整选项的可见性
    function updateStatAdjustVisibility() {
        var statSection = document.getElementById('stat-adjust-section');
        var statDivider = document.getElementById('stat-adjust-divider');
        
        // 检查是否通关（GAME_COMPLETED 变量）或者 localStorage 中有通关记录
        var hasCompleted = false;
        try {
            hasCompleted = story.variablesState.$('GAME_COMPLETED') === 1;
        } catch(e) {}
        
        // 也检查 localStorage（跨周目持久化）
        if (!hasCompleted) {
            hasCompleted = localStorage.getItem('game-completed') === 'true';
        }
        
        if (hasCompleted) {
            if (statSection) statSection.style.display = 'block';
            if (statDivider) statDivider.style.display = 'block';
        } else {
            if (statSection) statSection.style.display = 'none';
            if (statDivider) statDivider.style.display = 'none';
        }
    }
    
    // 标记游戏通关（在结局时调用）
    function markGameCompleted() {
        try {
            story.variablesState.$('GAME_COMPLETED', 1);
        } catch(e) {}
        localStorage.setItem('game-completed', 'true');
        console.log('Game marked as completed!');
    }

    // 设置控件事件绑定（只在页面加载时调用一次）
    function setupSettingsControls() {
        // 音量滑块
        var volumeSlider = document.getElementById('volume-slider');
        var volumeValue = document.getElementById('volume-value');
        if (volumeSlider) {
            volumeSlider.addEventListener('input', function() {
                var val = this.value;
                volumeValue.textContent = val + '%';
                localStorage.setItem('gameVolume', val);
                bgmVolume = val / 100;
                if (currentBGM) {
                    currentBGM.volume = bgmVolume;
                }
            });
        }

        // 音量开关（checkbox）
        var soundToggle = document.getElementById('sound-toggle');
        if (soundToggle) {
            soundToggle.addEventListener('change', function() {
                var isOn = this.checked;
                localStorage.setItem('soundEnabled', isOn);
                if (currentBGM) {
                    if (isOn) {
                        currentBGM.play().catch(function(e) {});
                    } else {
                        currentBGM.pause();
                    }
                }
            });
        }

        // 主题切换（checkbox）
        var themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            themeToggle.addEventListener('change', function() {
                var isDark = this.checked;
                document.body.classList.toggle('dark', isDark);
                localStorage.setItem('theme', isDark ? 'dark' : 'light');
            });
        }

        // 语言选择器 - 使用事件委托
        var langSelector = document.getElementById('lang-selector');
        if (langSelector) {
            // 为每个语言按钮单独绑定事件
            var langBtns = langSelector.querySelectorAll('.lang-btn');
            langBtns.forEach(function(btn) {
                btn.addEventListener('click', function() {
                    var lang = this.getAttribute('data-lang');
                    if (lang) {
                        setLanguage(lang);
                    }
                });
            });
        }

        // 清除缓存按钮
        var clearCacheBtn = document.getElementById('clear-cache-btn');
        if (clearCacheBtn) {
            clearCacheBtn.addEventListener('click', function() {
                var confirmMsg = {
                    zh: '确定要清除所有存档和设置吗？\n此操作不可恢复。',
                    en: 'Are you sure you want to clear all saves and settings?\nThis cannot be undone.',
                    ja: '全ての保存資料と設定を削除しますか？\nこの操作は取り消せません。'
                };
                showConfirm(confirmMsg[currentLang] || confirmMsg.zh, function() {
                    localStorage.clear();
                    location.reload();
                });
            });
        }

        // 数值调整按钮
        var statAdjustBtn = document.getElementById('stat-adjust-btn');
        if (statAdjustBtn) {
            statAdjustBtn.addEventListener('click', function() {
                openStatAdjustModal();
            });
        }
        
        // 数值调整弹窗关闭
        var closeStatAdjust = document.getElementById('close-stat-adjust');
        var modalStatAdjust = document.getElementById('modal-stat-adjust');
        if (closeStatAdjust && modalStatAdjust) {
            closeStatAdjust.addEventListener('click', function() {
                modalStatAdjust.classList.remove('show');
            });
            modalStatAdjust.addEventListener('click', function(e) {
                if (e.target === modalStatAdjust) {
                    modalStatAdjust.classList.remove('show');
                }
            });
        }

        // 页面加载时应用保存的设置
        applySavedSettings();
    }
    
    // -----------------------------------
    // 数值调整弹窗
    // -----------------------------------
    
    function openStatAdjustModal() {
        var modal = document.getElementById('modal-stat-adjust');
        var content = document.getElementById('stat-adjust-content');
        if (!modal || !content) return;
        
        // 生成内容
        var html = '<div class="stat-adjust-container">';
        
        // 为每个主要角色创建滑块
        mainCharacters.forEach(function(char) {
            html += '<div class="stat-adjust-character">';
            html += '<div class="stat-adjust-name">' + char.name + '</div>';
            
            // 好感度滑块
            if (char.hasLove && char.loveVar) {
                var loveValue = 0;
                try { loveValue = story.variablesState.$(char.loveVar) || 0; } catch(e) {}
                html += '<div class="stat-adjust-row">';
                html += '<span class="stat-adjust-label">❤️ 好感度</span>';
                html += '<input type="range" class="stat-slider" data-var="' + char.loveVar + '" min="0" max="100" value="' + loveValue + '">';
                html += '<span class="stat-slider-value" id="val-' + char.loveVar + '">' + loveValue + '</span>';
                html += '</div>';
            }
            
            // 信任度滑块
            if (char.hasTrust && char.trustVar) {
                var trustValue = 0;
                try { trustValue = story.variablesState.$(char.trustVar) || 0; } catch(e) {}
                html += '<div class="stat-adjust-row">';
                html += '<span class="stat-adjust-label">🤝 信任度</span>';
                html += '<input type="range" class="stat-slider" data-var="' + char.trustVar + '" min="0" max="100" value="' + trustValue + '">';
                html += '<span class="stat-slider-value" id="val-' + char.trustVar + '">' + trustValue + '</span>';
                html += '</div>';
            }
            
            html += '</div>';
        });
        
        html += '</div>';
        
        // 添加提示和应用按钮
        html += '<div class="stat-adjust-footer">';
        html += '<div class="stat-adjust-hint">💡 调整数值后立即生效，可用于解锁不同结局</div>';
        html += '<button class="stat-reset-btn" id="stat-reset-btn">重置为0</button>';
        html += '</div>';
        
        content.innerHTML = html;
        
        // 绑定滑块事件
        var sliders = content.querySelectorAll('.stat-slider');
        sliders.forEach(function(slider) {
            slider.addEventListener('input', function() {
                var varName = this.getAttribute('data-var');
                var value = parseInt(this.value);
                
                // 更新显示
                var valueDisplay = document.getElementById('val-' + varName);
                if (valueDisplay) {
                    valueDisplay.textContent = value;
                }
                
                // 更新 Ink 变量
                try {
                    story.variablesState.$(varName, value);
                    console.log('Set', varName, 'to', value);
                } catch(e) {
                    console.error('Failed to set variable:', e);
                }
            });
        });
        
        // 重置按钮
        var resetBtn = document.getElementById('stat-reset-btn');
        if (resetBtn) {
            resetBtn.addEventListener('click', function() {
                sliders.forEach(function(slider) {
                    slider.value = 0;
                    var varName = slider.getAttribute('data-var');
                    var valueDisplay = document.getElementById('val-' + varName);
                    if (valueDisplay) valueDisplay.textContent = '0';
                    try {
                        story.variablesState.$(varName, 0);
                    } catch(e) {}
                });
                showToast('所有数值已重置');
            });
        }
        
        modal.classList.add('show');
    }

    function updateLangSelector() {
        var langBtns = document.querySelectorAll('.lang-btn');
        langBtns.forEach(function(btn) {
            btn.classList.toggle('active', btn.getAttribute('data-lang') === currentLang);
        });
    }

    function setLanguage(lang) {
        if (!lang || !i18n[lang]) {
            lang = 'zh'; // 默认中文
        }
        
        currentLang = lang;
        localStorage.setItem('language', lang);
        
        // 更新语言选择器的激活状态
        updateLangSelector();
        
        // 应用翻译到所有 UI 元素
        applyTranslations();
        
        // 重新渲染制作信息（根据新语言）
        renderCredits();
        
        // 同步到 Ink 故事变量
        try {
            if (story && story.variablesState) {
                story.variablesState['LANG'] = lang;
            }
        } catch(e) {}
        
        // 显示切换成功提示
        var langNames = { zh: '中文', en: 'English', ja: '日本語' };
        showToast('语言已切换为 ' + (langNames[lang] || lang));
    }

    function applyTranslations() {
        var translations = i18n[currentLang] || i18n.zh;
        
        // 更新所有带 data-i18n 属性的元素
        var elements = document.querySelectorAll('[data-i18n]');
        elements.forEach(function(el) {
            var key = el.getAttribute('data-i18n');
            if (translations[key] !== undefined) {
                el.textContent = translations[key];
            }
        });
    }

    function applySavedSettings() {
        // 应用保存的主题（默认浅色）
        var savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'dark') {
            document.body.classList.add('dark');
        } else {
            document.body.classList.remove('dark');
        }

        // 应用保存的音量
        var savedVolume = localStorage.getItem('gameVolume');
        if (savedVolume !== null) {
            bgmVolume = parseInt(savedVolume) / 100;
        } else {
            bgmVolume = 0.6; // 默认60%
        }

        // 应用保存的语言
        var savedLang = localStorage.getItem('language');
        if (savedLang && i18n[savedLang]) {
            currentLang = savedLang;
            applyTranslations();
            
            // 同步到 Ink 故事变量
            try {
                if (story && story.variablesState) {
                    story.variablesState['LANG'] = savedLang;
                }
            } catch(e) {}
        }

        // 音乐开关状态（默认开启）
        // isSoundEnabled() 会检查 localStorage，没有保存时默认返回 true
    }

    function renderCredits() {
        var container = document.getElementById('credits-content');
        if (!container) return;

        // 根据当前语言获取对应的制作信息
        var credits = creditsConfig[currentLang] || creditsConfig.zh;
        
        var html = '';
        credits.forEach(function(item) {
            if (item.type === 'text') {
                html += '<div class="credit-line">' + item.content + '</div>';
            } else if (item.type === 'link') {
                html += '<div class="credit-line"><a href="' + item.url + '" target="_blank" rel="noopener noreferrer">' + item.text + '</a></div>';
            }
        });

        container.innerHTML = html;
    }

    function setupModal(btnId, modalId, closeId, onOpen) {
        var btn = document.getElementById(btnId);
        var modal = document.getElementById(modalId);
        var closeBtn = document.getElementById(closeId);

        if (btn && modal) {
            btn.addEventListener('click', function() {
                try {
                    if (onOpen) onOpen();
                } catch(e) {
                    console.error('Error in modal onOpen:', e);
                }
                modal.classList.add('show');
            });
        }
        if (closeBtn && modal) {
            closeBtn.addEventListener('click', function() {
                modal.classList.remove('show');
            });
        }
        if (modal) {
            modal.addEventListener('click', function(e) {
                if (e.target === modal) modal.classList.remove('show');
            });
        }
    }

    // -----------------------------------
    // 人物关系内容更新
    // -----------------------------------

    function updateRelationsContent() {
        // 主要角色
        var mainContainer = document.getElementById('tab-relations-main');
        var mainHtml = '';

        mainCharacters.forEach(function(char) {
            var unlocked = isCharacterUnlocked(char.unlockVar);
            
            if (unlocked) {
                var love = 0, trust = 0;
                if (char.hasLove && char.loveVar) {
                    try { love = story.variablesState[char.loveVar] || 0; } catch(e) {}
                }
                if (char.hasTrust && char.trustVar) {
                    try { trust = story.variablesState[char.trustVar] || 0; } catch(e) {}
                }

                var statsHtml = '';
                
                if (char.hasLove) {
                    statsHtml += `
                        <div class="stat-row">
                            <span class="stat-label">好感</span>
                            <div class="stat-bar">
                                <div class="stat-fill love" style="width: ${Math.min(love, 100)}%"></div>
                            </div>
                            <span class="stat-value">${love}</span>
                        </div>
                    `;
                }
                
                if (char.hasTrust) {
                    statsHtml += `
                        <div class="stat-row">
                            <span class="stat-label">信任</span>
                            <div class="stat-bar">
                                <div class="stat-fill trust" style="width: ${Math.min(trust, 100)}%"></div>
                            </div>
                            <span class="stat-value">${trust}</span>
                        </div>
                    `;
                }

                mainHtml += `
                    <div class="character-card">
                        <div class="character-name">${char.name}</div>
                        <div class="character-desc">${char.desc}</div>
                        ${statsHtml}
                    </div>
                `;
            } else {
                mainHtml += `
                    <div class="character-card locked">
                        <div class="character-name">???</div>
                        <div class="character-desc locked-desc">尚未遇见</div>
                    </div>
                `;
            }
        });

        if (mainContainer) mainContainer.innerHTML = mainHtml;

        // 次要角色
        var sideContainer = document.getElementById('tab-relations-side');
        var sideHtml = '';

        sideCharacters.forEach(function(char) {
            var unlocked = isCharacterUnlocked(char.unlockVar);
            
            if (unlocked) {
                sideHtml += `
                    <div class="character-card side-character">
                        <div class="character-name">${char.name}</div>
                        <div class="character-desc">${char.desc}</div>
                    </div>
                `;
            } else {
                sideHtml += `
                    <div class="character-card locked side-character">
                        <div class="character-name">???</div>
                        <div class="character-desc locked-desc">尚未遇见</div>
                    </div>
                `;
            }
        });

        if (sideContainer) sideContainer.innerHTML = sideHtml;
    }

    // -----------------------------------
    // 物品与证据内容更新
    // -----------------------------------

    function updateItemsContent() {
        // 物品标签页
        var itemsContainer = document.getElementById('tab-items-items');
        var itemsHtml = '';
        items.forEach(function(item) {
            var unlocked = isCharacterUnlocked(item.unlockVar);
            if (unlocked) {
                itemsHtml += `
                    <div class="item-card">
                        <div class="item-name">${item.name}</div>
                        <div class="item-desc">${item.desc}</div>
                    </div>
                `;
            } else {
                itemsHtml += `
                    <div class="item-card locked">
                        <div class="item-name">???</div>
                        <div class="item-desc locked-desc">未获得</div>
                    </div>
                `;
            }
        });
        if (itemsContainer) itemsContainer.innerHTML = itemsHtml;

        // 主要证据标签页
        var mainEvidenceContainer = document.getElementById('tab-items-main-evidence');
        var mainEvidenceHtml = '';
        mainEvidence.forEach(function(ev) {
            var unlocked = isCharacterUnlocked(ev.unlockVar);
            if (unlocked) {
                mainEvidenceHtml += `
                    <div class="item-card evidence-main">
                        <div class="item-name">${ev.name}</div>
                        <div class="item-desc">${ev.desc}</div>
                    </div>
                `;
            } else {
                mainEvidenceHtml += `
                    <div class="item-card locked evidence-main">
                        <div class="item-name">???</div>
                        <div class="item-desc locked-desc">未获得</div>
                    </div>
                `;
            }
        });
        if (mainEvidenceContainer) mainEvidenceContainer.innerHTML = mainEvidenceHtml;

        // 其他证据标签页
        var otherEvidenceContainer = document.getElementById('tab-items-other-evidence');
        var otherEvidenceHtml = '';
        otherEvidence.forEach(function(ev) {
            var unlocked = isCharacterUnlocked(ev.unlockVar);
            if (unlocked) {
                otherEvidenceHtml += `
                    <div class="item-card evidence-other">
                        <div class="item-name">${ev.name}</div>
                        <div class="item-desc">${ev.desc}</div>
                    </div>
                `;
            } else {
                otherEvidenceHtml += `
                    <div class="item-card locked evidence-other">
                        <div class="item-name">???</div>
                        <div class="item-desc locked-desc">未获得</div>
                    </div>
                `;
            }
        });
        if (otherEvidenceContainer) otherEvidenceContainer.innerHTML = otherEvidenceHtml;
    }

    // -----------------------------------
    // 结局内容更新
    // -----------------------------------

    function renderEndingCards(endings) {
        var html = '<div class="ending-grid">';
        
        endings.forEach(function(ending, index) {
            var unlocked = isCharacterUnlocked(ending.unlockVar);
            var dataAttr = 'data-unlocked="' + (unlocked ? '1' : '0') + '" ';
            dataAttr += 'data-name="' + ending.name + '" ';
            dataAttr += 'data-summary="' + (ending.summary || '') + '"';
            
            if (unlocked) {
                html += '<div class="ending-item unlocked ' + ending.type + '" ' + dataAttr + '>';
                html += '<span class="ending-icon">' + getEndingIcon(ending.type) + '</span>';
                html += '<span class="ending-name">' + ending.name + '</span>';
                html += '</div>';
            } else {
                html += '<div class="ending-item locked" ' + dataAttr + '>';
                html += '<span class="ending-icon">🔒</span>';
                html += '<span class="ending-name">???</span>';
                html += '</div>';
            }
        });
        
        html += '</div>';
        return html;
    }

    function getEndingIcon(type) {
        switch(type) {
            case 'good': return '🌟';
            case 'love': return '💕';
            case 'friend': return '🤝';
            case 'normal': return '📖';
            case 'bad': return '💀';
            default: return '📖';
        }
    }

    function showEndingSummary(name, summary, unlocked) {
        var detailModal = document.getElementById('modal-ending-detail');
        var detailTitle = document.getElementById('ending-detail-title');
        var detailBody = document.getElementById('ending-detail-body');
        
        if (unlocked) {
            detailTitle.textContent = name;
            detailBody.textContent = summary;
            detailBody.classList.remove('locked-message');
        } else {
            detailTitle.textContent = '???';
            detailBody.textContent = '先去获得这个结局吧~';
            detailBody.classList.add('locked-message');
        }
        
        detailModal.classList.add('show');
    }

    function updateEndingsContent() {
        // 主线标签页
        var mainContainer = document.getElementById('tab-endings-main');
        if (mainContainer) {
            mainContainer.innerHTML = renderEndingCards(mainEndings);
            bindEndingClicks(mainContainer);
        }

        // Wilson标签页
        var wilsonContainer = document.getElementById('tab-endings-wilson');
        if (wilsonContainer) {
            wilsonContainer.innerHTML = renderEndingCards(wilsonEndings);
            bindEndingClicks(wilsonContainer);
        }

        // Claude标签页
        var claudeContainer = document.getElementById('tab-endings-claude');
        if (claudeContainer) {
            claudeContainer.innerHTML = renderEndingCards(claudeEndings);
            bindEndingClicks(claudeContainer);
        }

        // Vezalius标签页
        var vezaliusContainer = document.getElementById('tab-endings-vezalius');
        if (vezaliusContainer) {
            vezaliusContainer.innerHTML = renderEndingCards(vezaliusEndings);
            bindEndingClicks(vezaliusContainer);
        }

        // Krisis标签页
        var krisisContainer = document.getElementById('tab-endings-krisis');
        if (krisisContainer) {
            krisisContainer.innerHTML = renderEndingCards(krisisEndings);
            bindEndingClicks(krisisContainer);
        }

        // Krisisis标签页
        var krisisisContainer = document.getElementById('tab-endings-krisisis');
        if (krisisisContainer) {
            krisisisContainer.innerHTML = renderEndingCards(krisisisEndings);
            bindEndingClicks(krisisisContainer);
        }
    }

    function bindEndingClicks(container) {
        var endingItems = container.querySelectorAll('.ending-item');
        endingItems.forEach(function(item) {
            item.addEventListener('click', function() {
                var unlocked = this.getAttribute('data-unlocked') === '1';
                var name = this.getAttribute('data-name');
                var summary = this.getAttribute('data-summary');
                showEndingSummary(name, summary, unlocked);
            });
        });
    }

    // -----------------------------------
    // 章节系统
    // -----------------------------------

    function hasCompletedGame() {
        // 检查是否完成一周目（任意一个主线结局解锁即算完成）
        try {
            var completed = story.variablesState['GAME_COMPLETED'];
            return completed === 1 || completed === true;
        } catch(e) {
            return false;
        }
    }

    function updateChapterContent() {
        var container = document.getElementById('chapter-content');
        var completed = hasCompletedGame();
        var html = '';

        if (!completed) {
            html = '<p class="modal-placeholder">完成一周目后解锁章节选择功能</p>';
        } else {
            chapters.forEach(function(chapter) {
                html += `
                    <div class="chapter-item" data-knot="${chapter.knot}" data-name="${chapter.name}">
                        <span class="chapter-icon">${chapter.icon}</span>
                        <span class="chapter-name">${chapter.name}</span>
                    </div>
                `;
            });
        }

        container.innerHTML = html;

        // 绑定点击事件
        if (completed) {
            var chapterItems = container.querySelectorAll('.chapter-item');
            chapterItems.forEach(function(item) {
                item.addEventListener('click', function() {
                    var knot = this.getAttribute('data-knot');
                    var name = this.getAttribute('data-name');
                    document.getElementById('modal-chapter').classList.remove('show');
                    jumpToChapter(knot, name);
                });
            });
        }
    }

    function jumpToChapter(knot, chapterName) {
        // 显示章节标题动画
        showChapterTitle(chapterName, function() {
            // 动画结束后跳转
            try {
                story.ChoosePathString(knot);
            removeAll("p");
            removeAll("img");
                savePoint = story.state.toJson();
            continueStory(true);
            } catch(e) {
                showToast("章节跳转失败");
                console.error(e);
            }
        });
    }

    function showChapterTitle(title, callback, subtitle) {
        var overlay = document.getElementById('chapter-overlay');
        var titleText = document.getElementById('chapter-title-text');
        var subtitleEl = document.getElementById('chapter-subtitle-text');
        
        titleText.textContent = title;
        
        // 设置小标题
        if (subtitleEl) {
            if (subtitle) {
                subtitleEl.textContent = subtitle;
                subtitleEl.style.display = 'block';
            } else {
                subtitleEl.style.display = 'none';
            }
        }
        
        overlay.classList.add('show');
        
        // 显示2.5秒后开始淡出
        setTimeout(function() {
            overlay.classList.add('fade-out');
            
            // 淡出动画结束后隐藏
            setTimeout(function() {
                overlay.classList.remove('show');
                overlay.classList.remove('fade-out');
                
                // 触发故事区域淡入效果
                if (storyArea) {
                    storyArea.style.opacity = '0';
                    storyArea.classList.add('fade-in');
                    // 动画结束后移除类
                    setTimeout(function() {
                        storyArea.classList.remove('fade-in');
                        storyArea.style.opacity = '1';
                    }, 1000);
                }
                
                if (callback) callback();
            }, 600);
        }, 2500);
    }

    // 暴露给外部使用（可以在ink里触发）
    window.showChapterTitle = showChapterTitle;

    // -----------------------------------
    // 时间地点显示栏
    // -----------------------------------

    function updateLocationBar(text) {
        var topInfoBar = document.querySelector('.top-info-bar');
        var locationBar = document.getElementById('location-bar');
        var locationText = document.getElementById('location-text');
        if (locationText) {
            locationText.textContent = text;
        }
        // 更新时自动显示顶部信息栏和时间地点栏
        if (topInfoBar) {
            topInfoBar.classList.add('show');
        }
        if (locationBar) {
            locationBar.classList.add('show');
        }
    }

    function hideLocationBar() {
        var locationBar = document.getElementById('location-bar');
        if (locationBar) {
            locationBar.classList.remove('show');
        }
    }
    
    function showLocationBar() {
        var locationBar = document.getElementById('location-bar');
        if (locationBar) {
            locationBar.classList.add('show');
        }
    }
    
    function hideTopInfoBar() {
        var topInfoBar = document.querySelector('.top-info-bar');
        if (topInfoBar) {
            topInfoBar.classList.remove('show');
        }
    }
    
    function showTopInfoBar() {
        var topInfoBar = document.querySelector('.top-info-bar');
        if (topInfoBar) {
            topInfoBar.classList.add('show');
        }
    }

    // 暴露给外部使用
    window.updateLocationBar = updateLocationBar;
    window.hideLocationBar = hideLocationBar;
    window.showLocationBar = showLocationBar;

    // -----------------------------------
    // BGM 背景音乐控制
    // -----------------------------------
    
    var currentBGM = null;
    var bgmVolume = 0.6; // 默认音量60%
    var soundEnabled = true; // 默认开启音乐
    
    function isSoundEnabled() {
        var saved = localStorage.getItem('soundEnabled');
        // 如果没有保存过，默认开启；只有明确设为 'false' 才关闭
        return saved !== 'false';
    }
    
    function playBGM(src) {
        // 检查音乐开关是否开启
        if (!isSoundEnabled()) {
            return;
        }
        
        // 如果已有BGM在播放，先淡出
        if (currentBGM) {
            fadeOutBGM(function() {
                startNewBGM(src);
            });
        } else {
            startNewBGM(src);
        }
    }
    
    function startNewBGM(src) {
        currentBGM = new Audio(src);
        currentBGM.loop = true;
        currentBGM.volume = 0;
        currentBGM.play().catch(function(e) {
            console.log('BGM autoplay blocked, waiting for user interaction');
            // 等待用户交互后播放
            document.addEventListener('click', function playOnClick() {
                currentBGM.play();
                document.removeEventListener('click', playOnClick);
            }, { once: true });
        });
        // 淡入
        fadeInBGM();
    }
    
    function fadeInBGM() {
        if (!currentBGM) return;
        var vol = 0;
        var fadeIn = setInterval(function() {
            vol += 0.05;
            if (vol >= bgmVolume) {
                currentBGM.volume = bgmVolume;
                clearInterval(fadeIn);
            } else {
                currentBGM.volume = vol;
            }
        }, 100);
    }
    
    function fadeOutBGM(callback) {
        if (!currentBGM) {
            if (callback) callback();
            return;
        }
        var vol = currentBGM.volume;
        var fadeOut = setInterval(function() {
            vol -= 0.05;
            if (vol <= 0) {
                currentBGM.volume = 0;
                currentBGM.pause();
                currentBGM = null;
                clearInterval(fadeOut);
                if (callback) callback();
            } else {
                currentBGM.volume = vol;
            }
        }, 100);
    }
    
    function stopBGM() {
        fadeOutBGM();
    }
    
    function pauseBGM() {
        if (currentBGM) {
            currentBGM.pause();
        }
    }
    
    function resumeBGM() {
        if (currentBGM) {
            currentBGM.play();
        }
    }
    
    function setBGMVolume(vol) {
        bgmVolume = Math.max(0, Math.min(1, vol));
        if (currentBGM) {
            currentBGM.volume = bgmVolume;
        }
    }
    
    // 暴露给外部
    window.playBGM = playBGM;
    window.stopBGM = stopBGM;
    window.pauseBGM = pauseBGM;
    window.resumeBGM = resumeBGM;
    window.setBGMVolume = setBGMVolume;

    // -----------------------------------
    // 数值变化提示系统
    // -----------------------------------

    // 角色名称映射（变量前缀 -> 显示名称）
    var characterNames = {
        'WILSON': 'Wilson',
        'VEZALIUS': 'Vezalius',
        'CLAUDE': 'Claude',
        'LIA': 'Lia'
        // 如果有更多角色，在这里添加
    };

    // 角色专属颜色配置
    var characterColors = {
        'WILSON': '#F5EB28',      // 🥽 黄色
        'VEZALIUS': '#C34196',    // 🧻 品红色
        'CLAUDE': '#7D3CAF',      // ❔ 紫色
        'LIA': '#FF69B4'          // 玫粉色
        // 可以继续添加其他角色
    };

    function showStatChange(characterName, statType, value) {
        var container = document.getElementById('stat-notifications');
        
        var notification = document.createElement('div');
        var isDecrease = value < 0;
        var statClass = statType === 'love' ? 'love' : 'trust';
        var statLabel = statType === 'love' ? '好感' : '信任';
        
        // 获取角色专属颜色
        var charKey = characterName.toUpperCase();
        var charColor = characterColors[charKey] || '#6c757d';
        
        notification.className = 'stat-notification ' + statClass + (isDecrease ? ' decrease' : '') + ' ' + charKey.toLowerCase();
        notification.style.border = '2px solid ' + charColor;
        
        // 显示正负号
        var valueDisplay = value > 0 ? '+' + value : value;
        
        notification.innerHTML = 
            '<span class="stat-icon"></span>' +
            '<span class="stat-char-name">' + characterName + '</span>' +
            '<span class="stat-type">' + statLabel + '</span>' +
            '<span class="stat-value ' + (isDecrease ? 'negative' : 'positive') + '">' + valueDisplay + '</span>';
        
        container.appendChild(notification);
        
        // 3秒后淡出
        setTimeout(function() {
            notification.classList.add('fade-out');
            setTimeout(function() {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 400);
        }, 3000); // 停留3秒
    }

    // 解析标签触发数值提示
    // 用法: # STAT: WILSON 好感 +10
    // 或:   # STAT: CLAUDE 信任 -5
    function parseStatTag(tag) {
        // 更宽松的匹配，支持各种格式
        var match = tag.match(/^STAT:\s*(\w+)\s*(好感|信任)\s*([+-]?\s*\d+)/i);
        if (match) {
            var charKey = match[1].toUpperCase();
            var charName = characterNames[charKey] || match[1];
            var statType = match[2] === '好感' ? 'love' : 'trust';
            var value = parseInt(match[3].replace(/\s/g, '')); // 移除空格
            console.log('STAT detected:', charName, statType, value); // 调试用
            showStatChange(charName, statType, value);
            return true;
        }
        console.log('STAT tag not matched:', tag); // 调试用
        return false;
    }

    // 暴露给外部使用
    window.showStatChange = showStatChange;

    // -----------------------------------
    // WhatsApp 消息样式系统
    // -----------------------------------

    var currentPhoneScreen = null;
    var phoneMessageDelay = 0;
    var isGroupChat = false;  // 是否是群聊

    // 创建单人聊天界面
    function createPhoneScreen(contactName, contactEmoji) {
        var screen = document.createElement('div');
        screen.className = 'phone-screen';
        screen.innerHTML = 
            '<div class="phone-header">' +
                '<span class="phone-header-back">‹</span>' +
                '<div class="phone-contact">' +
                    '<div class="phone-contact-name">' + contactName + '</div>' +
                    '<div class="phone-contact-status">在线</div>' +
                '</div>' +
                '<div class="phone-header-icons">' +
                    '<span>📞</span>' +
                '</div>' +
            '</div>' +
            '<div class="phone-messages"></div>' +
            '<div class="phone-input-bar">' +
                '<div class="phone-input-container">' +
                    '<input type="text" class="phone-input-field" placeholder="信息" readonly>' +
                '</div>' +
            '</div>';
        return screen;
    }

    // 创建群聊界面
    function createGroupScreen(groupName, groupEmoji) {
        var screen = document.createElement('div');
        screen.className = 'phone-screen group-chat';
        screen.innerHTML = 
            '<div class="phone-header">' +
                '<span class="phone-header-back">‹</span>' +
                '<div class="phone-contact">' +
                    '<div class="phone-contact-name">' + groupName + '</div>' +
                    '<div class="phone-contact-status group-status">群聊</div>' +
                '</div>' +
                '<div class="phone-header-icons">' +
                    '<span>📞</span>' +
                '</div>' +
            '</div>' +
            '<div class="phone-messages"></div>' +
            '<div class="phone-input-bar">' +
                '<div class="phone-input-container">' +
                    '<input type="text" class="phone-input-field" placeholder="信息" readonly>' +
                '</div>' +
            '</div>';
        return screen;
    }

    // 添加聊天气泡（支持群聊显示发送者名字、@人高亮、时间解析）
    // isHistory: true = 历史消息（直接显示，无动画）, false = 实时消息（有动画）
    // atTarget: 被@的人名（高亮显示）
    function addChatBubble(screen, text, type, delayMs, customTime, senderName, isHistory, atTarget) {
        var messagesContainer = screen.querySelector('.phone-messages');
        var bubble = document.createElement('div');
        bubble.className = 'chat-bubble ' + type;
        
        // 历史消息直接显示，实时消息有动画
        if (isHistory) {
            bubble.classList.add('history');
        }
        
        var timeStr = customTime || '';
        var senderHtml = '';
        var atHtml = '';
        
        // 群聊中显示发送者名字（只对收到的消息显示）
        if (isGroupChat && type === 'received' && senderName) {
            // 将发送者名字转为小写作为 class，用于专属颜色
            var senderClass = senderName.toLowerCase().replace(/\s+/g, '');
            senderHtml = '<div class="chat-sender ' + senderClass + '">' + senderName + '</div>';
        }
        
        // 处理 @人 高亮
        if (atTarget) {
            var atClass = 'at-mention';
            var atLower = atTarget.toLowerCase();
            // Vanta被@ 用紫色高亮
            if (atLower === 'vanta') {
                atClass += ' at-vanta';
            } else if (atLower === '全体成员' || atLower === 'all') {
                atClass += ' at-all';
            } else {
                // 其他人用他们的专属色
                atClass += ' at-' + atLower.replace(/\s+/g, '');
            }
            atHtml = '<span class="' + atClass + '">@' + atTarget + '</span> ';
        }
        
        // WhatsApp 风格：时间显示在消息末尾同一行
        bubble.innerHTML = senderHtml + 
            '<div class="chat-bubble-content">' +
                '<span class="chat-bubble-text">' + atHtml + text + '</span>' +
                (timeStr ? '<span class="time">' + timeStr + '</span>' : '') +
            '</div>';
        
        if (isHistory) {
            // 历史消息立即添加，无延迟
            messagesContainer.appendChild(bubble);
        } else {
            // 实时消息有延迟和动画
            setTimeout(function() {
                messagesContainer.appendChild(bubble);
            }, delayMs);
        }
        
        // 自动滚动到底部
        setTimeout(function() {
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }, delayMs + 50);
    }

    // 创建"查看手机"按钮
    function createPhoneButton(buttonText, phoneScreen, isInline) {
        var container = document.createElement('div');
        container.className = 'phone-button-container';
        
        var btn = document.createElement('button');
        btn.className = 'phone-view-btn';
        btn.innerHTML = '<span class="phone-btn-icon">📱</span> ' + buttonText;
        
        // 存储手机界面的引用
        container._phoneScreen = phoneScreen;
        container._isInline = isInline;
        container._hasBeenOpened = false;
        
        btn.addEventListener('click', function() {
            // 显示手机全屏覆盖层（带关闭按钮）
            showPhoneViewOverlay(phoneScreen, container);
            container._hasBeenOpened = true;
        });
        
        container.appendChild(btn);
        return container;
    }
    
    // 显示手机查看覆盖层（点击关闭后继续剧情）
    function showPhoneViewOverlay(phoneScreen, buttonContainer) {
        // 创建覆盖层
        var overlay = document.createElement('div');
        overlay.className = 'phone-view-overlay';
        
        var content = document.createElement('div');
        content.className = 'phone-view-overlay-content';
        
        // 克隆手机界面（保留原始的以便再次查看）
        var phoneClone = phoneScreen.cloneNode(true);
        content.appendChild(phoneClone);
        
        // 关闭按钮（放在底部）
        var closeBtn = document.createElement('button');
        closeBtn.className = 'phone-view-close-btn';
        closeBtn.innerHTML = '✕ 关闭手机';
        closeBtn.addEventListener('click', function() {
            // 关闭覆盖层
            overlay.classList.remove('show');
            setTimeout(function() {
                overlay.remove();
            }, 300);
            
            // 如果是第一次关闭，隐藏按钮之前的文字，继续剧情
            if (!buttonContainer._storyResumed) {
                buttonContainer._storyResumed = true;
                
                // 隐藏按钮之前的所有段落（保留按钮）
                var allElements = storyContainer.children;
                var foundButton = false;
                for (var i = allElements.length - 1; i >= 0; i--) {
                    var el = allElements[i];
                    if (el === buttonContainer || el.contains(buttonContainer)) {
                        foundButton = true;
                        continue;
                    }
                    // 找到按钮后，隐藏按钮之前的所有元素
                    if (foundButton && el.tagName === 'P') {
                        el.style.display = 'none';
                    }
                }
                
                // 重置手机状态
                currentPhoneScreen = null;
                pendingPhoneScreen = null;
                isPhoneInlineMode = false;
                pendingPhoneButton = null;
                // 继续故事
                continueStory(false);
            }
        });
        
        overlay.appendChild(content);
        overlay.appendChild(closeBtn);
        document.body.appendChild(overlay);
        
        // 显示动画
        setTimeout(function() {
            overlay.classList.add('show');
        }, 10);
    }

    function addMissedCall(screen, count, delayMs) {
        var messagesContainer = screen.querySelector('.phone-messages');
        var callDiv = document.createElement('div');
        callDiv.className = 'missed-call';
        callDiv.innerHTML = 
            '<div class="missed-call-icon">📞</div>' +
            '<div class="missed-call-info">' +
                '<div class="missed-call-title">未接语音通话 (' + count + ')</div>' +
                '<div class="missed-call-time">点击回拨</div>' +
            '</div>';
        
        // 按顺序添加到消息列表
        messagesContainer.appendChild(callDiv);
    }
    
    // 添加时间分隔条（今天、昨天、星期一等）
    function addDateDivider(screen, dateText) {
        var messagesContainer = screen.querySelector('.phone-messages');
        var divider = document.createElement('div');
        divider.className = 'date-divider';
        divider.innerHTML = '<span class="date-divider-text">' + dateText + '</span>';
        messagesContainer.appendChild(divider);
    }
    
    // 添加通话记录
    function addCallRecord(screen, duration, isOutgoing, time) {
        var messagesContainer = screen.querySelector('.phone-messages');
        var callDiv = document.createElement('div');
        callDiv.className = 'call-record ' + (isOutgoing ? 'outgoing' : 'incoming');
        
        var icon = isOutgoing ? '📤' : '📥';
        var callType = isOutgoing ? '呼出' : '呼入';
        var timeDisplay = time ? time : '';
        
        callDiv.innerHTML = 
            '<div class="call-record-icon">' + icon + '</div>' +
            '<div class="call-record-info">' +
                '<div class="call-record-title">语音通话 · ' + callType + '</div>' +
                '<div class="call-record-duration">' + duration + (timeDisplay ? ' · ' + timeDisplay : '') + '</div>' +
            '</div>';
        
        messagesContainer.appendChild(callDiv);
    }
    
    // 添加未接听通话（呼出但对方未接）
    function addUnansweredCall(screen, time) {
        var messagesContainer = screen.querySelector('.phone-messages');
        var callDiv = document.createElement('div');
        callDiv.className = 'call-record outgoing unanswered';
        
        var timeDisplay = time ? time : '';
        
        callDiv.innerHTML = 
            '<div class="call-record-icon">📞</div>' +
            '<div class="call-record-info">' +
                '<div class="call-record-title">语音通话</div>' +
                '<div class="call-record-duration">未接听' + (timeDisplay ? ' · ' + timeDisplay : '') + '</div>' +
            '</div>';
        
        messagesContainer.appendChild(callDiv);
    }

    // ============================================
    // 手机消息标签说明（最终版）
    // ============================================
    // 
    // 【单人聊天】（自动全屏，不需要FROM）
    //   # PHONE: Wilson 🥽           开始单人聊天（自动全屏）
    //   # DATE: 今天                 显示时间分隔条（今天、昨天、星期一等）
    //   # MISSED_CALL: 7             未接来电（对方打来，7次）
    //   # CALL_IN: 3分24秒@14:30     呼入通话记录（通话时长@时间）
    //   # CALL_OUT: 1分05秒@14:35    呼出通话记录（通话时长@时间）
    //   # CALL_OUT: 未接听@14:35     呼出但对方未接听
    //   # OLD_MSG: 喂@7:00           历史消息（无动画），@后面是时间
    //   # OLD_REPLY: 好的@7:05       历史回复（无动画）
    //   # NEW_MSG: 你在哪            新消息（有动画）
    //   # NEW_REPLY: 马上到          新回复（有动画）
    //   # PHONE_WAIT                 等待玩家选择回复
    //   # SEND: 内容                 玩家选择后发送
    //   # PHONE_END                  结束并显示关闭按钮
    //
    // 【群聊】（自动全屏，需要FROM）
    //   # GROUP: 刑侦组 👥           开始群聊（自动全屏）
    //   # FROM: Wilson               设置发送者
    //   # AT: Vanta                  下一条消息@某人（高亮）
    //   # OLD_MSG: 大家好@8:30       历史消息
    //   # NEW_MSG: 快来              新消息
    //   # PHONE_END                  结束并显示关闭按钮
    //
    // 【时间格式】
    //   @7:00                        显示 "7:00"
    //   @昨天 22:30                  显示 "昨天 22:30"
    //   不写@                        不显示时间
    //
    // 【@人高亮】
    //   # AT: Vanta                  紫色高亮（玩家被@）
    //   # AT: Wilson                 Wilson专属色
    //   # AT: 全体成员               红色高亮
    //
    // ============================================

    var currentSender = '';       // 当前发送者（群聊用）
    var pendingAtTarget = '';     // 待处理的@目标
    var pendingPhoneScreen = null; // 等待选项交互的手机界面
    var isPhoneInlineMode = false; // 是否是内嵌模式（不全屏）
    var pendingPhoneButton = null; // 待处理的手机按钮

    function parsePhoneTag(tag) {
        // 手机按钮: # PHONE_BTN: 查看手机 （点击后显示手机）
        var phoneBtnMatch = tag.match(/^PHONE_BTN:\s*(.+)$/i);
        if (phoneBtnMatch) {
            var btnText = phoneBtnMatch[1].trim();
            pendingPhoneButton = btnText;
            return { type: 'phone_btn', text: btnText };
        }

        // 单人聊天开始（全屏）: # PHONE: Wilson 🥽
        var phoneMatch = tag.match(/^PHONE:\s*(.+?)\s*([^\s]*)$/i);
        if (phoneMatch) {
            var name = phoneMatch[1].trim();
            var emoji = phoneMatch[2] || '📱';
            currentPhoneScreen = createPhoneScreen(name, emoji);
            phoneMessageDelay = 0;
            isGroupChat = false;
            currentSender = name;
            pendingAtTarget = '';
            isPhoneInlineMode = false;
            
            // 如果有待处理的按钮，不自动显示
            if (pendingPhoneButton) {
                return { type: 'phone_start_pending', screen: currentPhoneScreen };
            }
            
            // 自动全屏
            showPhoneFullscreen(currentPhoneScreen);
            return { type: 'phone_start', screen: currentPhoneScreen };
        }

        // 单人聊天开始（内嵌，不全屏）: # PHONE_INLINE: Wilson 🥽
        var phoneInlineMatch = tag.match(/^PHONE_INLINE:\s*(.+?)\s*([^\s]*)$/i);
        if (phoneInlineMatch) {
            var inlineName = phoneInlineMatch[1].trim();
            var inlineEmoji = phoneInlineMatch[2] || '📱';
            currentPhoneScreen = createPhoneScreen(inlineName, inlineEmoji);
            phoneMessageDelay = 0;
            isGroupChat = false;
            currentSender = inlineName;
            pendingAtTarget = '';
            isPhoneInlineMode = true;
            
            // 如果有待处理的按钮，不自动显示
            if (pendingPhoneButton) {
                return { type: 'phone_inline_pending', screen: currentPhoneScreen };
            }
            
            // 内嵌模式不全屏，返回screen让它添加到storyContainer
            return { type: 'phone_inline', screen: currentPhoneScreen };
        }

        // 群聊开始（全屏）: # GROUP: 刑侦组 👥
        var groupMatch = tag.match(/^GROUP:\s*(.+?)\s*([^\s]*)$/i);
        if (groupMatch) {
            var groupName = groupMatch[1].trim();
            var groupEmoji = groupMatch[2] || '👥';
            currentPhoneScreen = createGroupScreen(groupName, groupEmoji);
            phoneMessageDelay = 0;
            isGroupChat = true;
            currentSender = '';
            pendingAtTarget = '';
            isPhoneInlineMode = false;
            
            // 如果有待处理的按钮，不自动显示
            if (pendingPhoneButton) {
                return { type: 'group_start_pending', screen: currentPhoneScreen };
            }
            
            // 自动全屏
            showPhoneFullscreen(currentPhoneScreen);
            return { type: 'group_start', screen: currentPhoneScreen };
        }

        // 群聊开始（内嵌，不全屏）: # GROUP_INLINE: 刑侦组 👥
        var groupInlineMatch = tag.match(/^GROUP_INLINE:\s*(.+?)\s*([^\s]*)$/i);
        if (groupInlineMatch) {
            var inlineGroupName = groupInlineMatch[1].trim();
            var inlineGroupEmoji = groupInlineMatch[2] || '👥';
            currentPhoneScreen = createGroupScreen(inlineGroupName, inlineGroupEmoji);
            phoneMessageDelay = 0;
            isGroupChat = true;
            currentSender = '';
            pendingAtTarget = '';
            isPhoneInlineMode = true;
            
            // 如果有待处理的按钮，不自动显示
            if (pendingPhoneButton) {
                return { type: 'group_inline_pending', screen: currentPhoneScreen };
            }
            
            // 内嵌模式不全屏
            return { type: 'group_inline', screen: currentPhoneScreen };
        }

        // 设置发送者（群聊用）: # FROM: Wilson
        var fromMatch = tag.match(/^FROM:\s*(.+)$/i);
        if (fromMatch && currentPhoneScreen) {
            currentSender = fromMatch[1].trim();
            return { type: 'set_sender' };
        }

        // @某人（下一条消息高亮）: # AT: Vanta
        var atMatch = tag.match(/^AT:\s*(.+)$/i);
        if (atMatch && currentPhoneScreen) {
            pendingAtTarget = atMatch[1].trim();
            return { type: 'set_at_target' };
        }

        // 时间分隔条: # DATE: 今天
        var dateMatch = tag.match(/^DATE:\s*(.+)$/i);
        if (dateMatch && currentPhoneScreen) {
            addDateDivider(currentPhoneScreen, dateMatch[1].trim());
            return { type: 'date_divider' };
        }
        
        // 未接来电: # MISSED_CALL: 7
        var missedMatch = tag.match(/^MISSED_CALL:\s*(\d+)$/i);
        if (missedMatch && currentPhoneScreen) {
            addMissedCall(currentPhoneScreen, parseInt(missedMatch[1]), 0);
            return { type: 'missed_call' };
        }
        
        
        // 呼入通话记录: # CALL_IN: 3分24秒@14:30
        var callInMatch = tag.match(/^CALL_IN:\s*(.+?)(?:@(.+))?$/i);
        if (callInMatch && currentPhoneScreen) {
            var duration = callInMatch[1].trim();
            var callTime = callInMatch[2] ? callInMatch[2].trim() : '';
            addCallRecord(currentPhoneScreen, duration, false, callTime);
            return { type: 'call_record' };
        }
        
        // 呼出通话记录: # CALL_OUT: 1分05秒@14:35 或 # CALL_OUT: 未接听@14:35
        var callOutMatch = tag.match(/^CALL_OUT:\s*(.+?)(?:@(.+))?$/i);
        if (callOutMatch && currentPhoneScreen) {
            var outDuration = callOutMatch[1].trim();
            var outCallTime = callOutMatch[2] ? callOutMatch[2].trim() : '';
            // 如果是"未接听"，使用特殊样式
            if (outDuration === '未接听') {
                addUnansweredCall(currentPhoneScreen, outCallTime);
            } else {
                addCallRecord(currentPhoneScreen, outDuration, true, outCallTime);
            }
            return { type: 'call_out' };
        }

        // 历史消息（收到的）: # OLD_MSG: 内容@时间
        var oldMsgMatch = tag.match(/^OLD_MSG:\s*(.+?)(?:@(.+))?$/i);
        if (oldMsgMatch && currentPhoneScreen) {
            var oldMsgText = oldMsgMatch[1].trim();
            var oldMsgTime = oldMsgMatch[2] ? oldMsgMatch[2].trim() : '';
            var atTarget = pendingAtTarget;
            pendingAtTarget = '';
            addChatBubble(currentPhoneScreen, oldMsgText, 'received', 0, oldMsgTime, currentSender, true, atTarget);
            return { type: 'old_message' };
        }

        // 历史回复（发送的）: # OLD_REPLY: 内容@时间
        var oldReplyMatch = tag.match(/^OLD_REPLY:\s*(.+?)(?:@(.+))?$/i);
        if (oldReplyMatch && currentPhoneScreen) {
            var oldReplyText = oldReplyMatch[1].trim();
            var oldReplyTime = oldReplyMatch[2] ? oldReplyMatch[2].trim() : '';
            var atTargetReply = pendingAtTarget;
            pendingAtTarget = '';
            addChatBubble(currentPhoneScreen, oldReplyText, 'sent', 0, oldReplyTime, null, true, atTargetReply);
            return { type: 'old_reply' };
        }

        // 新消息（收到的，有动画）: # NEW_MSG: 内容
        var newMsgMatch = tag.match(/^NEW_MSG:\s*(.+)$/i);
        if (newMsgMatch && currentPhoneScreen) {
            var newMsgText = newMsgMatch[1].trim();
            var atTargetNew = pendingAtTarget;
            pendingAtTarget = '';
            addChatBubble(currentPhoneScreen, newMsgText, 'received', phoneMessageDelay, '', currentSender, false, atTargetNew);
            phoneMessageDelay += 500;
            return { type: 'new_message' };
        }

        // 新回复（发送的，有动画）: # NEW_REPLY: 内容
        var newReplyMatch = tag.match(/^NEW_REPLY:\s*(.+)$/i);
        if (newReplyMatch && currentPhoneScreen) {
            var newReplyText = newReplyMatch[1].trim();
            var atTargetNewReply = pendingAtTarget;
            pendingAtTarget = '';
            addChatBubble(currentPhoneScreen, newReplyText, 'sent', phoneMessageDelay, '', null, false, atTargetNewReply);
            phoneMessageDelay += 500;
            return { type: 'new_reply' };
        }

        // 等待玩家选择回复: # PHONE_WAIT
        if (tag.toUpperCase() === 'PHONE_WAIT') {
            pendingPhoneScreen = currentPhoneScreen;
            return { type: 'phone_wait', waitForChoice: true };
        }

        // 玩家选择后发送消息: # SEND: 内容
        var sendMatch = tag.match(/^SEND:\s*(.+)$/i);
        if (sendMatch) {
            var sendText = sendMatch[1].trim();
            var targetScreen = pendingPhoneScreen || currentPhoneScreen;
            var atTargetSend = pendingAtTarget;
            pendingAtTarget = '';
            if (targetScreen) {
                addChatBubble(targetScreen, sendText, 'sent', 0, '', null, false, atTargetSend);
                // 滚动到底部
                var messagesContainer = targetScreen.querySelector('.phone-messages');
                if (messagesContainer) {
                    setTimeout(function() {
                        messagesContainer.scrollTop = messagesContainer.scrollHeight;
                    }, 100);
                }
            }
            return { type: 'send_message' };
        }

        // 结束聊天界面: # PHONE_END
        if (tag.toUpperCase() === 'PHONE_END') {
            var screen = currentPhoneScreen;
            var btnText = pendingPhoneButton;
            var isInline = isPhoneInlineMode;
            
            // 如果有待处理的按钮，创建按钮并返回
            if (btnText && screen) {
                pendingPhoneButton = null;
                return { 
                    type: 'phone_with_button', 
                    screen: screen, 
                    buttonText: btnText,
                    isInline: isInline
                };
            }
            
            // 如果是内嵌模式，直接返回screen
            if (isInline && screen) {
                currentPhoneScreen = null;
                isPhoneInlineMode = false;
                return { type: 'phone_inline_end', screen: screen };
            }
            
            // 全屏模式，显示关闭按钮
            showPhoneCloseButton();
            return { type: 'phone_end_show_close' };
        }

        // 兼容旧标签: # PHONE_FULLSCREEN（现在自动全屏，此标签忽略）
        if (tag.toUpperCase() === 'PHONE_FULLSCREEN') {
            return { type: 'phone_fullscreen_ignored' };
        }

        // 兼容旧标签: # PHONE_CLOSE_BTN
        if (tag.toUpperCase() === 'PHONE_CLOSE_BTN') {
            showPhoneCloseButton();
            return { type: 'phone_close_btn' };
        }

        return null;
    }

    // 添加"新消息"分隔线
    function addNewMessageDivider(screen) {
        var messagesContainer = screen.querySelector('.phone-messages');
        var divider = document.createElement('div');
        divider.className = 'new-message-divider';
        divider.innerHTML = '<span>新消息</span>';
        messagesContainer.appendChild(divider);
    }

    // 暴露给外部
    window.createPhoneScreen = createPhoneScreen;

    // -----------------------------------
    // 对话气泡系统
    // -----------------------------------

    // 角色专属颜色配置
    var dialogueColors = {
        'wilson': '#F5EB28',      // 🥽 黄色
        'vezalius': '#C34196',    // 🧻 品红色
        'claude': '#7D3CAF',      // ❔ 紫色
        'lia': '#FF69B4',
        'vanta': '#8728E1',       // 紫色
        'elira': '#6dd5ed',
        'enna': '#f7971e',
        'petra': '#00d2d3',
        'millie': '#ff6b6b',
        'shu': '#a29bfe',
        'luca': '#fd79a8',
        'vox': '#e17055',
        'uki': '#00b894',
        'sonny': '#fdcb6e',
        'alban': '#74b9ff'
    };

    function createDialogueBubble(speakerName, text, classes) {
        var speakerKey = speakerName.toLowerCase();
        var speakerColor = dialogueColors[speakerKey] || '#6c757d';
        
        var container = document.createElement('div');
        container.className = 'dialogue-container dialogue-left';
        
        // 气泡容器
        var bubble = document.createElement('div');
        bubble.className = 'dialogue-bubble';
        bubble.style.setProperty('--speaker-color', speakerColor);
        
        // 名字标签（在气泡上方）
        var nameTag = document.createElement('div');
        nameTag.className = 'dialogue-speaker';
        nameTag.textContent = speakerName;
        nameTag.style.borderColor = speakerColor;
        
        // 气泡内容区域
        var bubbleContent = document.createElement('div');
        bubbleContent.className = 'dialogue-bubble-content';
        bubbleContent.style.borderColor = speakerColor;
        
        // 对话内容
        var content = document.createElement('div');
        content.className = 'dialogue-content';
        content.innerHTML = text;
        
        bubbleContent.appendChild(content);
        bubble.appendChild(nameTag);
        bubble.appendChild(bubbleContent);
        container.appendChild(bubble);
        
        return container;
    }

    // -----------------------------------
    // 手机全屏交互系统
    // -----------------------------------

    var phoneOverlay = null;
    var phoneContentBuffer = [];  // 缓存手机消息
    var isPhoneFullscreen = false;
    var afterPhoneCallback = null;

    // 创建手机全屏覆盖层
    function createPhoneOverlay() {
        if (phoneOverlay) return phoneOverlay;
        
        phoneOverlay = document.createElement('div');
        phoneOverlay.className = 'phone-overlay';
        phoneOverlay.innerHTML = 
            '<div class="phone-overlay-content">' +
                '<div class="phone-fullscreen-container"></div>' +
                '<div class="phone-choices-container"></div>' +
                '<button class="phone-close-btn">✕ 关闭手机</button>' +
            '</div>';
        
        document.body.appendChild(phoneOverlay);
        
        // 关闭按钮事件
        var closeBtn = phoneOverlay.querySelector('.phone-close-btn');
        closeBtn.addEventListener('click', function() {
            closePhoneOverlay();
        });
        
        return phoneOverlay;
    }

    // 显示手机全屏
    function showPhoneFullscreen(phoneScreen) {
        var overlay = createPhoneOverlay();
        var container = overlay.querySelector('.phone-fullscreen-container');
        container.innerHTML = '';
        container.appendChild(phoneScreen);
        
        // 隐藏关闭按钮（等待选项或手动显示）
        var closeBtn = overlay.querySelector('.phone-close-btn');
        closeBtn.style.display = 'none';
        
        // 清空选项区域
        var choicesContainer = overlay.querySelector('.phone-choices-container');
        choicesContainer.innerHTML = '';
        
        overlay.classList.add('show');
        isPhoneFullscreen = true;
    }

    // 显示关闭按钮
    function showPhoneCloseButton() {
        if (phoneOverlay) {
            var closeBtn = phoneOverlay.querySelector('.phone-close-btn');
            closeBtn.style.display = 'block';
        }
    }

    // 在手机界面下方显示选项
    function showPhoneChoices(choices) {
        if (!phoneOverlay) return;
        
        var choicesContainer = phoneOverlay.querySelector('.phone-choices-container');
        choicesContainer.innerHTML = '';
        
        choices.forEach(function(choice, index) {
            var btn = document.createElement('button');
            btn.className = 'phone-choice-btn';
            btn.textContent = choice.text;
            btn.addEventListener('click', function() {
                // 触发选项
                choicesContainer.innerHTML = '';
                if (choice.callback) {
                    choice.callback();
                }
            });
            choicesContainer.appendChild(btn);
        });
    }

    // 关闭手机全屏
    function closePhoneOverlay() {
        if (phoneOverlay) {
            phoneOverlay.classList.remove('show');
            isPhoneFullscreen = false;
            
            // 重置手机状态
            currentPhoneScreen = null;
            pendingPhoneScreen = null;
            phoneMessageDelay = 0;
            isGroupChat = false;
            currentSender = '';
            pendingAtTarget = '';
            
            // 执行回调（继续剧情）
            if (afterPhoneCallback) {
                var callback = afterPhoneCallback;
                afterPhoneCallback = null;
                setTimeout(callback, 300);
            }
        }
    }

    // 向手机添加消息（全屏模式）
    function addMessageToFullscreenPhone(text, type, time, senderName) {
        if (!phoneOverlay || !isPhoneFullscreen) return;
        
        var phoneScreen = phoneOverlay.querySelector('.phone-screen');
        if (phoneScreen) {
            addChatBubble(phoneScreen, text, type, 0, time, senderName, false);
            // 滚动到底部
            var messagesContainer = phoneScreen.querySelector('.phone-messages');
            if (messagesContainer) {
                setTimeout(function() {
                    messagesContainer.scrollTop = messagesContainer.scrollHeight;
                }, 100);
            }
        }
    }

    // 暴露给外部
    window.showPhoneFullscreen = showPhoneFullscreen;
    window.closePhoneOverlay = closePhoneOverlay;
    window.showPhoneCloseButton = showPhoneCloseButton;
    window.addMessageToFullscreenPhone = addMessageToFullscreenPhone;
    window.isPhoneFullscreen = function() { return isPhoneFullscreen; };

    // -----------------------------------
    // 攻略系统
    // -----------------------------------

    function updateGuideContent() {
        var container = document.getElementById('guide-content');
        var completed = hasCompletedGame();
        var html = '';

        if (!completed) {
            html = '<p class="modal-placeholder">完成一周目后解锁攻略</p>';
        } else {
            // 这里填写攻略内容
            html = `
                <div class="guide-section">
                    <div class="guide-title">🦊 Wilson 攻略</div>
                    <div class="guide-text">这里填写Wilson的攻略内容...</div>
                </div>
                <div class="guide-section">
                    <div class="guide-title">🐱 Claude 攻略</div>
                    <div class="guide-text">这里填写Claude的攻略内容...</div>
                </div>
                <div class="guide-section">
                    <div class="guide-title">🦜 Vezalius 攻略</div>
                    <div class="guide-text">这里填写Vezalius的攻略内容...</div>
                </div>
                <div class="guide-section">
                    <div class="guide-title">✨ Krisis 攻略</div>
                    <div class="guide-text">这里填写Krisis的攻略内容...</div>
                </div>
                <div class="guide-section">
                    <div class="guide-title">💫 Krisisis 攻略</div>
                    <div class="guide-text">这里填写Krisisis的攻略内容...</div>
                </div>
            `;
        }

        container.innerHTML = html;
    }

    // -----------------------------------
    // 历史记录系统
    // -----------------------------------

    var storyHistory = [];  // 存储历史记录

    // 添加历史记录
    function addToHistory(text, type, speaker) {
        storyHistory.push({
            text: text,
            type: type || 'text',  // 'text', 'choice', 'dialogue'
            speaker: speaker || null,
            timestamp: Date.now()
        });
        
        // 限制历史记录数量（最多保留200条）
        if (storyHistory.length > 200) {
            storyHistory.shift();
        }
    }

    // 更新历史记录内容
    function updateHistoryContent() {
        var container = document.getElementById('history-content');
        if (!container) return;

        if (storyHistory.length === 0) {
            container.innerHTML = '<div class="history-empty">暂无历史记录</div>';
            return;
        }

        var html = '';
        // 从最旧到最新显示（按阅读顺序）
        for (var i = 0; i < storyHistory.length; i++) {
            var item = storyHistory[i];
            var itemClass = 'history-item';
            
            if (item.type === 'choice') {
                itemClass += ' history-choice';
                html += '<div class="' + itemClass + '">▶ ' + item.text + '</div>';
            } else if (item.type === 'dialogue' && item.speaker) {
                itemClass += ' history-dialogue';
                html += '<div class="' + itemClass + '"><span class="history-speaker">' + item.speaker + ':</span>' + item.text + '</div>';
            } else {
                html += '<div class="' + itemClass + '">' + item.text + '</div>';
            }
        }

        container.innerHTML = html;
        
        // 滚动到底部（最新的记录）
        container.scrollTop = container.scrollHeight;
    }

    // 暴露给外部
    window.addToHistory = addToHistory;

    // -----------------------------------
    // 主菜单系统（返回按钮）
    // -----------------------------------

    function showMainMenu() {
        // 显示确认对话框
        showConfirm('确定要返回游戏开始主页面吗？\n当前进度请确保已存档。', function() {
            // 显示开始页面
            showTitleScreen();
        });
    }

    // 暴露给外部
    window.showMainMenu = showMainMenu;

    // -----------------------------------
    // 游戏开始页面系统
    // -----------------------------------

    var titleScreen = null;
    var isGameStarted = false;
    var isNewGame = false;

    // 检查是否有存档（放在前面确保可用）
    function checkHasSave() {
        try {
            var slots = JSON.parse(localStorage.getItem('save-slots') || '{}');
            return Object.keys(slots).length > 0;
        } catch(e) {
            return false;
        }
    }

    function initTitleScreen() {
        titleScreen = document.getElementById('title-screen');
        if (!titleScreen) {
            console.error('Title screen not found!');
            return;
        }

        var btnStartGame = document.getElementById('btn-start-game');
        var btnContinueGame = document.getElementById('btn-continue-game');
        var btnChapterSelect = document.getElementById('btn-chapter-select');
        var btnTitleSettings = document.getElementById('btn-title-settings');

        // 检查是否有存档
        var hasSave = checkHasSave();
        if (btnContinueGame) {
            btnContinueGame.disabled = !hasSave;
            if (!hasSave) {
                btnContinueGame.style.opacity = '0.4';
            }
        }

        // 开始游戏
        if (btnStartGame) {
            btnStartGame.onclick = function() {
                startNewGame();
            };
        }

        // 继续游戏
        if (btnContinueGame) {
            btnContinueGame.onclick = function() {
                if (hasSave) {
                    continueFromSave();
                }
            };
        }

        // 章节选择
        if (btnChapterSelect) {
            btnChapterSelect.onclick = function() {
                var modalChapter = document.getElementById('modal-chapter');
                if (modalChapter) {
                    updateChapterContent();
                    modalChapter.classList.add('show');
                }
            };
        }

        // 设置
        if (btnTitleSettings) {
            btnTitleSettings.onclick = function() {
                var modalSettings = document.getElementById('modal-settings');
                if (modalSettings) {
                    try {
                        initSettingsPanel();
                    } catch(err) {
                        console.error('Settings init error:', err);
                    }
                    modalSettings.classList.add('show');
                }
            };
        }
    }

    // 渲染游戏须知页面（只在新游戏时显示）
    function renderGameNotice() {
        // 先让故事 Continue 到选项出现
        while(story.canContinue) {
            story.Continue();
        }
        
        // 清空故事容器
        storyContainer.innerHTML = '';
        
        // 重置手机状态
        currentPhoneScreen = null;
        pendingPhoneScreen = null;
        isPhoneFullscreen = false;
        
        // 创建游戏须知页面
        var noticePage = document.createElement('div');
        noticePage.className = 'game-notice-page';
        noticePage.innerHTML = 
            '<div class="notice-title">游戏须知</div>' +
            '<div class="notice-content">' +
                '<p>本作为原创架空刑侦AU，以Vanta为视角展开。</p>' +
                '<p class="notice-sub">PS：这是DEMO测试版，内容不完整</p>' +
                '<div class="notice-divider"></div>' +
                '<p class="notice-section">⚠ 内容提示</p>' +
                '<p>涉及毒品/血腥/暴力描写</p>' +
                '<p>涉及未成年受害者情节</p>' +
                '<p>心理压力/创伤相关内容</p>' +
                '<p>所有剧情均为虚构，请勿上升主播本人</p>' +
                '<div class="notice-divider"></div>' +
                '<p>💡 底部栏可随时存档，建议在重要选择前保存。</p>' +
            '</div>' +
            '<p class="choice notice-choice">' +
                '<a href="#" id="notice-start-btn">已了解</a>' +
            '</p>';
        
        storyContainer.appendChild(noticePage);
        
        // 绑定按钮事件
        var startBtn = document.getElementById('notice-start-btn');
        if (startBtn) {
            startBtn.addEventListener('click', function(e) {
                e.preventDefault();
                
                // 选择"已了解"选项
                var startChoice = story.currentChoices.find(function(c) {
                    return c.text.trim() === '已了解';
                });
                
                if (startChoice) {
                    // 清除内容
                    clearAllContent();
                    
                    // 重置手机状态
                    currentPhoneScreen = null;
                    pendingPhoneScreen = null;
                    isPhoneFullscreen = false;
                    
                    // 选择选项
                    story.ChooseChoiceIndex(startChoice.index);
                    savePoint = story.state.toJson();
                    
                    // 设置跳过标志
                    skipWarningPage = true;
                    isNewGame = false;
                    
                    // 直接继续故事，章节动画由 # CHAPTER: 标签触发
                    continueStory(true);
                }
            });
        }
    }

    // 渲染预警页面（保留但不再使用）
    function renderWarningPage() {
        // 先让故事 Continue 到选项出现
        while(story.canContinue) {
            story.Continue();
        }
        
        // 清空故事容器
        storyContainer.innerHTML = '';
        
        // 重置手机状态（防止预检查时的残留）
        currentPhoneScreen = null;
        pendingPhoneScreen = null;
        isPhoneFullscreen = false;
        
        // 创建预警页面
        var warningPage = document.createElement('div');
        warningPage.className = 'warning-page';
        warningPage.innerHTML = 
            '<p class="warning-line">本作为原创架空刑侦AU，以Vanta为视角展开。</p>' +
            '<p class="warning-line warning-sub">PS：这是DEMO测试版，内容不完整</p>' +
            '<div class="warning-divider"></div>' +
            '<p class="warning-line">⚠ 内容提示</p>' +
            '<p class="warning-line">涉及毒品/血腥/暴力描写</p>' +
            '<p class="warning-line">涉及未成年受害者情节</p>' +
            '<p class="warning-line">心理压力/创伤相关内容</p>' +
            '<p class="warning-line">所有剧情均为虚构，请勿上升主播本人</p>' +
            '<div class="warning-divider"></div>' +
            '<p class="warning-line">💡游戏提示</p>' +
            '<p class="warning-line">底部栏可随时存档，建议在重要选择前保存。</p>' +
            '<p class="choice warning-choice">' +
                '<a href="#" id="warning-start-btn">已了解</a>' +
            '</p>';
        
        storyContainer.appendChild(warningPage);
        
        // 绑定开始按钮事件
        var startBtn = document.getElementById('warning-start-btn');
        if (startBtn) {
            startBtn.addEventListener('click', function() {
                // 选择"已了解"选项
                var startChoice = story.currentChoices.find(function(c) {
                    return c.text.trim() === '已了解';
                });
                
                if (startChoice) {
                    // 清除内容
                    clearAllContent();
                    
                    // 重置手机状态
                    currentPhoneScreen = null;
                    pendingPhoneScreen = null;
                    isPhoneFullscreen = false;
                    
                    // 选择选项
                    story.ChooseChoiceIndex(startChoice.index);
                    savePoint = story.state.toJson();
                    
                    // 设置跳过预警页面标志
                    skipWarningPage = true;
                    
                    // 直接继续故事，章节动画由 # CHAPTER: 标签触发
                    continueStory(true);
                }
            });
        }
    }

    // 开始新游戏
    function startNewGame() {
        // 检查是否有存档，如果有则提示确认
        var slots = {};
        try {
            slots = JSON.parse(localStorage.getItem('save-slots') || '{}');
        } catch(e) {}
        
        var hasSave = Object.keys(slots).length > 0;
        if (hasSave) {
            showConfirm('开始新游戏将从头开始，但不会删除已有存档。\n确定要开始新游戏吗？', function() {
                doStartNewGame();
            });
        } else {
            doStartNewGame();
        }
    }
    
    // 实际开始新游戏的逻辑
    function doStartNewGame() {
        // 重置故事状态
        story.ResetState();
        
        // 重置当前章节标识（用于选项历史记录）
        currentKnot = '';
        
        // 清除所有内容
        clearAllContent();
        
        // 隐藏顶部信息栏
        hideTopInfoBar();
        hideLocationBar();
        
        // 重置存档点
        savePoint = story.state.toJson();
        
        // 隐藏开始页面
        hideTitleScreen();
        
        // 标记为新游戏（显示游戏须知）
        isNewGame = true;
        
        // 重置跳过预警标志
        skipWarningPage = false;
        
        // 继续故事（会显示预警页面）
        setTimeout(function() {
            try {
                continueStory(true);
            } catch(e) {
                console.error('Story start failed:', e);
                showAlert('游戏启动失败，请刷新页面重试');
            }
        }, 300);
        
        isGameStarted = true;
    }

    // 从存档继续
    function continueFromSave() {
        try {
            var slots = JSON.parse(localStorage.getItem('save-slots') || '{}');
            
            // 统计有效存档数量
            var validSlots = [];
            var autoSaveSlot = null;
            
            for (var key in slots) {
                if (slots[key] && slots[key].state) {
                    if (key === 'auto') {
                        autoSaveSlot = { key: key, data: slots[key] };
                    } else {
                        validSlots.push({ key: key, data: slots[key] });
                    }
                }
            }
            
            var totalSlots = validSlots.length + (autoSaveSlot ? 1 : 0);
            
            if (totalSlots === 0) {
                showToast('没有找到存档');
                return;
            }
            
            // 如果只有自动存档，直接加载
            if (totalSlots === 1 && autoSaveSlot) {
                loadSaveDirectly(autoSaveSlot.data, '已从自动存档继续');
                return;
            }
            
            // 如果有多个存档，打开读档面板供选择
            var modalSaveload = document.getElementById('modal-saveload');
            if (modalSaveload) {
                // 切换到读档标签页
                var tabBtns = modalSaveload.querySelectorAll('.tab-btn');
                var tabContents = modalSaveload.querySelectorAll('.tab-content');
                tabBtns.forEach(function(btn) {
                    btn.classList.remove('active');
                    if (btn.getAttribute('data-tab') === 'load') {
                        btn.classList.add('active');
                    }
                });
                tabContents.forEach(function(content) {
                    content.classList.remove('active');
                    if (content.id === 'tab-load') {
                        content.classList.add('active');
                    }
                });
                
                // 更新存档槽位显示
                renderSaveSlots('load-slots', 'load');
                modalSaveload.classList.add('show');
            }
        } catch(e) {
            console.error('Error loading save:', e);
            showToast('读取存档失败');
        }
    }
    
    // 直接加载存档（不通过模态框）
    function loadSaveDirectly(saveData, toastMsg) {
        try {
            story.state.LoadJson(saveData.state);
            savePoint = story.state.toJson();
            
            // 隐藏开始页面
            hideTitleScreen();
            
            // 清除内容并继续
            clearAllContent();
            
            // 跳过预警页面（从存档继续不需要显示预警）
            skipWarningPage = true;
            
            setTimeout(function() {
                continueStory(true);
            }, 500);
            
            isGameStarted = true;
            showToast(toastMsg || '已读取存档');
        } catch(e) {
            console.error('Error loading save directly:', e);
            showToast('读取存档失败');
        }
    }

    // 隐藏开始页面
    function hideTitleScreen() {
        if (titleScreen) {
            titleScreen.classList.add('hidden');
        }
        // 显示底部栏
        var bottomNav = document.querySelector('.bottom-nav');
        if (bottomNav) {
            bottomNav.style.display = 'flex';
        }
    }

    // 显示开始页面
    function showTitleScreen() {
        if (titleScreen) {
            titleScreen.classList.remove('hidden');
            
            // 更新继续游戏按钮状态
            var btnContinueGame = document.getElementById('btn-continue-game');
            var hasSave = checkHasSave();
            if (btnContinueGame) {
                btnContinueGame.disabled = !hasSave;
                btnContinueGame.style.opacity = hasSave ? '1' : '0.4';
            }
        }
        // 隐藏底部栏
        var bottomNav = document.querySelector('.bottom-nav');
        if (bottomNav) {
            bottomNav.style.display = 'none';
        }
        
        // 重置故事状态
        story.ResetState();
        clearAllContent();
        hideTopInfoBar();
        hideLocationBar();
        
        isGameStarted = false;
    }

    // 初始化时隐藏底部栏
    (function() {
        var bottomNav = document.querySelector('.bottom-nav');
        if (bottomNav) {
            bottomNav.style.display = 'none';
        }
    })();

    // 暴露给外部（用于 HTML onclick）- 替换预定义的占位函数
    window._actualStartNewGame = startNewGame;
    window._actualContinueFromSave = continueFromSave;
    window._actualOpenChapterModal = function() {
        var modalChapter = document.getElementById('modal-chapter');
        if (modalChapter) {
            updateChapterContent();
            modalChapter.classList.add('show');
        }
    };
    window._actualOpenSettingsModal = function() {
        var modalSettings = document.getElementById('modal-settings');
        if (modalSettings) {
            try {
                initSettingsPanel();
            } catch(err) {
                console.error('Settings init error:', err);
            }
            modalSettings.classList.add('show');
        }
    };
    
    window._gameReady = true;
    console.log('Game ready, functions exposed');

    // 立即初始化开始页面（因为脚本在 body 末尾加载，DOM 已就绪）
    initTitleScreen();

    } catch(globalError) {
        console.error('CRITICAL ERROR in main.js:', globalError);
        showAlert('游戏初始化错误: ' + globalError.message + '\n\n请查看控制台获取详细信息');
        window._gameError = globalError.message;
    }
})(storyContent);
