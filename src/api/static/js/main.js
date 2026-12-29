import {chartBuilders} from './chart-builders.js';

const charts = {};

function parsePath(pathname, search) {
  const tabId = pathname.slice(1).split('/')[0];
  const params = new URLSearchParams(search);
  return {
    tabId: tabId,
    talentName: params.get('name') || 'Calliope',
    params: params
  }
}

function clearCharts() {
  Object.values(charts).forEach(chart => { if (chart) chart.dispose();});
  Object.keys(charts).forEach(k => delete charts[k]);
}

function clearTabContent() {
  clearCharts();
  document.getElementById('cards-area').innerHTML = '';
  document.getElementById('links-area').innerHTML = '';
  document.getElementById('about-area').innerHTML = '';
  document.getElementById('contact-area').innerHTML = '';
}

(function () {
  const ENDPOINTS = {
    header: '/api/header-info',
    lastUpdate: '/api/last_update'
  };

  function tick(ms = 0) {
    return new Promise(r => setTimeout(r, ms));
  }

  function escapeHtml(s = '') {
    return String(s).replace(/[&<>"']/g, m => ({'&': '&amp;', '<': '&lt;', '>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

function getCSSVar(name) {
  const color = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return `oklch(${color})`;
}

function renderLinks(linksInfo) {
  const html = linksInfo.map(([channelTitle, channelURL, iconUrl]) => `
    <a href="${channelURL}" class="flex items-center gap-3 p-2 hover:bg-base-200 transition-colors" target="_blank" rel="noopener">
      <img src="${iconUrl}" referrerpolicy="no-referrer" class="w-10 h-10 rounded-full object-cover" />
      <span class="text-sm font-medium">${channelTitle}</span>
    </a>
  `).join("");
  const container = document.getElementById('links-area');
  container.innerHTML = `
    <div class="card bg-base-200 border border-base-200 shadow-sm flex flex-col divide-y-2 divide-base-content/10">
      <div class="p-2 text-sm font-semibold text-base-content/60">Channel links (opens in a new tab)</div>
      ${html}
    </div> 
    `;
}

function updateSelectorColor(){
  const selector = document.getElementById('talent-selector');
  const selectedOption = selector.options[selector.selectedIndex];
  const color = selectedOption.dataset.color;

  selector.style.borderColor = `${color}`;
  selector.style.boxShadow = `0 0 0 2px ${color}40`;
  selector.style.outlineColor = `${color}00`;
}

const headerEl = document.getElementById('header-info');
async function loadHeader() {
  try {
    const res = await fetch(ENDPOINTS.header, {cache: 'no-cache'});
    if (!res.ok) throw new Error('Header fetch failed');
    const contentType = res.headers.get('content-type') || '';
    let txt = '';
    if (contentType.includes('application/json')) {
      const json = await res.json();
      txt = (json.text ?? JSON.stringify(json));
    } else {
      txt = await res.text();
    }
    headerEl.textContent = txt;
  } catch (e) {
    headerEl.textContent = '—';
    console.warn('Header load error', e);
  }
}
loadHeader();

const lastUpdateEl = document.getElementById('last-update-info');
async function loadLastUpdateInfo() {
  try {
    const res = await fetch(ENDPOINTS.lastUpdate, {cache: 'no-cache'});
    if (!res.ok) throw new Error('Last update info fetch failed');
    const contentType = res.headers.get('content-type') || '';
    let txt = '';
    if (contentType.includes('application/json')) {
      const json = await res.json();
      txt = (json.text ?? JSON.stringify(json));
    } else {
      txt = await res.text();
    }
    lastUpdateEl.textContent = txt;
  } catch (e) {
    lastUpdateEl.textContent = e;
    console.warn('Last update info load error', e);
  }
}
loadLastUpdateInfo();

const pageSelector = document.getElementById('page-selector');
const cardsArea = document.getElementById('cards-area');

let currentFetchController = null;

function showSkeletons(count = 3) {
  for (let i=0;i<count;i++) {
    const cardEl = document.createElement('article');
    cardEl.className = 'card bg-base-200 border border-base-200 p-4 shadow-sm transition-opacity fade';
    cardEl.style.opacity = '0';
    cardEl.innerHTML = `
      <div class="relative">
        <div class="w-full" style="height:512px;"></div>
        <div class="flex flex-col absolute inset-0 items-center justify-center">
          <span class="loading loading-dots loading-xl mr-2"></span>
          This might take a few seconds...
        </div>
      </div>
    `;
    cardsArea.appendChild(cardEl);
    requestAnimationFrame(() => {
      cardEl.style.opacity = '1';
    });
  }
}

async function renderCard(card, signal) {
  const cardEl = document.createElement('article');
  cardEl.className = 'card bg-base-200 border border-base-200 p-2 shadow-sm';
  cardEl.style.opacity = '0';
  cardEl.innerHTML = `
    <div class="relative">
      <div id="chart-${card.id}" class="w-full" style="height:512px;"></div>
      <div id="loader-${card.id}" class="absolute inset-0 flex items-center justify-center">
        <div class="h-10 w-10 rounded-full skeleton"></div>
      </div>
    </div>
  `;
  cardsArea.appendChild(cardEl);
  requestAnimationFrame(() => {
    cardEl.style.opacity = '1';
  });

  try {
    await tick(10);
    if (signal.aborted) return;
    const chartDiv = cardEl.querySelector(`#chart-${card.id}`);
    if (!chartDiv) return;
    let chart;
    if (localStorage.getItem("theme") === "dark") {
      chart = echarts.init(chartDiv, 'dark');
      chart.setOption({ backgroundColor: getCSSVar('--b2') }, { notMerge: true });
    } else {
      chart = echarts.init(chartDiv);
    }
    charts[card.id] = chart;
    chart.setOption(chartBuilders[card.builder](card.data));
  } catch (e) {
    console.warn('Chart init failed for card.id ', card.id, e);
  } finally {
    const loader = cardEl.querySelector(`#loader-${card.id}`);
    if (loader) loader.style.display = 'none';
  }
  window.chartWidth = Object.values(charts).find(c => c)?.getWidth() ?? 300;
}

async function loadCharts(url, signal) {
  const response = await fetch(url, {
    headers: {Accept: 'application/x-ndjson'}, signal, cache: 'no-cache'
  });
  if (!response.ok) throw new Error('Chart request failed');

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = '';
  let first = true;
  while (!signal.aborted) {
    const {value, done} = await reader.read();
    if (done) {
      if (first || pending.trim()) throw new Error('Incomplete chart stream');
      return;
    }
    const lines = (pending + value).split('\n');
    pending = lines.pop();
    for (const line of lines) {
      if (signal.aborted) return;
      if (!line.trim()) continue;
      const card = JSON.parse(line);
      if (first) {
        cardsArea.innerHTML = '';
        first = false;
      }
      if (card.linksInfo) {
        renderLinks(card.linksInfo);
      } else {
        await renderCard(card, signal);
      }
    }
  }
}

async function loadTab(tabId, talentName) {
  currentFetchController?.abort();
  currentFetchController = new AbortController();
  const signal = currentFetchController.signal;

  clearTabContent();
  if (tabId !== 'talent') document.getElementById('controls-area').innerHTML = '';
  try {
    if (tabId === 'about') {
      const res = await fetch('/api/about', {signal, cache: 'no-cache'});
      if (!res.ok) throw new Error('about_the_data fetch failed');
      const data = await res.text();
      document.getElementById('about-area').innerHTML = data;
      return
    }
    if (tabId === 'contact') {
      const res = await fetch('/api/contact', {signal, cache: 'no-cache'});
      if (!res.ok) throw new Error('contact fetch failed');
      const data = await res.text();
      document.getElementById('contact-area').innerHTML = data;
      return
    }
    showSkeletons(2);
    if (tabId === 'talent' && !document.getElementById('talent-selector')) {
      const res1 = await fetch('/api/talent_selector', {signal, cache: 'no-cache'});
      if (!res1.ok) throw new Error('selector fetch failed');
      const selectorData = await res1.json()
      document.getElementById('controls-area').innerHTML = `
        <select class="select select-bordered w-full text-center text-lg font-semibold" style="padding-left: 2.4rem" id="talent-selector" aria-label="Talent">
          ${selectorData.options.map(opt => `
            <option value="${opt.value}" data-color="${opt.color}">${opt.label}</option>`).join("")}
        </select>
      `;
    }

    let url = `/api/tab/${encodeURIComponent(tabId)}`;
    if (tabId === 'talent') {
      const selector = document.getElementById('talent-selector');
      const match = Array.from(selector.options).find(
        option => option.value.toLowerCase() === talentName?.toLowerCase()
      );
      talentName = match?.value ?? 'Calliope';
      selector.value = talentName;
      url += `?name=${encodeURIComponent(talentName)}`;
      window.history.replaceState({}, '', `/talent?name=${encodeURIComponent(talentName)}`);
      updateSelectorColor();
    }

    await loadCharts(url, signal);
  } catch (err) {
    if (signal.aborted || err.name === 'AbortError') {
      return;
    }
    console.error('Load tab failed:', err);
    currentFetchController.abort();
    if (!Object.keys(charts).length) cardsArea.innerHTML = '';
    cardsArea.insertAdjacentHTML('beforeend', '<div class="text-warning">Failed to load content.</div>');
  } finally {
    if (currentFetchController?.signal === signal) currentFetchController = null;
  }

}

function loadCurrentPage() {
  const {tabId, talentName} = parsePath(window.location.pathname, window.location.search);
  pageSelector.value = tabId;
  if (pageSelector.selectedIndex === -1) {
    pageSelector.value = 'overview';
    window.history.replaceState({}, '', '/overview');
  }
  return loadTab(pageSelector.value, pageSelector.value === 'talent' ? talentName : null);
}

pageSelector.addEventListener('change', () => {
  const query = pageSelector.value === 'talent' ? '?name=Calliope' : '';
  window.history.pushState({}, '', '/' + pageSelector.value + query);
  loadCurrentPage();
});

document.addEventListener('DOMContentLoaded', loadCurrentPage);
window.addEventListener('popstate', loadCurrentPage);

document.getElementById("theme-toggle").addEventListener("change", (e) => {
  const theme = e.target.checked ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("theme", theme);
  loadCurrentPage();
});

document.getElementById('controls-area').addEventListener('change', (event) => {
  if (event.target.id === 'talent-selector') {
    window.history.pushState({}, '', `/talent?name=${encodeURIComponent(event.target.value)}`);
    loadCurrentPage();
  }
});

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    Object.values(charts).forEach(c => c && c.resize && c.resize());
  }, 100);
});

document.getElementById('about-link').addEventListener('click', (e) => {
  e.preventDefault();
  window.history.pushState({}, '', `/about`);
  loadCurrentPage();
});

document.getElementById('contact-link').addEventListener('click', (e) => {
  e.preventDefault();
  window.history.pushState({}, '', `/contact`);
  loadCurrentPage();
});

window.__dashboard = { loadTab, loadHeader };
})();
