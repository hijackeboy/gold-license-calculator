// ゴールド免許計算サイト - メインJavaScript

document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('licenseForm');
    const resultSection = document.getElementById('resultSection');
    const hasViolationSelect = document.getElementById('hasViolation');
    const lastViolationInput = document.getElementById('lastViolation');

    // 違反歴の選択に応じて入力フィールドを制御
    hasViolationSelect.addEventListener('change', function() {
        if (this.value === 'none') {
            lastViolationInput.value = '';
            lastViolationInput.disabled = true;
        } else {
            lastViolationInput.disabled = false;
        }
    });

    // フォーム送信時の処理
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const formData = new FormData(this);
        const birthday = new Date(formData.get('birthday'));
        const licenseExpiry = new Date(formData.get('licenseExpiry'));
        const currentLicenseColor = formData.get('currentLicenseColor');
        const licenseHistory = formData.get('licenseHistory');
        const hasViolation = formData.get('hasViolation');
        const hasAccident = formData.get('hasAccident');
        const hasSeriousViolation = formData.get('hasSeriousViolation');
        const lastViolation = formData.get('lastViolation') ? new Date(formData.get('lastViolation')) : null;

        // バリデーション
        if (!validateInput(birthday, licenseExpiry, currentLicenseColor, licenseHistory, hasViolation, hasAccident, hasSeriousViolation, lastViolation)) {
            return;
        }

        // 計算実行
        const result = calculateGoldLicense(birthday, licenseExpiry, currentLicenseColor, licenseHistory, hasViolation, hasAccident, hasSeriousViolation, lastViolation);
        displayResult(result);
        
        // 結果セクションを表示
        resultSection.style.display = 'block';
        resultSection.scrollIntoView({ behavior: 'smooth' });
    });
});

/**
 * 入力値のバリデーション
 */
function validateInput(birthday, licenseExpiry, currentLicenseColor, licenseHistory, hasViolation, hasAccident, hasSeriousViolation, lastViolation) {
    const errors = [];
    const today = new Date();

    // 誕生日のバリデーション
    if (birthday >= today) {
        errors.push('誕生日は過去の日付を入力してください。');
    }

    // 免許証有効期限のバリデーション
    if (licenseExpiry <= today) {
        errors.push('免許証の有効期限は未来の日付を入力してください。');
    }

    // 現在の免許証の色のバリデーション
    if (!currentLicenseColor) {
        errors.push('現在の免許証の色を選択してください。');
    }

    // 運転免許歴のバリデーション
    if (!licenseHistory) {
        errors.push('運転免許歴を選択してください。');
    }

    // 違反歴のバリデーション
    if (!hasViolation) {
        errors.push('過去5年間の違反歴を選択してください。');
    }

    // 人身事故歴のバリデーション
    if (!hasAccident) {
        errors.push('過去5年間の人身事故歴を選択してください。');
    }

    // 重大違反教唆幇助・道路外致死傷のバリデーション
    if (!hasSeriousViolation) {
        errors.push('重大違反教唆幇助・道路外致死傷の有無を選択してください。');
    }

    // 違反歴ありの場合の詳細情報
    if (hasViolation === 'multiple' && !lastViolation) {
        errors.push('違反歴ありを選択した場合は、最後の違反日を入力してください。');
    }

    if (lastViolation && lastViolation >= today) {
        errors.push('違反日は過去の日付を入力してください。');
    }

    // エラーがある場合は表示
    if (errors.length > 0) {
        showErrorMessage(errors.join('\n'));
        return false;
    }

    return true;
}

/**
 * ゴールド免許計算のメイン関数
 */
