'use strict';
const fileStore = require('./file');
const remoteStore = require('./remote');

/* DATA_API_URL + DATA_API_KEY varsa uzak veri servisi, yoksa yerel JSON. */
function createStore({ root, isVercel }) {
  const url = process.env.DATA_API_URL, key = process.env.DATA_API_KEY;
  if (url && key) return remoteStore({ url, key, timeoutMs: +process.env.DATA_API_TIMEOUT_MS || 10000 });
  if (url || key) throw new Error('DATA_API_URL ve DATA_API_KEY birlikte tanımlanmalı.');
  return fileStore({ root, readOnly: !!isVercel });
}

module.exports = { createStore };
