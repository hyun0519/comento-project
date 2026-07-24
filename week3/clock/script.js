(function () {
  'use strict';

  // 과제 요구사항 상수에 맞춘 CONFIG 객체
  const CONFIG = {
    BATTERY: {
      INITIAL: 100,
      DRAIN_INTERVAL_MS: 1000, // FR1: 1초에 1%씩 정확히 감소
      DRAIN_AMOUNT: 1,
      WARNING_LEVEL: 20
    },
    ALARM: {
      MAX_LIMIT: 3, // FR3: 최대 3개 알람
      STORAGE_KEY: 'app_dashboard_alarms'
    }
  };

  // 중앙 상태 관리
  const state = {
    battery: CONFIG.BATTERY.INITIAL,
    alarms: [],
    selectedTimeZone: 'America/New_York',
    selectedCityLabel: '뉴욕 (미국)',
    timers: {
      clock: null,
      battery: null
    }
  };

  // DOM 객체 맵
  const DOM = {
    clockTime: document.getElementById('clockTime'),
    clockDate: document.getElementById('clockDate'),
    batteryFill: document.getElementById('batteryFill'),
    batteryText: document.getElementById('batteryText'),
    alarmForm: document.getElementById('alarmForm'),
    alarmHour: document.getElementById('alarmHour'),
    alarmMinute: document.getElementById('alarmMinute'),
    alarmSecond: document.getElementById('alarmSecond'),
    alarmList: document.getElementById('alarmList'),
    alarmCount: document.getElementById('alarmCount'),
    worldCitySelect: document.getElementById('worldCitySelect'),
    worldCityName: document.getElementById('worldCityName'),
    worldClockTime: document.getElementById('worldClockTime'),
    worldClockDate: document.getElementById('worldClockDate'),
    timeDiffBadge: document.getElementById('timeDiffBadge'),
    powerOffLayer: document.getElementById('powerOffLayer'),
    toastContainer: document.getElementById('toastContainer')
  };

  const padZero = (num) => String(num).padStart(2, '0');

  function showToast(message, isWarning = false) {
    const toast = document.createElement('div');
    toast.className = `toast ${isWarning ? 'toast--warning' : ''}`.trim();
    toast.textContent = message;

    DOM.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  function updateClock() {
    const now = new Date();
    const hours = padZero(now.getHours());
    const minutes = padZero(now.getMinutes());
    const seconds = padZero(now.getSeconds());

    DOM.clockTime.textContent = `${hours}:${minutes}:${seconds}`;

    const year = now.getFullYear();
    const month = padZero(now.getMonth() + 1);
    const date = padZero(now.getDate());
    const dayNames = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
    const day = dayNames[now.getDay()];

    DOM.clockDate.textContent = `${year}년 ${month}월 ${date}일 ${day}`;

    // 알람 시간 검사
    checkAlarms(`${hours}:${minutes}:${seconds}`);

    // FR4: 세계 시각 동시 업데이트
    updateWorldClock(now);
  }

  function updateBatteryUI() {
    DOM.batteryText.textContent = `${state.battery}%`;
    DOM.batteryFill.style.width = `${state.battery}%`;

    if (state.battery <= CONFIG.BATTERY.WARNING_LEVEL) {
      DOM.batteryFill.classList.add('battery-indicator__fill--warning');
    } else {
      DOM.batteryFill.classList.remove('battery-indicator__fill--warning');
    }

    // FR2: 배터리 0% 시 전원 꺼짐 및 시간 표시 소멸
    if (state.battery <= 0) {
      handlePowerOff();
    }
  }

  function handlePowerOff() {
    clearInterval(state.timers.clock);
    clearInterval(state.timers.battery);
    
    // FR2: 시간 텍스트 제거 및 화면 전체 검은색 레이어 출력
    DOM.clockTime.textContent = '';
    DOM.clockDate.textContent = '';
    DOM.worldClockTime.textContent = '';
    DOM.worldClockDate.textContent = '';
    DOM.powerOffLayer.classList.add('power-off-layer--active');
    DOM.powerOffLayer.setAttribute('aria-hidden', 'false');
  }

  function updateWorldClock(now = new Date()) {
    try {
      // Intl API를 이용해 선택된 타임존의 실시간 시간 추출
      const timeFormatter = new Intl.DateTimeFormat('ko-KR', {
        timeZone: state.selectedTimeZone,
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });

      const dateFormatter = new Intl.DateTimeFormat('ko-KR', {
        timeZone: state.selectedTimeZone,
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'short'
      });

      DOM.worldClockTime.textContent = timeFormatter.format(now);
      DOM.worldClockDate.textContent = dateFormatter.format(now);

      // 한국(KST) 대비 시차 계산
      calculateTimeDifference(now);
    } catch (e) {
      DOM.worldClockTime.textContent = '시간 불러오기 실패';
    }
  }

  function calculateTimeDifference(now) {
    // 한국 시각과 대상 타임존 시각의 시간 차이 계산
    const kstString = now.toLocaleString('en-US', { timeZone: 'Asia/Seoul' });
    const targetString = now.toLocaleString('en-US', { timeZone: state.selectedTimeZone });

    const kstDate = new Date(kstString);
    const targetDate = new Date(targetString);

    const diffInHours = Math.round((targetDate - kstDate) / (1000 * 60 * 60));

    if (diffInHours === 0) {
      DOM.timeDiffBadge.textContent = '한국과 시차가 없습니다 (동일 시각)';
    } else if (diffInHours > 0) {
      DOM.timeDiffBadge.textContent = `한국보다 ${diffInHours}시간 빠릅니다`;
    } else {
      DOM.timeDiffBadge.textContent = `한국보다 ${Math.abs(diffInHours)}시간 늦습니다`;
    }
  }

  function handleCityChange(e) {
    state.selectedTimeZone = e.target.value;
    const selectedOption = e.target.options[e.target.selectedIndex];
    state.selectedCityLabel = selectedOption.textContent;
    DOM.worldCityName.textContent = state.selectedCityLabel;

    updateWorldClock();
  }

  function loadAlarms() {
    const stored = localStorage.getItem(CONFIG.ALARM.STORAGE_KEY);
    if (stored) {
      try {
        state.alarms = JSON.parse(stored);
      } catch (e) {
        state.alarms = [];
      }
    }
  }

  function saveAlarms() {
    localStorage.setItem(CONFIG.ALARM.STORAGE_KEY, JSON.stringify(state.alarms));
  }

  function renderAlarms() {
    DOM.alarmCount.textContent = `(${state.alarms.length}/${CONFIG.ALARM.MAX_LIMIT})`;
    DOM.alarmList.innerHTML = '';

    if (state.alarms.length === 0) {
      const emptyLi = document.createElement('li');
      emptyLi.className = 'alarm-list__item alarm-list__item--empty';
      emptyLi.textContent = '등록된 알람이 없습니다.';
      DOM.alarmList.appendChild(emptyLi);
      return;
    }

    const fragment = document.createDocumentFragment();
    state.alarms.forEach((alarm) => {
      const li = document.createElement('li');
      li.className = 'alarm-list__item';
      li.innerHTML = `
        <span class="alarm-list__time">${alarm.time}</span>
        <button type="button" class="btn btn--danger" data-id="${alarm.id}">삭제</button>
      `;
      fragment.appendChild(li);
    });
    DOM.alarmList.appendChild(fragment);
  }

  function handleAddAlarm(e) {
    e.preventDefault();

    const h = parseInt(DOM.alarmHour.value, 10);
    const m = parseInt(DOM.alarmMinute.value, 10);
    const s = parseInt(DOM.alarmSecond.value, 10);

    if (isNaN(h) || isNaN(m) || isNaN(s) || h < 0 || h > 23 || m < 0 || m > 59 || s < 0 || s > 59) {
      showToast('올바른 시(0-23), 분(0-59), 초(0-59)를 입력해 주세요.', true);
      return;
    }

    if (state.alarms.length >= CONFIG.ALARM.MAX_LIMIT) {
      showToast(`알람은 최대 ${CONFIG.ALARM.MAX_LIMIT}개까지만 등록 가능합니다.`, true);
      return;
    }

    const formattedTime = `${padZero(h)}:${padZero(m)}:${padZero(s)}`;

    if (state.alarms.some(a => a.time === formattedTime)) {
      showToast('이미 동일한 시간에 설정된 알람이 존재합니다.', true);
      return;
    }

    state.alarms.push({ id: Date.now(), time: formattedTime });
    saveAlarms();
    renderAlarms();
    DOM.alarmForm.reset();
    showToast(`알람이 설정되었습니다: ${formattedTime}`);
  }

  function handleRemoveAlarm(e) {
    const btn = e.target.closest('button[data-id]');
    if (!btn) return;

    const id = Number(btn.dataset.id);
    state.alarms = state.alarms.filter((item) => item.id !== id);
    saveAlarms();
    renderAlarms();
    showToast('알람이 삭제되었습니다.');
  }

  function checkAlarms(currentHMS) {
    const matched = state.alarms.some((a) => a.time === currentHMS);
    if (matched) {
      showToast(`⏰ [알람] 설정하신 시간(${currentHMS})입니다!`, true);
    }
  }

  function init() {
    loadAlarms();
    renderAlarms();

    updateClock();
    updateBatteryUI();

    // FR1: 1초에 1%씩 감소
    state.timers.clock = setInterval(updateClock, 1000);
    state.timers.battery = setInterval(() => {
      if (state.battery > 0) {
        state.battery -= CONFIG.BATTERY.DRAIN_AMOUNT;
        updateBatteryUI();
      }
    }, CONFIG.BATTERY.DRAIN_INTERVAL_MS);

    // 이벤트 리스너 등록
    DOM.alarmForm.addEventListener('submit', handleAddAlarm);
    DOM.alarmList.addEventListener('click', handleRemoveAlarm);
    DOM.worldCitySelect.addEventListener('change', handleCityChange);
  }

  // DOM 로드 완료 상태를 미리 확인하여 타이머가 즉시 실행되도록 보장
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();