function calculateGoldLicense(birthday, licenseExpiry, currentLicenseColor, licenseHistory, hasViolation, hasAccident, hasSeriousViolation, lastViolation) {
    const today = new Date();
    
    // 次回更新日を計算（誕生日の1か月後）
    const nextUpdateDate = calculateNextUpdateDate(birthday, licenseExpiry, currentLicenseColor);
    
    // 次回更新時の年齢を計算
    const ageAtNextUpdate = calculateAgeAtDate(birthday, nextUpdateDate);
    
    // 起算日を計算（更新期間満了日の41日前）
    const baseDate = new Date(nextUpdateDate);
    baseDate.setDate(baseDate.getDate() - 41);
    
    // 起算日から過去5年間の期間を計算
    const fiveYearsBeforeBase = new Date(baseDate);
    fiveYearsBeforeBase.setFullYear(fiveYearsBeforeBase.getFullYear() - 5);
    
    // ゴールド免許の3つの条件をチェック
    const goldConditions = checkGoldLicenseConditions(
        licenseHistory,
        hasViolation,
        hasAccident,
        hasSeriousViolation,
        lastViolation,
        fiveYearsBeforeBase,
        baseDate
    );
    
    // 次回更新時の免許区分と色を判定
    const nextLicenseInfo = determineNextLicenseType(
        currentLicenseColor, 
        licenseHistory, 
        hasViolation, 
        hasAccident,
        hasSeriousViolation,
        lastViolation, 
        fiveYearsBeforeBase, 
        baseDate,
        ageAtNextUpdate,
        goldConditions
    );
    
    // 有効期間を計算
    const validityPeriod = calculateValidityPeriod(nextLicenseInfo.type, ageAtNextUpdate);
    
    // ゴールド免許取得可能日を計算
    let goldLicenseDate = null;
    if (nextLicenseInfo.color !== 'gold') {
        goldLicenseDate = calculateGoldLicenseDate(birthday, lastViolation, licenseHistory, hasViolation, hasAccident, hasSeriousViolation);
    }
    
    return {
        nextUpdateDate,
        nextLicenseColor: nextLicenseInfo.color,
        nextLicenseType: nextLicenseInfo.type,
        canGetGold: nextLicenseInfo.color === 'gold',
        goldLicenseDate,
        explanation: nextLicenseInfo.explanation,
        currentLicenseColor,
        licenseHistory,
        validityPeriod,
        ageAtNextUpdate,
        goldConditions,
        judgmentPeriod: {
            start: fiveYearsBeforeBase,
            end: baseDate
        }
    };
}

/**
 * 年齢を計算
 */
function calculateAgeAtDate(birthday, targetDate) {
    let age = targetDate.getFullYear() - birthday.getFullYear();
    const monthDiff = targetDate.getMonth() - birthday.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && targetDate.getDate() < birthday.getDate())) {
        age--;
    }
    
    return age;
}

/**
 * 次回更新日を計算
 */
function calculateNextUpdateDate(birthday, licenseExpiry, currentLicenseColor) {
    // グリーン免許の場合は特別な計算
    if (currentLicenseColor === 'green') {
        // 免許取得から3回目の誕生日の1か月後
        const issueYear = licenseExpiry.getFullYear() - 3;
        const nextUpdate = new Date(birthday);
        nextUpdate.setFullYear(issueYear + 3);
        nextUpdate.setMonth(birthday.getMonth() + 1);
        return nextUpdate;
    }
    
    // その他の免許は有効期限から次回更新サイクルを計算
    const validityPeriod = getValidityPeriodFromExpiry(licenseExpiry, currentLicenseColor);
    const nextUpdate = new Date(licenseExpiry);
    nextUpdate.setFullYear(nextUpdate.getFullYear() + validityPeriod);
    return nextUpdate;
}

/**
 * 現在の有効期限から有効期間を推定
 */
function getValidityPeriodFromExpiry(licenseExpiry, currentLicenseColor) {
    if (currentLicenseColor.includes('blue-first') || currentLicenseColor.includes('blue-violation')) {
        return 3;
    } else if (currentLicenseColor === 'blue-general') {
        return 5; // 年齢によって変わるが、ここでは一般的な5年
    } else if (currentLicenseColor === 'gold') {
        return 5; // 年齢によって変わるが、ここでは一般的な5年
    }
    return 3; // デフォルト
}

/**
 * ゴールド免許の3つの条件をチェック
 */
