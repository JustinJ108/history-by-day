/**
 * History by Day - daily carousel
 * Loads data.json (built from the source .docx files) and shows one day at a time.
 */
(function () {
  'use strict';

  var MONTHS = [
    'January','February','March','April','May','June',
    'July','August','September','October','November','December'
  ];
  var MONTH_NUM = {};
  MONTHS.forEach(function (m, i) { MONTH_NUM[m] = i + 1; });

  // DOM
  var prevBtn = document.getElementById('prevBtn');
  var nextBtn = document.getElementById('nextBtn');
  var todayBtn = document.getElementById('todayBtn');
  var randomBtn = document.getElementById('randomBtn');
  var daySelect = document.getElementById('daySelect');
  var positionLabel = document.getElementById('positionLabel');
  var card = document.getElementById('card');
  var cardMonth = document.getElementById('cardMonth');
  var cardDate = document.getElementById('cardDate');
  var cardNote = document.getElementById('cardNote');
  var entriesEl = document.getElementById('entries');
  var emptyState = document.getElementById('emptyState');

  var calendar = [];      // [{key, month, month_num, day, hasData}]
  var byKey = {};         // key -> day object from data
  var indexByKey = {};    // key -> index in calendar
  var currentIndex = 0;
  var isAnimating = false;

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function keyFor(monthNum, day) { return pad2(monthNum) + '-' + pad2(day); }

  function daysInMonth(monthNum) {
    // Use a leap year (2024) so Feb has 29
    return new Date(2024, monthNum, 0).getDate();
  }

  function buildCalendar() {
    calendar = [];
    for (var m = 1; m <= 12; m++) {
      var dim = daysInMonth(m);
      for (var d = 1; d <= dim; d++) {
        var k = keyFor(m, d);
        calendar.push({
          key: k,
          month: MONTHS[m - 1],
          month_num: m,
          day: d,
          hasData: !!byKey[k]
        });
      }
    }
    indexByKey = {};
    calendar.forEach(function (item, i) { indexByKey[item.key] = i; });
  }

  function populateSelect() {
    // Group by month for readability
    daySelect.innerHTML = '';
    var currentMonth = -1;
    var group = null;
    calendar.forEach(function (item) {
      if (item.month_num !== currentMonth) {
        currentMonth = item.month_num;
        group = document.createElement('optgroup');
        group.label = item.month;
        daySelect.appendChild(group);
      }
      var opt = document.createElement('option');
      opt.value = item.key;
      var label = item.month + ' ' + item.day;
      if (!item.hasData) label += ' (no entry yet)';
      opt.textContent = label;
      group.appendChild(opt);
    });
  }

  function entryCountText(dayObj) {
    var n = (dayObj && dayObj.entries) ? dayObj.entries.length : 0;
    if (n === 0) return 'No entries';
    return n + (n === 1 ? ' entry' : ' entries');
  }

  function render(index, animate) {
    if (index < 0 || index >= calendar.length) return;
    currentIndex = index;
    var cal = calendar[index];
    var dayObj = byKey[cal.key] || null;

    var doRender = function () {
      cardMonth.textContent = cal.month;
      cardDate.textContent = cal.month + ' ' + cal.day;
      daySelect.value = cal.key;

      // note
      var note = (dayObj && dayObj.note) ? dayObj.note.trim() : '';
      cardNote.textContent = note;
      cardNote.style.display = note ? '' : 'none';

      // entries
      entriesEl.innerHTML = '';
      var entries = (dayObj && dayObj.entries) ? dayObj.entries : [];
      if (entries.length === 0) {
        emptyState.hidden = false;
      } else {
        emptyState.hidden = true;
        entries.forEach(function (e) {
          var item = document.createElement('article');
          item.className = 'entry';

          var year = document.createElement('p');
          year.className = 'entry-year';
          year.textContent = e.year ? String(e.year) : '';
          item.appendChild(year);

          var text = document.createElement('p');
          text.className = 'entry-text';
          text.textContent = e.text || '';
          item.appendChild(text);

          entriesEl.appendChild(item);
        });
      }

      // position
      var pos = 'Day ' + (index + 1) + ' of ' + calendar.length;
      pos += ' \u00b7 ' + entryCountText(dayObj);
      positionLabel.textContent = pos;

      // update hash (without scrolling)
      var newHash = '#' + cal.key;
      if (location.hash !== newHash) {
        history.replaceState(null, '', newHash);
      }

      // focus management: keep focus off the card jump but allow keyboard users continuity
    };

    if (animate && !prefersReducedMotion()) {
      card.classList.add('is-leaving');
      isAnimating = true;
      setTimeout(function () {
        doRender();
        // force reflow then remove class for fade-in
        void card.offsetWidth;
        card.classList.remove('is-leaving');
        isAnimating = false;
      }, 180);
    } else {
      card.classList.remove('is-leaving');
      doRender();
    }
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function goToIndex(index, animate) {
    var total = calendar.length;
    if (total === 0) return;
    // wrap around
    var i = ((index % total) + total) % total;
    render(i, animate !== false);
  }

  function goToKey(key, animate) {
    if (indexByKey.hasOwnProperty(key)) {
      goToIndex(indexByKey[key], animate);
      return true;
    }
    return false;
  }

  function goToToday(animate) {
    var now = new Date();
    var k = keyFor(now.getMonth() + 1, now.getDate());
    if (!goToKey(k, animate)) {
      goToIndex(0, animate);
    }
  }

  function goToRandom() {
    // Prefer days that have data
    var withData = [];
    for (var i = 0; i < calendar.length; i++) {
      if (calendar[i].hasData) withData.push(i);
    }
    var pool = withData.length > 0 ? withData : calendar.map(function (_, i) { return i; });
    if (pool.length === 0) return;
    // avoid picking the same day
    var pick = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && pick === currentIndex) {
      pick = pool[(pool.indexOf(pick) + 1) % pool.length];
    }
    goToIndex(pick, true);
  }

  function parseHash() {
    var h = (location.hash || '').replace(/^#/, '').trim();
    // accept MM-DD
    var m = h.match(/^(\d{1,2})-(\d{1,2})$/);
    if (m) return keyFor(parseInt(m[1], 10), parseInt(m[2], 10));
    return null;
  }

  function wireEvents() {
    prevBtn.addEventListener('click', function () { goToIndex(currentIndex - 1); });
    nextBtn.addEventListener('click', function () { goToIndex(currentIndex + 1); });
    todayBtn.addEventListener('click', function () { goToToday(true); });
    randomBtn.addEventListener('click', function () { goToRandom(); });

    daySelect.addEventListener('change', function () {
      goToKey(daySelect.value, true);
    });

    document.addEventListener('keydown', function (e) {
      if (e.defaultPrevented) return;
      // ignore when typing in inputs/selects/textareas/contenteditable
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToIndex(currentIndex - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToIndex(currentIndex + 1);
      }
    });

    window.addEventListener('hashchange', function () {
      var k = parseHash();
      if (k && indexByKey.hasOwnProperty(k) && indexByKey[k] !== currentIndex) {
        goToIndex(indexByKey[k], false);
      }
    });
  }

  function showError(msg) {
    cardMonth.textContent = '';
    cardDate.textContent = 'Could not load entries';
    cardNote.textContent = '';
    cardNote.style.display = 'none';
    entriesEl.innerHTML = '';
    emptyState.hidden = false;
    var t = emptyState.querySelector('.empty-title');
    var b = emptyState.querySelector('.empty-body');
    if (t) t.textContent = 'Data could not be loaded.';
    if (b) b.textContent = msg;
  }

  function normalizeData(data) {
    // data.days is an array of {key, month, month_num, day, note, entries:[{year,text}]}
    byKey = {};
    if (!data || !Array.isArray(data.days)) return;
    data.days.forEach(function (d) {
      if (!d || !d.key) return;
      // normalize key
      var k = d.key;
      byKey[k] = d;
    });
  }

  function init() {
    wireEvents();
    fetch('data.json', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status + ' when loading data.json');
        return res.json();
      })
      .then(function (data) {
        normalizeData(data);
        buildCalendar();
        populateSelect();

        // initial day: hash > today > first day with data > Jan 1
        var hashKey = parseHash();
        if (hashKey && indexByKey.hasOwnProperty(hashKey)) {
          goToIndex(indexByKey[hashKey], false);
          return;
        }
        // default to today
        var now = new Date();
        var todayKey = keyFor(now.getMonth() + 1, now.getDate());
        if (indexByKey.hasOwnProperty(todayKey)) {
          goToIndex(indexByKey[todayKey], false);
        } else {
          goToIndex(0, false);
        }
      })
      .catch(function (err) {
        console.error(err);
        buildCalendar();
        populateSelect();
        showError('Make sure you are viewing this page through a local web server (not by double-clicking the file), and that site/data.json exists. Details: ' + err.message);
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
