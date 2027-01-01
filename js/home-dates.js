/**
 * Homepage sample dates follow the visitor's local calendar.
 * The sample story day is today. The proof-of-loss due date is 11 days later.
 * The HTML keeps the original sample dates as the no-JS fallback.
 */
(function () {
  'use strict';

  var nodes = document.querySelectorAll('[data-sample-offset]');
  if (!nodes.length) return;

  var now = new Date();
  var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var weekdayShort = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
  var weekdayLong = new Intl.DateTimeFormat('en-US', { weekday: 'long' });
  var monthShort = new Intl.DateTimeFormat('en-US', { month: 'short' });
  var monthLong = new Intl.DateTimeFormat('en-US', { month: 'long' });

  function addDays(base, days) {
    return new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  }

  function stamp(date, time) {
    return weekdayShort.format(date) + ', ' + monthShort.format(date) + ' ' + date.getDate() + ' · ' + time;
  }

  var chip = document.querySelector('.chip-reply[data-sample-format="chip"]');
  if (chip) {
    var shown = chip.textContent;
    var reserved = chip.getBoundingClientRect().height;
    ['Wednesday, September 30', 'Wednesday, September 28', 'Thursday, September 30'].forEach(function (due) {
      chip.textContent = 'The signed proof of loss is due ' + due + ', in 11 days.';
      reserved = Math.max(reserved, chip.getBoundingClientRect().height);
    });
    chip.textContent = shown;
    chip.style.minHeight = reserved + 'px';
  }

  nodes.forEach(function (el) {
    var offset = Number(el.getAttribute('data-sample-offset'));
    var format = el.getAttribute('data-sample-format');
    var date = addDays(today, offset);
    if (format === 'header') {
      el.textContent = stamp(date, '8:18 AM');
    } else if (format === 'stamp') {
      el.textContent = stamp(date, el.getAttribute('data-sample-time'));
    } else if (format === 'weekday') {
      el.textContent = weekdayLong.format(date);
      el.closest('.rem-title, .settled p').classList.add('sample-due-reserved');
    } else if (format === 'full') {
      el.textContent = monthShort.format(date) + ' ' + date.getDate() + ', ' + date.getFullYear();
    } else if (format === 'short') {
      el.textContent = monthShort.format(date) + ' ' + date.getDate();
    } else if (format === 'due') {
      el.textContent = 'Due ' + weekdayLong.format(date) + ', ' + monthLong.format(date) + ' ' + date.getDate();
    } else if (format === 'chip') {
      el.textContent = 'The signed proof of loss is due ' + weekdayLong.format(date) + ', ' + monthLong.format(date) + ' ' + date.getDate() + ', in 11 days.';
    }
  });
})();