function checkGoldLicenseConditions(licenseHistory, hasViolation, hasAccident, hasSeriousViolation, lastViolation, fiveYearsBeforeBase, baseDate) {
    const conditions = {
        fiveYearsContinuous: false,
        noViolationAccident: false,
        noSeriousViolation: false,
        canGetGold: false
    };
    
    // 条件1: 運転免許証を5年以上継続して保有している
    conditions.fiveYearsContinuous = licenseHistory === 'over5';
    
    // 条件2: 誕生日の41日前から過去5年間無事故・無違反である
    conditions.noViolationAccident = (hasViolation === 'none' && hasAccident === 'none');
    
    // 条件3: 重大違反教唆幇助、道路外致死傷がない
    conditions.noSeriousViolation = hasSeriousViolation === 'none';
    
    // 全ての条件を満たすかチェック
    conditions.canGetGold = conditions.fiveYearsContinuous && 
                           conditions.noViolationAccident && 
                           conditions.noSeriousViolation;
    
    return conditions;
}

/**
 * 次回更新時の免許区分と色を判定
 */
function determineNextLicenseType(currentColor, licenseHistory, hasViolation, hasAccident, hasSeriousViolation, lastViolation, fiveYearsBeforeBase, baseDate, ageAtNextUpdate, goldConditions) {
    let explanation = '';
    
    // グリーン免許からの更新の場合
    if (currentColor === 'green') {
        if (hasViolation === 'none' && hasAccident === 'none') {
            explanation = '初回更新で無事故・無違反のため、初回更新者講習を受講し、ブルー免許になります。';
            return { color: 'blue', type: 'first', explanation };
        } else if (hasViolation === 'minor-once' && hasAccident === 'none') {
            explanation = '初回更新で軽微な違反1回のため、初回更新者講習を受講し、ブルー免許になります。';
            return { color: 'blue', type: 'first', explanation };
        } else {
            explanation = '初回更新で重い違反、複数違反、または人身事故があるため、違反運転者講習を受講し、ブルー免許になります。';
            return { color: 'blue', type: 'violation', explanation };
        }
    }
    
    // 免許歴5年未満の場合（初回更新者）
    if (licenseHistory === 'under5') {
        if ((hasViolation === 'none' || hasViolation === 'minor-once') && hasAccident === 'none') {
            explanation = '運転免許歴5年未満かつ軽微な違反1回以下・無事故のため、初回更新者講習を受講し、ブルー免許になります。';
            return { color: 'blue', type: 'first', explanation };
        } else {
            explanation = '運転免許歴5年未満で重い違反、複数違反、または人身事故があるため、違反運転者講習を受講し、ブルー免許になります。';
            return { color: 'blue', type: 'violation', explanation };
        }
    }
    
    // 免許歴5年以上の場合 - ゴールド免許の3つの条件をチェック
    if (goldConditions.canGetGold) {
        // 優良運転者講習
        explanation = `運転免許歴5年以上で、ゴールド免許の3つの条件（①5年以上継続保有 ②過去5年間無事故・無違反 ③重大違反教唆幇助・道路外致死傷なし）を全て満たすため、優良運転者講習を受講し、ゴールド免許になります。有効期間は${getValidityYearsByAge(ageAtNextUpdate)}年です。`;
        return { color: 'gold', type: 'excellent', explanation };
    } else {
        // 条件を満たさない理由を詳細に説明
        let reasons = [];
        if (!goldConditions.fiveYearsContinuous) {
            reasons.push('運転免許歴が5年未満');
        }
        if (!goldConditions.noViolationAccident) {
            if (hasViolation !== 'none') {
                reasons.push('過去5年間に違反あり');
            }
            if (hasAccident !== 'none') {
                reasons.push('過去5年間に人身事故あり');
            }
        }
        if (!goldConditions.noSeriousViolation) {
            reasons.push('重大違反教唆幇助または道路外致死傷あり');
        }
        
        if (hasViolation === 'minor-once' && hasAccident === 'none' && hasSeriousViolation === 'none') {
            // 一般運転者講習
            explanation = `運転免許歴5年以上で軽微な違反1回のみのため、一般運転者講習を受講し、ブルー免許になります。有効期間は${getValidityYearsByAge(ageAtNextUpdate)}年です。（ゴールド免許の条件を満たさない理由: ${reasons.join('、')}）`;
            return { color: 'blue', type: 'general', explanation };
        } else {
            // 違反運転者講習
            explanation = `ゴールド免許の条件を満たさない（${reasons.join('、')}）ため、違反運転者講習を受講し、ブルー免許になります。有効期間は3年です。`;
            return { color: 'blue', type: 'violation', explanation };
        }
    }
}

