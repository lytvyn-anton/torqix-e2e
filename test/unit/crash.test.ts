import assert from 'node:assert/strict';
import { test } from 'node:test';
import { androidCrash, iosCrash, type LogEntry } from '#core/platform/crash';

const app = 'com.anton.lytvyn02.torqix.preview';

const entries = (...messages: string[]): LogEntry[] =>
  messages.map((message) => ({ timestamp: 0, level: 'ALL', message }));
const logcat = (tag: string, ...lines: string[]) =>
  entries(...lines.map((line) => `12-23 18:10:44.092 12154 12154 E ${tag}: ${line}`));
const ips = (header: object, report: object) =>
  entries(`${JSON.stringify(header)}\n${JSON.stringify(report, null, 2)}`);

const javaCrash = (process: string) =>
  logcat(
    'AndroidRuntime',
    'Shutting down VM',
    'FATAL EXCEPTION: main',
    `Process: ${process}, PID: 12154`,
    'java.lang.IllegalStateException: The specified child already has a parent.',
    '\tat android.view.ViewGroup.addViewInner(ViewGroup.java:5275)',
  );

void test('Android: the exception of a Java crash', () => {
  assert.equal(
    androidCrash(javaCrash(app), app),
    'java.lang.IllegalStateException: The specified child already has a parent.',
  );
});

void test('Android: the signal of a native crash', () => {
  const log = logcat(
    'DEBUG   ',
    '*** *** *** *** *** *** *** ***',
    `pid: 1, tid: 2, name: mqt_js  >>> ${app} <<<`,
    'uid: 10190',
    'signal 11 (SIGSEGV), code 1 (SEGV_MAPERR), fault addr 0x0',
  );
  assert.equal(androidCrash(log, app), 'signal 11 (SIGSEGV), code 1 (SEGV_MAPERR), fault addr 0x0');
});

void test('Android: a crash of another process does not count', () => {
  assert.equal(androidCrash(javaCrash('com.google.android.gms'), app), undefined);
  assert.equal(androidCrash(javaCrash(`${app}.other`), app), undefined);
});

void test('Android: errors without a crash do not count', () => {
  assert.equal(androidCrash(logcat('ReactNativeJS', 'Error: request failed'), app), undefined);
});

void test('iOS: the exception of a crash report', () => {
  const log = ips(
    { app_name: 'Torqix', bundleID: app },
    {
      exception: { type: 'EXC_CRASH', signal: 'SIGABRT' },
      termination: { indicator: 'Abort trap: 6' },
    },
  );
  assert.equal(iosCrash(log, app), 'EXC_CRASH, SIGABRT, Abort trap: 6');
});

void test('iOS: a crash of a system process and plain log lines do not count', () => {
  const log = [
    ...entries('2026-12-24 Torqix[1] error: request failed'),
    ...ips({ app_name: 'maild' }, { exception: { type: 'EXC_CRASH' } }),
  ];
  assert.equal(iosCrash(log, app), undefined);
});
