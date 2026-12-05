const statusEl = document.getElementById('statusMsg');
const hintEl = document.getElementById('tabHint');
const syncBoxEl = document.getElementById('syncBox');
const turnPillEl = document.getElementById('liveTurnPill');
const tvPillEl = document.getElementById('tvStatusPill');
const mobilePillEl = document.getElementById('mobileStatusPill');
const openWinCountEl = document.getElementById('openWindowsCount');

function setStatus(msg, isError = false) {
  statusEl.textContent = msg;
  statusEl.classList.toggle('err', isError);
}

function hydrateDetachedBadges(openList = []) {
  const openSet = new Set(openList);
  document.querySelectorAll('[data-detach-key]').forEach(btn => {
    const isOpen = openSet.has(btn.dataset.detachKey);
    btn.classList.toggle('is-open', isOpen);
    const badge = btn.querySelector('.open-badge');
    if (badge) badge.hidden = !isOpen;
  });
  if (openWinCountEl) {
    const count = openSet.size;
    openWinCountEl.hidden = count === 0;
    openWinCountEl.textContent = count === 1 ? '1 abierta' : `${count} abiertas`;
  }
}

function hydrateLiveHeader() {
  chrome.storage.local.get(['rondaLiveState', 'rondaMobileStatus'], data => {
    const st = data?.rondaLiveState;
    if (st && Array.isArray(st.combatants) && st.combatants.length) {
      const active = st.combatants.find(c => c.id === st.activeTurnId) || st.combatants[0];
      const round = st.round || 1;
      turnPillEl.textContent = `R${round} · ${active?.name || 'Listo'}`;
    }
    const mob = data?.rondaMobileStatus;
    if (mob && mob.status === 'open') {
      mobilePillEl.textContent = mob.count > 0
        ? `Celulares: ${mob.code} (${mob.count})`
        : `Sala: ${mob.code}`;
      mobilePillEl.classList.add('live');
    } else {
      mobilePillEl.textContent = 'Celulares: Offline';
      mobilePillEl.classList.remove('live');
    }
  });

  chrome.runtime.sendMessage({ type: 'RONDA_GET_WORKSPACE_STATUS' }, res => {
    if (chrome.runtime.lastError || !res?.ok) return;
    tvPillEl.textContent = res.hasPlayerMap ? 'TV: Abierto' : 'TV: Cerrado';
    tvPillEl.classList.toggle('live', !!res.hasPlayerMap);
    hydrateDetachedBadges(res.openDetached || []);
    if (res.activeTabIsNivel20) {
      syncBoxEl.classList.add('is-n20');
      hintEl.hidden = false;
    }
  });
}

function sendAndClose(payload) {
  chrome.runtime.sendMessage(payload, () => {
    void chrome.runtime.lastError;
    window.close();
  });
}

document.getElementById('launchDualScreenBtn').addEventListener('click', () => {
  sendAndClose({ type: 'RONDA_LAUNCH_DUAL_SCREEN' });
});

document.getElementById('openSidePanel').addEventListener('click', async () => {
  try {
    const win = await chrome.windows.getCurrent();
    await chrome.sidePanel.open({ windowId: win.id });
    window.close();
  } catch (err) {
    setStatus('No se pudo abrir el Panel Lateral: ' + (err?.message || ''), true);
  }
});

document.getElementById('openFullTab').addEventListener('click', () => {
  sendAndClose({ type: 'RONDA_OPEN_FULL_TAB' });
});

document.getElementById('openDmMapPopupBtn').addEventListener('click', () => {
  sendAndClose({ type: 'RONDA_OPEN_DM_MAP_TAB' });
});

document.getElementById('openPlayerMapPopupBtn').addEventListener('click', () => {
  sendAndClose({ type: 'RONDA_OPEN_PLAYER_MAP_TAB' });
});

document.querySelectorAll('[data-detach-key]').forEach(btn => {
  btn.addEventListener('click', () => {
    sendAndClose({ type: 'RONDA_OPEN_DETACHED_VIEW', key: btn.dataset.detachKey });
  });
});

document.getElementById('openMobileGuidePopupBtn').addEventListener('click', () => {
  sendAndClose({ type: 'RONDA_OPEN_MOBILE_GUIDE_TAB' });
});

document.getElementById('syncBtn').addEventListener('click', async () => {
  setStatus('Leyendo ficha abierta en Nivel20…');
  const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.runtime.sendMessage(
    { type: 'RONDA_SYNC_FROM_NIVEL20', tabId: activeTab?.id },
    res => {
      if (chrome.runtime.lastError) {
        setStatus(chrome.runtime.lastError.message, true);
        return;
      }
      if (res?.ok && Array.isArray(res.characters) && res.characters.length) {
        if (res.mode === 'campaign' && res.characters.length > 1) {
          const withImgs = res.characters.filter(c => c.avatar).length;
          setStatus(`✓ ${res.characters.length} personajes sincronizados (${withImgs} retratos).`);
        } else {
          const c = res.characters[0];
          const bits = [
            c.hp != null ? `PG ${c.hp}/${c.maxHp}` : null,
            c.ac != null ? `CA ${c.ac}` : null,
            c.avatar ? 'retrato' : null
          ].filter(Boolean);
          setStatus(`✓ ${c.name} sincronizado (${bits.join(' · ') || 'actualizado'}).`);
        }
      } else {
        setStatus(res?.error || 'Abrí una ficha en nivel20.com primero.', true);
      }
    }
  );
});

hydrateLiveHeader();