/**
 * 年齢による有効期間の年数を取得
 */
function getValidityYearsByAge(age) {
    if (age <= 70) {
        return 5;
    } else if (age === 71) {
        return 4;
    } else {
        return 3;
    }
}

/**
 * 有効期間を計算
 */
function calculateValidityPeriod(licenseType, ageAtNextUpdate) {
    if (licenseType === 'first' || licenseType === 'violation') {
        return 3; // 初回更新者、違反運転者は年齢問わず3年
    } else if (licenseType === 'general' || licenseType === 'excellent') {
        return getValidityYearsByAge(ageAtNextUpdate);
    }
    return 3; // デフォルト
}

/**
 * 結果を表示
 */
function displayResult(result) {
    const nextLicenseColorElement = document.getElementById('nextLicenseColor');
    const goldTimelineElement = document.getElementById('goldTimeline');
    const explanationElement = document.getElementById('explanationContent');
    
    // 次回更新時の免許色を表示
    nextLicenseColorElement.className = `license-color ${result.nextLicenseColor}`;
    
    let colorText = '';
    switch(result.nextLicenseColor) {
        case 'gold':
            colorText = '🥇 ゴールド免許';
            break;
        case 'blue':
            colorText = '🔵 ブルー免許';
            break;
        case 'green':
            colorText = '🟢 グリーン免許';
            break;
    }
    
    // 現在の免許証情報も表示
    let currentColorText = '';
    let currentTypeText = '';
    switch(result.currentLicenseColor) {
        case 'gold':
            currentColorText = '🥇 ゴールド免許（優良運転者）';
            break;
        case 'blue-first':
            currentColorText = '🔵 ブルー免許（初回更新者）';
            break;
        case 'blue-general':
            currentColorText = '🔵 ブルー免許（一般運転者）';
            break;
        case 'blue-violation':
            currentColorText = '🔵 ブルー免許（違反運転者）';
            break;
        case 'green':
            currentColorText = '🟢 グリーン免許（新規取得者）';
            break;
        default:
            currentColorText = '🔵 ブルー免許';
            break;
    }
    
    nextLicenseColorElement.innerHTML = `
        <div>${colorText}</div>
        <small>次回更新日: ${formatDateSimple(result.nextUpdateDate)}</small>
        <small>有効期間: ${result.validityPeriod}年（更新時年齢: ${result.ageAtNextUpdate}歳）</small>
        <br><br>
        <div style="font-size: 0.9em; color: #666;">
            <strong>現在:</strong> ${currentColorText}
        </div>
    `;
    
    // ゴールド免許取得タイムラインを表示
    if (result.canGetGold) {
        goldTimelineElement.innerHTML = `
            <div class="timeline-item">
                <strong>🎉 おめでとうございます！</strong><br>
                次回更新時（${formatDateSimple(result.nextUpdateDate)}）にゴールド免許を取得できます。
            </div>
        `;
    } else if (result.goldLicenseDate) {
        const yearsToGold = Math.ceil((result.goldLicenseDate - new Date()) / (365.25 * 24 * 60 * 60 * 1000));
        goldTimelineElement.innerHTML = `
            <div class="timeline-item">
                <strong>ゴールド免許取得予定日:</strong><br>
                ${formatDateSimple(result.goldLicenseDate)}<br>
                <small>あと約${yearsToGold}年後</small>
            </div>
        `;
    } else {
        goldTimelineElement.innerHTML = `
            <div class="timeline-item">
                現在の情報では、ゴールド免許の取得時期を算出できません。
            </div>
        `;
    }
    
    // 計算根拠を表示
    explanationElement.innerHTML = `
        <p><strong>判定根拠:</strong></p>
        <p>${result.explanation}</p>
        <br>
        <p><strong>ゴールド免許の3つの条件チェック:</strong></p>
        <ul>
            <li>①運転免許証を5年以上継続保有: ${result.goldConditions?.fiveYearsContinuous ? '✅ 満たしている' : '❌ 満たしていない'}</li>
            <li>②誕生日の41日前から過去5年間無事故・無違反: ${result.goldConditions?.noViolationAccident ? '✅ 満たしている' : '❌ 満たしていない'}</li>
            <li>③重大違反教唆幇助・道路外致死傷なし: ${result.goldConditions?.noSeriousViolation ? '✅ 満たしている' : '❌ 満たしていない'}</li>
        </ul>
        <br>
        <p><strong>判定期間（起算日から過去5年間）:</strong></p>
        <p>${formatDateSimple(result.judgmentPeriod.start)} ～ ${formatDateSimple(result.judgmentPeriod.end)}</p>
        <small>※ 起算日は更新期間満了日の41日前です</small>
        <br><br>
        <p><strong>運転免許歴:</strong> ${result.licenseHistory === 'under5' ? '5年未満' : '5年以上'}</p>
    `;
}

/**
 * 日付を読みやすい形式でフォーマット（曜日なし）
 */
function formatDateSimple(date) {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return `${year}年${month}月${day}日`;
}

/**
 * 日付を読みやすい形式でフォーマット（後方互換用）
 */
function formatDate(date) {
    return formatDateSimple(date);
}

/**
 * エラーメッセージを表示
 */
function showErrorMessage(message) {
    // 既存のエラーメッセージを削除
    const existingError = document.querySelector('.error-message');
    if (existingError) {
        existingError.remove();
    }
    
    // 新しいエラーメッセージを作成
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;
    
    // フォームの前に挿入
    const form = document.getElementById('licenseForm');
    form.parentNode.insertBefore(errorDiv, form);
    
    // エラーメッセージにスクロール
    errorDiv.scrollIntoView({ behavior: 'smooth' });
}

/**
 * ゴールド免許取得可能日を計算
 */
function calculateGoldLicenseDate(birthday, lastViolation, licenseHistory, hasViolation, hasAccident, hasSeriousViolation) {
    // 免許歴5年未満の場合
    if (licenseHistory === 'under5') {
        // 次々回の更新でゴールド取得可能（免許歴5年以上になってから）
        const nextUpdate = new Date(birthday);
        nextUpdate.setFullYear(nextUpdate.getFullYear() + 6); // 3年後に更新、さらに3年後
        nextUpdate.setMonth(birthday.getMonth() + 1);
        return nextUpdate;
    }
    
    // 重大違反教唆幇助・道路外致死傷がある場合は計算不可
    if (hasSeriousViolation === 'has') {
        return null; // 具体的な期間が不明なため
    }
    
    // 人身事故がある場合は計算不可
    if (hasAccident === 'has') {
        return null; // 具体的な期間が不明なため
    }
    
    // 違反歴がない場合、次回更新でゴールド取得可能
    if (hasViolation === 'none') {
        return null; // 次回で取得可能
    }
    
    // 軽微な違反1回の場合、次回更新でゴールド取得可能（5年経過すれば）
    if (hasViolation === 'minor-once' && lastViolation) {
        const fiveYearsAfterViolation = new Date(lastViolation);
        fiveYearsAfterViolation.setFullYear(fiveYearsAfterViolation.getFullYear() + 5);
        
        // その後の最初の誕生日1か月後を見つける
        let goldDate = new Date(birthday);
        goldDate.setFullYear(fiveYearsAfterViolation.getFullYear());
        goldDate.setMonth(birthday.getMonth() + 1);
        
        while (goldDate < fiveYearsAfterViolation) {
            goldDate.setFullYear(goldDate.getFullYear() + 1);
        }
        
        return goldDate;
    }
    
    // 重い違反または複数違反の場合も同様
    if (hasViolation === 'multiple' && lastViolation) {
        const fiveYearsAfterViolation = new Date(lastViolation);
        fiveYearsAfterViolation.setFullYear(fiveYearsAfterViolation.getFullYear() + 5);
        
        let goldDate = new Date(birthday);
        goldDate.setFullYear(fiveYearsAfterViolation.getFullYear());
        goldDate.setMonth(birthday.getMonth() + 1);
        
        while (goldDate < fiveYearsAfterViolation) {
            goldDate.setFullYear(goldDate.getFullYear() + 1);
        }
        
        return goldDate;
    }
    
    return null;
}
